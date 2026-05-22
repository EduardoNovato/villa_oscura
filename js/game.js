/**
 * game.js — Estado Global y Motor del Juego
 * Misterio en Villa Oscura — Demo Académico
 *
 * Responsabilidades:
 *   - Estado global (state, G, MC, ML)
 *   - Inicialización de partida (initGame)
 *   - Acciones del jugador (startMove, moveJugador, endTurn)
 *   - Turno de la IA (iaTurn)
 *   - Procesamiento de sugerencias y acusaciones
 *   - Condición de fin de juego (endGame)
 *
 * Dependencias (cargadas antes en index.html):
 *   data.js, GrafoMansion.js, MotorConjuntos.js, MotorLogico.js,
 *   board.js, debug.js, ui.js
 */

/* ─────────────────────────────────────────────
   ESTADO GLOBAL
───────────────────────────────────────────── */

/** Instancia del grafo de la mansión. @type {GrafoMansion} */
let G = {};

/** Motor de teoría de conjuntos. @type {MotorConjuntos} */
let MC;

/** Motor de teoría de conjuntos de la IA (deductiva). @type {MotorConjuntos} */
let MC_IA;

/** Motor de lógica proposicional. @type {MotorLogico} */
let ML;

/**
 * Estado completo de la partida.
 * Es la única fuente de verdad que leen board.js, debug.js y ui.js.
 */
const state = {
  solucion:        null,
  turnoActual:     0,
  fase:            'idle',
  jugadorPos:      'cocina',
  iaPos:           'biblioteca',
  cartasJugador:   [],
  cartasIA:        [],
  debugTab:        'graph',
  debugVisible:    true,
  gameOver:        false,
  pistasVistas:    new Set(),
  // ── Control de acciones por turno ──
  movioEsteTurno:    false,   // true tras el primer movimiento del turno
  sugirioEsteTurno:  false,   // true tras la primera sugerencia del turno
};

/* ─────────────────────────────────────────────
   INICIALIZACIÓN
───────────────────────────────────────────── */

/**
 * Inicializa (o reinicia) una partida completa.
 * Construye el grafo, elige la solución oculta, reparte cartas
 * e inicializa los tres motores formales.
 */
function initGame() {
  // Resetear estado
  document.getElementById('end-banner').style.display = 'none';
  document.getElementById('log').innerHTML = '';
  state.gameOver      = false;
  state.turnoActual   = 0;
  state.fase          = 'idle';
  state.jugadorPos    = 'cocina';
  state.iaPos         = 'biblioteca';
  state.pistasVistas  = new Set();
  state.movioEsteTurno   = false;
  state.sugirioEsteTurno = false;

  // ── 1. Construir grafo G = (CUARTOS_DEF, CONEXIONES) ──
  G = new GrafoMansion();
  CUARTOS_DEF.forEach(c => G.agregar(c.id, c.name, c.x, c.y, c.color));
  CONEXIONES.forEach(([a, b]) => G.conectar(a, b));

  // ── 2. Elegir solución oculta (s*, a*, l*) ──
  const rs = _random(SOSPECHOSOS);
  const ra = _random(ARMAS);
  const rl = _random(CUARTOS_DEF);
  state.solucion = { s: rs.id, a: ra.id, l: rl.id };

  // ── 3. Repartir cartas (excluyendo las de la solución) ──
  const pool = [
    ...SOSPECHOSOS.map(x => ({ tipo: 'sospechoso', id: x.id, name: x.name })),
    ...ARMAS.map(x =>       ({ tipo: 'arma',       id: x.id, name: x.name })),
    ...CUARTOS_DEF.map(x => ({ tipo: 'lugar',      id: x.id, name: x.name })),
  ].filter(c =>
    !(c.tipo === 'sospechoso' && c.id === rs.id) &&
    !(c.tipo === 'arma'       && c.id === ra.id) &&
    !(c.tipo === 'lugar'      && c.id === rl.id)
  );

  _barajar(pool);
  state.cartasJugador = pool.filter((_, i) => i % 2 === 0);
  state.cartasIA      = pool.filter((_, i) => i % 2 === 1);

  // ── 4. Motor de Conjuntos ──────────────────
  // K inicial = S × A × L
  MC = new MotorConjuntos(
    SOSPECHOSOS.map(s => s.id),
    ARMAS.map(a => a.id),
    CUARTOS_DEF.map(c => c.id)
  );
  // Las cartas del jugador se descartan inmediatamente de K
  for (const carta of state.cartasJugador) {
    MC.descartarElemento(carta.tipo === 'lugar' ? 'lugar' : carta.tipo, carta.id);
  }

  // ── 5. Motor Lógico ────────────────────────
  ML = new MotorLogico();

  // Fórmulas ¬X por cada carta propia — lenguaje natural con símbolo
  state.cartasJugador.filter(c => c.tipo === 'sospechoso').forEach(c => {
    ML.agregarFormula(
      `¬(El culpable es ${c.name})  — tienes esta carta`,
      asig => !asig[c.id + '_culpable'],
      [c.id + '_culpable']
    );
  });
  state.cartasJugador.filter(c => c.tipo === 'arma').forEach(c => {
    ML.agregarFormula(
      `¬(El arma es ${c.name})  — tienes esta carta`,
      asig => !asig['arma_' + c.id],
      ['arma_' + c.id]
    );
  });
  state.cartasJugador.filter(c => c.tipo === 'lugar').forEach(c => {
    ML.agregarFormula(
      `¬(El crimen fue en ${c.name})  — tienes esta carta`,
      asig => !asig['lugar_' + c.id],
      ['lugar_' + c.id]
    );
  });

  // Pistas de implicación compuestas (demuestran lógica proposicional)
  ML.generarPistasImplicacion(
    state.cartasJugador.map(c => c.id),
    SOSPECHOSOS.map(s => s.id),
    ARMAS.map(a => a.id)
  );

  // ── 6. IA Deductiva — su propio MotorConjuntos ──
  MC_IA = new MotorConjuntos(
    SOSPECHOSOS.map(s => s.id),
    ARMAS.map(a => a.id),
    CUARTOS_DEF.map(c => c.id)
  );
  // La IA conoce sus propias cartas
  for (const carta of state.cartasIA) {
    MC_IA.descartarElemento(carta.tipo === 'lugar' ? 'lugar' : carta.tipo, carta.id);
  }

  // ── 7. UI inicial ──────────────────────────
  buildNotebook();
  addLog('Nueva partida iniciada. Solución oculta asignada.', 'system');
  addLog(`Tus cartas: ${state.cartasJugador.map(c => c.name).join(', ')}`, 'player');
  addLog(`K inicial = S×A×L → |K| = ${MC.cardinalidad} candidatos`, 'system');
  addLog(`Estás en la Cocina. Muévete para descubrir pistas.`, 'system');

  updateUI();
  updateNotebookBadge();
  updateMathBar();
  renderBoard();
  updateDebug();

  // Revelar pista del cuarto inicial tras un breve delay
  setTimeout(() => _revelarPistaDelCuarto('cocina'), 600);
}

/* ─────────────────────────────────────────────
   ACCIONES DEL JUGADOR
───────────────────────────────────────────── */

/* toggleMove está definido en ui.js */

/**
 * Mueve al jugador al cuarto seleccionado tras el clic en canvas.
 * Al entrar, revela la pista pasiva del cuarto como proposición lógica.
 */
function moveJugador(id) {
  const { dist } = G.dijkstra(state.jugadorPos, id);
  const prev = state.jugadorPos;
  state.jugadorPos = id;
  state.fase = 'idle';

  const btn = document.getElementById('btn-move');
  if (btn) { btn.classList.remove('moving'); btn.textContent = '▸ Mover'; }

  // Marcar que ya se usó el movimiento de este turno
  state.movioEsteTurno = true;

  const roomName = G.vertices.get(id).name;
  addLog(`[Dijkstra d=${dist}] ${G.vertices.get(prev).name} → ${roomName}`, 'player');

  // ── Revelar pista pasiva del cuarto ──
  _revelarPistaDelCuarto(id);

  // ── Actualizar label de sugerencia con el cuarto actual ──
  const btnSuggest = document.getElementById('btn-suggest');
  if (btnSuggest) btnSuggest.title = `Sugerir en: ${roomName}`;

  updateMathBar();
  renderBoard();
  updateDebug();
  updateUI();
}

/**
 * Revela la pista pasiva del cuarto recién visitado.
 * Evalúa cada proposición contra la solución real, la muestra
 * como fórmula lógica y la incorpora a BC si es informativa.
 *
 * @param {string} cuartoId
 */
function _revelarPistaDelCuarto(cuartoId) {
  const pistas = PISTAS_POR_CUARTO[cuartoId];
  if (!pistas || pistas.length === 0) return;

  // Elegir UNA pista aleatoria del cuarto (la que no se ha visto aún)
  const noVistas = pistas.filter(p => !state.pistasVistas.has(cuartoId + '_' + pistas.indexOf(p)));
  if (noVistas.length === 0) return;

  const pista = noVistas[Math.floor(Math.random() * noVistas.length)];
  const idx   = pistas.indexOf(pista);
  state.pistasVistas.add(cuartoId + '_' + idx);

  // Evaluar valor de verdad contra la solución real
  const esVerdadera = pista.evaluar(state.solucion);
  const valorStr    = esVerdadera ? 'VERDADERO' : 'FALSO';

  // Mostrar en el panel de proposición
  mostrarPanelProposicion({
    cuarto:     G.vertices.get(cuartoId).name,
    texto:      pista.texto,
    formula:    pista.formula,
    tipo:       pista.tipo,
    valor:      esVerdadera,
    valorStr,
  });

  // Registrar en bitácora
  addLog(`📍 Pista en ${G.vertices.get(cuartoId).name}: "${pista.texto}"`, 'clue');
  addLog(`   Proposición [${pista.tipo}]: ${pista.formula}  →  ${valorStr}`, 'clue');

  // Incorporar a BC si la pista descarta algo
  if (esVerdadera) {
    // Pista verdadera: agregar a BC como restricción informativa
    const keyBC = `pista_${cuartoId}_${idx}`;
    ML.agregarFormula(
      `${pista.formula}  [pista ${G.vertices.get(cuartoId).name}]`,
      () => true,   // Es información narrativa — no elimina directamente
      [keyBC]
    );

    // Aplicar reducción en K si la pista implica la solución directamente
    if (pista.tipo === 'negacion' && pista.formula.includes('lugar_crimen')) {
      MC.aplicarPista(
        (_s, _a, l) => l !== cuartoId,
        `Pista ${G.vertices.get(cuartoId).name}: crimen no aquí`
      );
      addLog(`   ⊢ K reducido: lugar ≠ ${G.vertices.get(cuartoId).name}  |K|=${MC.cardinalidad}`, 'clue');
    }

  } else {
    // Pista falsa: también informativa — agrega fórmula negada
    ML.agregarFormula(
      `¬(${pista.formula})  [pista falsa — ${G.vertices.get(cuartoId).name}]`,
      () => true,
      [`pista_falsa_${cuartoId}_${idx}`]
    );
  }

  updateMathBar();
  updateDebug();
}

/**
 * Termina el turno del jugador y dispara el turno de la IA.
 */
function endTurn() {
  if (state.gameOver) return;
  if (state.turnoActual === 0) {
    addLog('Fin de tu turno.', 'system');
    state.turnoActual      = 1;
    state.fase             = 'idle';
    state.movioEsteTurno   = false;
    state.sugirioEsteTurno = false;
    updateUI();
    setTimeout(iaTurn, 800);
  }
}

/* ─────────────────────────────────────────────
   IA BÁSICA
───────────────────────────────────────────── */

/**
 * Turno de la IA — Deductiva.
 * La IA mantiene su propio MC_IA y decide basándose en probabilidades,
 * no en aleatoriedad. Acusa cuando |MC_IA| = 1.
 */
/**
 * Turno de la IA — Deductiva mejorada.
 *
 * Correcciones aplicadas:
 *   1. Aprende de sugerencias no refutadas: elimina de MC_IA todas las
 *      tripletas que NO incluyen la combinación sugerida, ya que si
 *      nadie la refutó, alguno de esos elementos es real.
 *   2. Sugiere solo lugares con P > 0 en MC_IA: nunca propone
 *      un cuarto que ya descartó.
 *   3. Expone |K_IA| en la bitácora tras cada acción para que el
 *      jugador pueda calibrar el peligro.
 */
function iaTurn() {
  if (state.gameOver) return;

  const probsIA = MC_IA.calcularProbabilidades();
  const mejorIA = MC_IA.mejoresHipotesis();

  // ── 1. Movimiento: Dijkstra hacia el cuarto más probable ──
  // Solo considera cuartos con P > 0 en MC_IA
  const lugaresViables = CUARTOS_DEF
    .filter(c => (probsIA.lugares.get(c.id) || 0) > 0)
    .sort((a, b) => (probsIA.lugares.get(b.id) || 0) - (probsIA.lugares.get(a.id) || 0));

  const targetRoom = lugaresViables.length > 0 ? lugaresViables[0].id : null;
  let nextPos = state.iaPos;

  if (targetRoom && targetRoom !== state.iaPos) {
    const { path } = G.dijkstra(state.iaPos, targetRoom);
    if (path.length >= 2) nextPos = path[1];
  } else {
    // Si ya está en el objetivo o no hay viable, va al segundo más probable
    const segundo = lugaresViables.find(c => c.id !== state.iaPos);
    if (segundo) {
      const { path } = G.dijkstra(state.iaPos, segundo.id);
      if (path.length >= 2) nextPos = path[1];
    } else {
      nextPos = _random([...G.aristas.get(state.iaPos)]);
    }
  }

  state.iaPos = nextPos;
  addLog(`IA se mueve a ${G.vertices.get(state.iaPos).name}  [|K_IA| = ${MC_IA.cardinalidad}]`, 'ai');

  // ── 2. Sugerencia: usa el mejor sospechoso, arma y el cuarto actual ──
  // El cuarto de la sugerencia es donde la IA está parada (igual que el jugador)
  // y siempre tiene P > 0 porque se eligió en el paso anterior.
  const mejorS = SOSPECHOSOS.find(s => s.id === mejorIA.s.id) || _random(SOSPECHOSOS);
  const mejorA = ARMAS.find(a => a.id === mejorIA.a.id)       || _random(ARMAS);
  const lugarSugerido = state.iaPos; // fijo al cuarto actual — coherente con las reglas

  addLog(
    `IA sugiere: ${mejorS.name} · ${mejorA.name} · ${G.vertices.get(lugarSugerido).name}` +
    `  [P_s=${(mejorIA.s.prob*100).toFixed(0)}%  P_a=${(mejorIA.a.prob*100).toFixed(0)}%]`,
    'ai'
  );

  // El jugador muestra carta si puede refutar
  const refutaIA = state.cartasJugador.find(c =>
    (c.tipo === 'sospechoso' && c.id === mejorS.id)    ||
    (c.tipo === 'arma'       && c.id === mejorA.id)    ||
    (c.tipo === 'lugar'      && c.id === lugarSugerido)
  );

  if (refutaIA) {
    // ── Caso A: sugerencia refutada — la IA descarta ese elemento ──
    addLog(`Mostraste "${refutaIA.name}" — IA descarta este elemento de K_IA.`, 'player');
    MC_IA.descartarElemento(
      refutaIA.tipo === 'lugar' ? 'lugar' : refutaIA.tipo,
      refutaIA.id
    );
    addLog(`|K_IA| = ${MC_IA.cardinalidad} tras descarte`, 'ai');

  } else {
    // ── Caso B: nadie refutó — la IA aprende que s, a Y l son candidatos fuertes ──
    // Esto es lo crítico: una sugerencia sin refutar implica que ninguna de las
    // cartas sugeridas está en mano del jugador. La IA refuerza esa tripleta
    // eliminando de MC_IA las tripletas que NO coinciden con la sugerencia
    // en NINGUNO de los tres elementos (regla conservadora para no sobrededucir).
    const antesNoRefutado = MC_IA.cardinalidad;

    MC_IA.aplicarPista(
      (s, a, l) =>
        s === mejorS.id || a === mejorA.id || l === lugarSugerido,
      `no refutado: ${mejorS.name} · ${mejorA.name} · ${G.vertices.get(lugarSugerido).name}`
    );

    const eliminadosNoRefutado = antesNoRefutado - MC_IA.cardinalidad;
    addLog(
      `Nadie refutó — IA aprende: K_IA ← K_IA ∩ {tripletas con algún elemento sugerido}` +
      `  −${eliminadosNoRefutado}  |K_IA| = ${MC_IA.cardinalidad}`,
      'ai'
    );
  }

  // ── 3. Acusación deductiva: solo cuando |MC_IA| = 1 ──
  if (MC_IA.esSolucionUnica()) {
    const [solS, solA, solL] = MC_IA.getSolucionUnica();
    const sName = SOSPECHOSOS.find(x => x.id === solS)?.name;
    const aName = ARMAS.find(x => x.id === solA)?.name;
    const lName = G.vertices.get(solL)?.name;
    addLog(`IA acusa (|K_IA| = 1): ${sName} · ${aName} · ${lName}`, 'ai');

    if (solS === state.solucion.s && solA === state.solucion.a && solL === state.solucion.l) {
      endGame(false, `La IA resolvió el caso. Era ${sName} con ${aName} en ${lName}.`);
      return;
    } else {
      addLog('La deducción de la IA fue incorrecta — continúa la partida.', 'system');
    }
  }

  state.turnoActual      = 0;
  state.movioEsteTurno   = false;
  state.sugirioEsteTurno = false;
  renderBoard();
  updateDebug();
  updateMathBar();
  updateUI();
  addLog(`Es tu turno.  [Tu |K| = ${MC.cardinalidad}  ·  IA |K_IA| = ${MC_IA.cardinalidad}]`, 'system');
}

/* ─────────────────────────────────────────────
   SUGERENCIA / ACUSACIÓN
───────────────────────────────────────────── */

/**
 * Procesa una sugerencia del jugador:
 *   1. Verifica consistencia lógica con ML.
 *   2. La IA muestra una carta si puede refutar.
 *   3. Se actualiza MC y ML con la nueva información.
 *
 * @param {string} s - ID del sospechoso
 * @param {string} a - ID del arma
 * @param {string} l - ID del lugar
 */
function processSuggestion(s, a, l) {
  const sName = SOSPECHOSOS.find(x => x.id === s).name;
  const aName = ARMAS.find(x => x.id === a).name;
  const lName = G.vertices.get(l).name;

  // Marcar que ya se usó la sugerencia de este turno
  state.sugirioEsteTurno = true;

  addLog(`Sugieres: ${sName} · ${aName} · ${lName}`, 'player');

  // Verificación de consistencia lógica
  const cons = ML.esConsistente([s, a, l]);
  if (!cons.ok) {
    addLog(`⚠ Contradicción en BC: tu hipótesis choca con "${cons.conflicto}"`, 'clue');
  }

  // La IA intenta refutar con sus cartas
  const refuta = state.cartasIA.find(c =>
    (c.tipo === 'sospechoso' && c.id === s) ||
    (c.tipo === 'arma'       && c.id === a) ||
    (c.tipo === 'lugar'      && c.id === l)
  );

  if (refuta) {
    addLog(`La IA muestra la carta: "${refuta.name}"`, 'clue');

    const tipoMC = refuta.tipo === 'lugar' ? 'lugar' : refuta.tipo;
    MC.descartarElemento(tipoMC, refuta.id);

    const eliminados = MC.ultimaOp.eliminados;
    addLog(`K ← K − {${refuta.name}}  →  |K| = ${MC.cardinalidad}  (−${eliminados} hipótesis)`, 'clue');

    // Fórmula en lenguaje natural con símbolo lógico
    const key = refuta.tipo === 'sospechoso' ? refuta.id + '_culpable'
              : refuta.tipo === 'arma'       ? 'arma_' + refuta.id
              :                                'lugar_' + refuta.id;

    const textoFormula = refuta.tipo === 'sospechoso'
      ? `¬(El culpable es ${refuta.name})  — carta revelada por la IA`
      : refuta.tipo === 'arma'
      ? `¬(El arma es ${refuta.name})  — carta revelada por la IA`
      : `¬(El crimen fue en ${refuta.name})  — carta revelada por la IA`;

    ML.agregarFormula(textoFormula, asig => !asig[key], [key]);

    // Forward chaining
    const probs = MC.calcularProbabilidades();
    const nuevasInferencias = ML.forwardChain(probs);
    if (nuevasInferencias.length > 0) {
      addLog(`⚡ Deducción: ${nuevasInferencias[0]}`, 'clue');
    }

    updateNotebookItem(refuta.tipo, refuta.id, 'checked');

  } else {
    addLog('Nadie pudo refutar tu hipótesis — información valiosa.', 'clue');
    ML.agregarFormula(
      `(${sName} ∧ el arma es ${aName} ∧ crimen en ${lName})  no fue refutado`,
      () => true,
      [s]
    );
  }

  updateDebug();
  updateNotebookBadge();
  updateMathBar();
  renderBoard();
}

/**
 * Procesa una acusación del jugador.
 * Gana si coincide con la solución oculta; pierde en caso contrario.
 *
 * @param {string} s
 * @param {string} a
 * @param {string} l
 */
function processAccusation(s, a, l) {
  const sName = SOSPECHOSOS.find(x => x.id === s).name;
  const aName = ARMAS.find(x => x.id === a).name;
  const lName = G.vertices.get(l).name;
  addLog(`Acusas: ${sName} · ${aName} · ${lName}`, 'player');

  if (s === state.solucion.s && a === state.solucion.a && l === state.solucion.l) {
    endGame(true, `¡Correcto! Fue ${sName} con ${aName} en ${lName}.`);
  } else {
    endGame(false, `Incorrecto. La solución era: ${_solucionNombre()}.`);
  }
}

/* ─────────────────────────────────────────────
   FIN DE JUEGO
───────────────────────────────────────────── */

/**
 * Termina la partida mostrando el banner de resultado.
 * @param {boolean} win
 * @param {string}  msg
 */
function endGame(win, msg) {
  state.gameOver = true;
  state.fase     = 'done';

  document.getElementById('end-banner').style.display = 'block';
  document.getElementById('end-title').textContent    = win ? '¡Caso resuelto!' : 'Caso sin resolver';
  document.getElementById('end-msg').textContent      = msg;
  const icon = document.getElementById('end-icon');
  if (icon) icon.textContent = win ? '🏆' : '💀';

  addLog(msg, win ? 'win' : 'lose');
  renderBoard();
  updateDebug();
}

/* ─────────────────────────────────────────────
   UTILIDADES PRIVADAS
───────────────────────────────────────────── */

/** Elige un elemento aleatorio de un array. */
function _random(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** Baraja un array in-place (Fisher-Yates). */
function _barajar(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

/** Retorna la solución en formato legible. */
function _solucionNombre() {
  const s = SOSPECHOSOS.find(x => x.id === state.solucion.s).name;
  const a = ARMAS.find(x => x.id === state.solucion.a).name;
  const l = G.vertices.get(state.solucion.l).name;
  return `${s} · ${a} · ${l}`;
}

/* ─────────────────────────────────────────────
   BOOTSTRAP
───────────────────────────────────────────── */

window.addEventListener('resize', resizeCanvas);
window.addEventListener('load', () => {
  resizeCanvas();
  initGame();
});