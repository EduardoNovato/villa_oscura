/**
 * ui.js — Helpers de Interfaz de Usuario
 * Misterio en Villa Oscura — Demo Académico
 *
 * Responsabilidades:
 *   - Cuaderno de notas (buildNotebook, toggleNote, updateNotebookItem)
 *   - Bitácora de eventos (addLog)
 *   - Modal de sugerencia/acusación (openModal, closeModal, confirmModal)
 *   - Actualización general de controles (updateUI)
 */

/* ─────────────────────────────────────────────
   CUADERNO DE NOTAS
───────────────────────────────────────────── */

/**
 * Construye el cuaderno de notas al iniciar una partida.
 * Marca con ✓ (verde) las cartas del jugador y deja en blanco
 * las desconocidas para que el jugador las marque manualmente.
 */
function buildNotebook() {
  const nb = document.getElementById('notebook');
  nb.innerHTML = '';

  const sections = [
    { title: 'Sospechosos', items: SOSPECHOSOS.map(s => ({ id: s.id, name: s.name })) },
    { title: 'Armas',       items: ARMAS.map(a =>       ({ id: a.id, name: a.name })) },
    { title: 'Cuartos',     items: CUARTOS_DEF.map(c => ({ id: c.id, name: c.name })) },
  ];

  for (const sec of sections) {
    const div = document.createElement('div');
    div.className = 'notebook-section';
    div.innerHTML = `<h4>${sec.title}</h4>`;

    for (const item of sec.items) {
      const isMine = state.cartasJugador.some(c => c.id === item.id);

      const row = document.createElement('div');
      row.className = 'notebook-item';
      row.id = `nb-${item.id}`;
      row.innerHTML = `
        <div class="check-box ${isMine ? 'mine' : ''}" id="cb-${item.id}"></div>
        <span class="name">${item.name}</span>
        ${isMine ? '<span style="font-size:10px;color:var(--cream3)">tuya</span>' : ''}
      `;

      // Solo los ítems no propios son interactivos
      if (!isMine) row.onclick = () => toggleNote(item.id);
      div.appendChild(row);
    }

    nb.appendChild(div);
  }
}

/**
 * Alterna el estado del checkbox de un ítem del cuaderno.
 * Unchecked → Checked (descartado) → Unchecked
 * @param {string} id
 */
function toggleNote(id) {
  const cb = document.getElementById('cb-' + id);
  if (!cb) return;
  cb.className = 'check-box ' + (cb.classList.contains('checked') ? '' : 'checked');
}

/**
 * Actualiza el estado visual de un ítem del cuaderno
 * desde el motor del juego (cuando se revela una carta).
 *
 * @param {string} tipo   - 'sospechoso' | 'arma' | 'lugar'
 * @param {string} id     - ID del elemento
 * @param {string} status - Clase CSS: 'checked' | 'mine' | ''
 */
function updateNotebookItem(tipo, id, status) {
  const cb = document.getElementById('cb-' + id);
  if (cb) cb.className = 'check-box ' + status;
}

/* ─────────────────────────────────────────────
   BITÁCORA
───────────────────────────────────────────── */

/**
 * Agrega una entrada a la bitácora de eventos.
 * @param {string} text
 * @param {'system'|'player'|'ai'|'clue'|'win'|'lose'} type
 */
function addLog(text, type = 'system') {
  const log = document.getElementById('log');
  const div = document.createElement('div');
  div.className = `log-entry log-${type}`;
  div.textContent = text;
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}

/* ─────────────────────────────────────────────
   MODAL DE SUGERENCIA / ACUSACIÓN
───────────────────────────────────────────── */

/** @type {'suggest'|'accuse'} */
let modalMode = 'suggest';

/**
 * Abre el modal de sugerencia.
 * Solo disponible en el turno del jugador.
 */
function showSuggestion() {
  if (state.gameOver || state.turnoActual !== 0) return;
  if (!state.movioEsteTurno) {
    addLog('Debes moverte primero antes de sugerir.', 'system');
    return;
  }
  if (state.sugirioEsteTurno) {
    addLog('Ya realizaste una sugerencia este turno.', 'system');
    return;
  }
  cerrarPanelProposicion();
  modalMode = 'suggest';
  openModal(
    'Formular sugerencia',
    `Estás en ${G.vertices.get(state.jugadorPos)?.name || '—'}. El lugar está fijo a tu posición actual.`
  );
}

/**
 * Abre el modal de acusación.
 * Si la acusación es incorrecta, el jugador pierde.
 */
function showAccusation() {
  if (state.gameOver || state.turnoActual !== 0) return;
  modalMode = 'accuse';
  openModal(
    'Formular acusación',
    '⚠ Cuidado: si acusas incorrectamente quedas eliminado. Usa tu cuaderno de notas.'
  );
}

/**
 * Construye y muestra el modal con los selectores.
 * Para SUGERENCIAS: el campo Lugar está fijo al cuarto actual del jugador.
 * Para ACUSACIONES: todos los campos son libres.
 */
function openModal(title, desc) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-desc').textContent  = desc;

  const isSuggest = modalMode === 'suggest';
  const cuartoActual = state.jugadorPos;
  const cuartoNombre = G.vertices.get(cuartoActual)?.name || '—';

  document.getElementById('modal-grid').innerHTML = `
    <div class="modal-section">
      <h4>Sospechoso</h4>
      <select id="sel-s">
        ${SOSPECHOSOS.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}
      </select>
    </div>
    <div class="modal-section">
      <h4>Arma</h4>
      <select id="sel-a">
        ${ARMAS.map(a => `<option value="${a.id}">${a.name}</option>`).join('')}
      </select>
    </div>
    <div class="modal-section">
      <h4>Lugar</h4>
      ${isSuggest
        ? `<div class="modal-lugar-fijo" id="sel-l-display">
             <span class="lugar-icon">📍</span>
             <span class="lugar-nombre">${cuartoNombre}</span>
           </div>
           <input type="hidden" id="sel-l" value="${cuartoActual}">`
        : `<select id="sel-l">
             ${CUARTOS_DEF.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
           </select>`
      }
    </div>
  `;

  document.getElementById('modal-overlay').classList.add('show');
}

/** Cierra el modal sin confirmar. */
function closeModal() {
  document.getElementById('modal-overlay').classList.remove('show');
}

/**
 * Lee los valores del modal y delega al motor del juego.
 */
function confirmModal() {
  const s = document.getElementById('sel-s').value;
  const a = document.getElementById('sel-a').value;
  const l = document.getElementById('sel-l').value;
  closeModal();

  if (modalMode === 'accuse') {
    processAccusation(s, a, l);
  } else {
    processSuggestion(s, a, l);
  }
}

/* ─────────────────────────────────────────────
   ACTUALIZACIÓN GENERAL DE CONTROLES
───────────────────────────────────────────── */

/**
 * Sincroniza el estado visual de los botones y etiquetas de turno.
 * Llamado tras cada cambio de turno o fase.
 */
function updateUI() {
  const isMyTurn = state.turnoActual === 0 && !state.gameOver;

  const turnInfo = document.getElementById('turn-info');
  turnInfo.textContent = isMyTurn ? 'Tu turno' : 'Turno de la IA';
  turnInfo.style.color = isMyTurn ? 'var(--gold)' : 'var(--teal2)';

  const roomChip = document.getElementById('room-chip');
  if (roomChip) roomChip.textContent = G.vertices ? G.vertices.get(state.jugadorPos).name : '—';
  const roomInfo = document.getElementById('room-info');
  if (roomInfo) roomInfo.textContent = G.vertices ? G.vertices.get(state.jugadorPos).name : '—';

  // Mover: solo si es mi turno Y aún no me moví este turno
  const btnMove = document.getElementById('btn-move');
  if (btnMove) {
    btnMove.disabled = !isMyTurn || state.movioEsteTurno;
    // Etiqueta visual cuando ya se usó
    if (isMyTurn && state.movioEsteTurno) {
      btnMove.textContent = '✓ Movido';
      btnMove.title = 'Ya te moviste este turno';
    } else if (!state.movioEsteTurno) {
      if (!btnMove.classList.contains('moving')) btnMove.textContent = '▸ Mover';
      btnMove.title = '';
    }
  }

  // Sugerir: solo si es mi turno, ya me moví y aún no sugerí
  const btnSuggest = document.getElementById('btn-suggest');
  if (btnSuggest) {
    const puedesugerir = isMyTurn && state.movioEsteTurno && !state.sugirioEsteTurno;
    btnSuggest.disabled = !puedesugerir;
    if (isMyTurn && !state.movioEsteTurno) {
      btnSuggest.title = 'Muévete primero para poder sugerir';
    } else if (isMyTurn && state.sugirioEsteTurno) {
      btnSuggest.title = 'Ya sugeriste este turno';
      btnSuggest.textContent = '✓ Sugerido';
    } else {
      if (!state.sugirioEsteTurno) btnSuggest.textContent = '⊕ Sugerir';
      btnSuggest.title = '';
    }
  }

  document.getElementById('btn-end-turn').disabled = !isMyTurn;
}

/**
 * Actualiza el badge del cuaderno con el número de candidatos en K.
 */
function updateNotebookBadge() {
  const badge = document.getElementById('notebook-badge');
  if (badge && MC) badge.textContent = 'K=' + MC.cardinalidad;
}

/* ─────────────────────────────────────────────
   BARRA DE MATEMÁTICAS EN TIEMPO REAL
───────────────────────────────────────────── */

/**
 * Actualiza los cuatro bloques de la math-bar:
 * conjuntos, grafos, probabilidades y lógica.
 * Llamado tras cada acción del juego.
 */
function updateMathBar() {
  if (!MC || !G.vertices) return;

  // ── Bloque 1: Conjuntos K ──
  const card  = MC.cardinalidad;
  const total = MC.total;
  const pct   = ((card / total) * 100).toFixed(0);
  const lastOp = MC.ultimaOp;

  const kVal = document.getElementById('mb-k-val');
  const kBar = document.getElementById('mb-k-bar');
  const kOp  = document.getElementById('mb-k-op');
  if (kVal) {
    kVal.textContent = `|K| = ${card} / ${total}`;
    kVal.style.color = card <= 5 ? 'var(--red2)' : card <= 20 ? 'var(--gold)' : 'var(--teal2)';
  }
  if (kBar) kBar.style.width = pct + '%';
  if (kOp && lastOp) kOp.textContent = `K ← K − {${lastOp.descripcion}}`;

  // Mostrar |K_IA| como indicador de peligro
  const kIaEl = document.getElementById('mb-k-ia');
  if (kIaEl && typeof MC_IA !== 'undefined' && MC_IA) {
    const cardIA = MC_IA.cardinalidad;
    kIaEl.textContent = `K_IA = ${cardIA}`;
    kIaEl.style.color = cardIA <= 3  ? 'var(--red2)'
                      : cardIA <= 10 ? 'var(--gold)'
                      :                'var(--cream4)';
    kIaEl.title = `La IA tiene ${cardIA} hipótesis restantes`;
  }

  // ── Bloque 2: Grafos ──
  const gVal = document.getElementById('mb-graph-val');
  const gSub = document.getElementById('mb-graph-sub');
  if (gVal) gVal.textContent = `|V|=${G.vertices.size}  |E|=${G.totalAristas}`;
  if (gSub && state.jugadorPos) {
    const { reachable } = G.bfs(state.jugadorPos, 2);
    const grado = G.gradoNodo(state.jugadorPos);
    gSub.textContent = `deg=${grado}  alcanzables BFS(2)=${reachable.size}`;
  }

  // ── Bloque 3: Probabilidades ──
  const probs = MC.calcularProbabilidades();
  const mejor = MC.mejoresHipotesis();
  const probVal = document.getElementById('mb-prob-val');
  const probBars = document.getElementById('mb-prob-bars');

  if (probVal && mejor.s.id) {
    const sName = SOSPECHOSOS.find(s => s.id === mejor.s.id)?.name || mejor.s.id;
    probVal.textContent = `${sName.substring(0,8)} ${(mejor.s.prob*100).toFixed(0)}%`;
    probVal.style.color = mejor.s.prob >= 0.9 ? 'var(--red2)' : mejor.s.prob >= 0.5 ? 'var(--gold)' : 'var(--green2)';
  }

  // Mini barras verticales por sospechoso (top 4)
  if (probBars) {
    const topS = SOSPECHOSOS
      .map(s => ({ id: s.id, name: s.name, p: probs.sospechosos.get(s.id) || 0 }))
      .sort((a, b) => b.p - a.p)
      .slice(0, 4);

    probBars.innerHTML = topS.map(s => `
      <div class="prob-mini-item">
        <div class="prob-mini-track">
          <div class="prob-mini-fill" style="height:${(s.p * 100).toFixed(0)}%;background:${s.p >= 0.9 ? 'var(--red2)' : s.p >= 0.5 ? 'var(--gold)' : 'var(--green2)'}"></div>
        </div>
        <div class="prob-mini-label" title="${s.name}">${s.name.substring(0,3)}</div>
      </div>`
    ).join('');
  }

  // ── Bloque 4: Lógica BC ──
  const logicVal = document.getElementById('mb-logic-val');
  const formulaPrev = document.getElementById('mb-formula-preview');
  if (logicVal) logicVal.textContent = `|BC| = ${ML.tamañoBC} fórmulas`;
  if (formulaPrev && ML.tamañoBC > 0) {
    const last = ML.ultimasFormulas(1)[0];
    const textoLimpio = last ? last.texto
      .replace(/\s*_cert\b/g, '')
      .replace(/\s*_elim\b/g, '')
      .replace(/sosp_/g, '')
      .replace(/arma_/g, '')
      .replace(/lugar_/g, '')
      .replace(/_culpable\b/g, '')
      .substring(0, 44)
      : '—';
    formulaPrev.textContent = textoLimpio;
  }

  // Actualizar badge del cuaderno
  updateNotebookBadge();
  // Actualizar badge del log
  const logBadge = document.getElementById('log-count-badge');
  if (logBadge) {
    const count = document.querySelectorAll('#log .log-entry').length;
    logBadge.textContent = count;
  }
}

/* ─────────────────────────────────────────────
   TOGGLE MODO MOVIMIENTO
───────────────────────────────────────────── */

/**
 * Alterna el modo de movimiento: activo → cancela, inactivo → activa.
 * Reemplaza el flujo anterior que requería presionar dos veces.
 */
function toggleMove() {
  if (state.gameOver || state.turnoActual !== 0) return;
  if (state.movioEsteTurno) return; // ya se usó el movimiento del turno
  const btn = document.getElementById('btn-move');
  if (state.fase === 'move') {
    state.fase = 'idle';
    if (btn) { btn.classList.remove('moving'); btn.textContent = '▸ Mover'; }
    renderBoard();
  } else {
    state.fase = 'move';
    if (btn) { btn.classList.add('moving'); btn.textContent = '✕ Cancelar'; }
    addLog('Selecciona un cuarto verde — BFS alcance 2.', 'system');
    renderBoard();
    updateDebug();
  }
}

/* ─────────────────────────────────────────────
   PANEL DE PROPOSICIÓN — pista revelada al entrar en un cuarto
───────────────────────────────────────────── */

/**
 * Muestra el panel de proposición con la pista del cuarto.
 * Se superpone brevemente sobre el tablero, luego se puede
 * cerrar manualmente o se cierra al siguiente movimiento.
 *
 * @param {{ cuarto, texto, formula, tipo, valor, valorStr }} pista
 */
function mostrarPanelProposicion(pista) {
  // Eliminar panel anterior si existe
  const prevPanel = document.getElementById('prop-panel');
  if (prevPanel) prevPanel.remove();

  const colorTipo = {
    implicacion:  { bg: 'rgba(138,96,208,0.12)', border: 'rgba(138,96,208,0.45)', label: 'rgba(138,96,208,1)',  simbolo: '→' },
    negacion:     { bg: 'rgba(208,64,64,0.10)',  border: 'rgba(208,64,64,0.40)',  label: 'rgba(208,64,64,1)',   simbolo: '¬' },
    disyuncion:   { bg: 'rgba(40,160,160,0.10)', border: 'rgba(40,160,160,0.40)', label: 'rgba(40,160,160,1)',  simbolo: '∨' },
    conjuncion:   { bg: 'rgba(200,168,75,0.10)', border: 'rgba(200,168,75,0.40)', label: 'rgba(200,168,75,1)',  simbolo: '∧' },
    bicondicional:{ bg: 'rgba(58,95,158,0.12)',  border: 'rgba(90,127,208,0.45)', label: 'rgba(90,160,208,1)',  simbolo: '↔' },
  };
  const ct = colorTipo[pista.tipo] || colorTipo.implicacion;
  const valorColor = pista.valor ? 'var(--green2)' : 'var(--red2)';
  const valorIcon  = pista.valor ? '✓ VERDADERO' : '✗ FALSO';

  const panel = document.createElement('div');
  panel.id = 'prop-panel';
  panel.innerHTML = `
    <div class="prop-header">
      <div class="prop-room-badge">
        <span class="prop-room-icon">📍</span>
        <span class="prop-room-name">${pista.cuarto}</span>
      </div>
      <div class="prop-tipo-badge" style="color:${ct.label};border-color:${ct.border};background:${ct.bg}">
        ${ct.simbolo} ${pista.tipo.toUpperCase()}
      </div>
      <button class="prop-close" onclick="cerrarPanelProposicion()">✕</button>
    </div>

    <div class="prop-narrative">"${pista.texto}"</div>

    <div class="prop-formula-block">
      <div class="prop-formula-label">Proposición formal:</div>
      <div class="prop-formula-text" style="border-left-color:${ct.label}">${pista.formula}</div>
    </div>

    <div class="prop-valor" style="color:${valorColor};border-color:${valorColor}">
      <span class="prop-valor-icon">${valorIcon}</span>
      <span class="prop-valor-desc">
        ${pista.valor
          ? 'Esta proposición es <strong>verdadera</strong> — la pista es fiable.'
          : 'Esta proposición es <strong>falsa</strong> — la evidencia es engañosa.'}
      </span>
    </div>

    <div class="prop-footer">
      <span class="prop-footer-hint">Esta fórmula ha sido añadida a la Base de Conocimiento BC</span>
    </div>
  `;

  // Insertar dentro del canvas-wrap para que aparezca sobre el tablero
  const wrap = document.getElementById('canvas-wrap');
  if (wrap) wrap.appendChild(panel);

  // Auto-cerrar tras 12 segundos
  clearTimeout(window._propTimeout);
  window._propTimeout = setTimeout(cerrarPanelProposicion, 12000);
}

function cerrarPanelProposicion() {
  const panel = document.getElementById('prop-panel');
  if (panel) {
    panel.style.animation = 'propOut 0.22s ease forwards';
    setTimeout(() => panel.remove(), 220);
  }
}