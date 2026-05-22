/**
 * debug.js — Panel de Debug Académico v2
 * Villa Oscura — Mejoras críticas post-análisis
 *
 * Mejoras implementadas:
 *   GRAFOS:    BFS animado paso a paso · métricas completas · Dijkstra visible
 *   CONJUNTOS: Motor de probabilidades P(X) · barras de probabilidad · alerta |K|≤5
 *   LÓGICA:    Forward chaining visible · clasificación de fórmulas · BC completa
 */

/* ─────────────────────────────────────────────
   ESTADO DEL DEBUG
───────────────────────────────────────────── */
let _bfsAnimFrame = null;   // requestAnimationFrame handle para BFS animado
let _bfsSteps    = [];      // Pasos del BFS para animación
let _bfsStep     = 0;       // Paso actual

/* ─────────────────────────────────────────────
   CONTROL DE PESTAÑAS
───────────────────────────────────────────── */
function switchDebugTab(tab) {
  state.debugTab = tab;
  document.querySelectorAll('.debug-tab').forEach(t => {
    t.classList.toggle('active', t.dataset.tab === tab);
  });
  updateDebug();
}

function updateDebug() {
  if (!state.debugVisible) return;
  const body = document.getElementById('debug-body');
  if (!body) return;
  if (state.debugTab === 'graph')     renderDebugGraph(body);
  else if (state.debugTab === 'sets') renderDebugSets(body);
  else                                renderDebugLogic(body);
}

function toggleDebug() {
  state.debugVisible = !state.debugVisible;
  const app = document.getElementById('app');
  const btn = document.getElementById('btn-toggle-debug');
  app.classList.toggle('lab-hidden', !state.debugVisible);
  if (btn) btn.classList.toggle('active', state.debugVisible);
  setTimeout(resizeCanvas, 260);
}

/* ─────────────────────────────────────────────
   PESTAÑA: GRAFOS — con BFS animado
───────────────────────────────────────────── */
function renderDebugGraph(body) {
  body.innerHTML = `
    <div class="debug-section">
      <div class="debug-section-title">
        <span class="dot" style="background:var(--gold)"></span> Grafo G = (V, E)
      </div>
      <canvas id="debug-graph-canvas" width="280" height="190"></canvas>
      <div style="display:flex;gap:5px;margin-top:7px;flex-wrap:wrap;">
        <button class="op-btn active" id="dbg-bfs-btn" onclick="debugAnimateBFS()" style="font-size:9px;padding:3px 9px;border-radius:20px;border:1px solid var(--border2);background:transparent;color:var(--cream3);cursor:pointer;">▶ Animar BFS</button>
        <button class="op-btn" id="dbg-dijkstra-btn" onclick="debugShowDijkstra()" style="font-size:9px;padding:3px 9px;border-radius:20px;border:1px solid var(--border2);background:transparent;color:var(--cream3);cursor:pointer;">Dijkstra path</button>
      </div>
    </div>
    <div class="debug-info" id="debug-graph-info"></div>
    <div id="debug-bfs-log" style="margin-top:8px;font-family:var(--font-mono);font-size:8px;color:var(--cream4);line-height:1.8;min-height:40px;"></div>
  `;
  _drawDebugGraph(false, null);
  _updateGraphMetrics();
}

function _drawDebugGraph(showBFSLevel = false, highlightPath = null) {
  const canvas = document.getElementById('debug-graph-canvas');
  if (!canvas || !G.vertices) return;
  const c  = canvas.getContext('2d');
  const dw = canvas.width, dh = canvas.height;

  c.fillStyle = '#0a0d14'; c.fillRect(0, 0, dw, dh);

  // Grid blueprint
  c.strokeStyle = 'rgba(42,95,158,0.1)'; c.lineWidth = 0.5;
  for(let x=0; x<dw; x+=20){ c.beginPath(); c.moveTo(x,0); c.lineTo(x,dh); c.stroke(); }
  for(let y=0; y<dh; y+=20){ c.beginPath(); c.moveTo(0,y); c.lineTo(dw,y); c.stroke(); }

  const { reachable, distances } = G.bfs(state.jugadorPos, 2);
  const bfsLevels = showBFSLevel ? _getBFSLevels(state.jugadorPos) : [];

  // Aristas
  const drawn = new Set();
  for (const [id, neighbors] of G.aristas) {
    for (const nb of neighbors) {
      const key = [id, nb].sort().join('|');
      if (drawn.has(key)) continue; drawn.add(key);
      const p1 = G.vertices.get(id), p2 = G.vertices.get(nb);
      const inPath = highlightPath && highlightPath.includes(id) && highlightPath.includes(nb) &&
        Math.abs(highlightPath.indexOf(id) - highlightPath.indexOf(nb)) === 1;
      c.beginPath();
      c.moveTo(p1.x*dw, p1.y*dh); c.lineTo(p2.x*dw, p2.y*dh);
      if (inPath) {
        c.strokeStyle = 'rgba(200,168,75,0.8)'; c.lineWidth = 2.5;
      } else {
        c.strokeStyle = 'rgba(200,168,75,0.15)'; c.lineWidth = 1;
        c.setLineDash([2,4]);
      }
      c.stroke(); c.setLineDash([]);
    }
  }

  // Nodos
  for (const [id, info] of G.vertices) {
    const px = info.x*dw, py = info.y*dh;
    const isOrigin = id === state.jugadorPos;
    const isReach  = reachable.has(id);
    const isIA     = id === state.iaPos;
    const inPath   = highlightPath && highlightPath.includes(id);
    const bfsLevel = bfsLevels.findIndex(level => level.has(id));

    // Glow si está en el nivel BFS animado
    if (showBFSLevel && bfsLevel >= 0) {
      c.beginPath(); c.arc(px, py, 13, 0, Math.PI*2);
      const glowColors = ['rgba(200,168,75,0.15)', 'rgba(58,170,90,0.15)', 'rgba(138,96,208,0.15)'];
      c.fillStyle = glowColors[bfsLevel % glowColors.length];
      c.fill();
    }

    c.beginPath(); c.arc(px, py, isOrigin ? 9 : 6, 0, Math.PI*2);
    c.fillStyle = inPath    ? '#c8a84b'
                : isOrigin  ? '#c8a84b'
                : isIA      ? '#d04040'
                : isReach   ? '#3aaa5a'
                : showBFSLevel && bfsLevel === 0 ? '#c8a84b'
                : showBFSLevel && bfsLevel === 1 ? '#3aaa5a'
                : showBFSLevel && bfsLevel === 2 ? '#8a60d0'
                :               '#1a2035';
    c.fill();
    c.strokeStyle = isOrigin || inPath ? 'rgba(200,168,75,0.6)' : 'rgba(200,168,75,0.2)';
    c.lineWidth = 1; c.stroke();

    c.font = '7px JetBrains Mono'; c.textAlign = 'center';
    c.fillStyle = isReach || isOrigin || inPath ? '#c8bfa8' : '#3a3428';
    c.fillText(info.name.substring(0,4), px, py - 12);

    const d = distances.get(id);
    if (d !== undefined && d > 0 && !showBFSLevel) {
      c.fillStyle = 'rgba(58,170,90,0.7)';
      c.fillText('d='+d, px, py + 18);
    }
    if (showBFSLevel && bfsLevel >= 0) {
      const lvlColors = ['#c8a84b','#3aaa5a','#8a60d0'];
      c.fillStyle = lvlColors[bfsLevel % 3];
      c.fillText('L'+bfsLevel, px, py + 18);
    }
  }
}

function _getBFSLevels(origen) {
  const visited = new Map([[origen, 0]]);
  const queue = [origen];
  const levels = [new Set([origen])];
  while (queue.length) {
    const curr = queue.shift();
    const dist = visited.get(curr);
    for (const nb of G.aristas.get(curr)) {
      if (!visited.has(nb)) {
        visited.set(nb, dist+1);
        queue.push(nb);
        while (levels.length <= dist+1) levels.push(new Set());
        levels[dist+1].add(nb);
      }
    }
  }
  return levels;
}

function debugAnimateBFS() {
  if (!G.vertices) return;
  const levels = _getBFSLevels(state.jugadorPos);
  const log = document.getElementById('debug-bfs-log');
  if (log) log.innerHTML = '';
  let step = 0;
  const stepMs = 600;
  const interval = setInterval(() => {
    // Dibujar solo los niveles hasta `step`
    const canvas = document.getElementById('debug-graph-canvas');
    if (!canvas) { clearInterval(interval); return; }
    const c = canvas.getContext('2d');
    const dw = canvas.width, dh = canvas.height;
    c.fillStyle = '#0a0d14'; c.fillRect(0,0,dw,dh);

    // Grid
    c.strokeStyle='rgba(42,95,158,0.1)'; c.lineWidth=0.5;
    for(let x=0;x<dw;x+=20){c.beginPath();c.moveTo(x,0);c.lineTo(x,dh);c.stroke();}
    for(let y=0;y<dh;y+=20){c.beginPath();c.moveTo(0,y);c.lineTo(dw,y);c.stroke();}

    // Aristas de fondo
    const drawn = new Set();
    for(const [id,neighbors] of G.aristas){
      for(const nb of neighbors){
        const key=[id,nb].sort().join('|');
        if(drawn.has(key))continue;drawn.add(key);
        const p1=G.vertices.get(id),p2=G.vertices.get(nb);
        c.beginPath();c.moveTo(p1.x*dw,p1.y*dh);c.lineTo(p2.x*dw,p2.y*dh);
        c.strokeStyle='rgba(200,168,75,0.1)';c.lineWidth=1;c.setLineDash([2,4]);c.stroke();c.setLineDash([]);
      }
    }

    const colores=['#c8a84b','#3aaa5a','#8a60d0','#3a7fd0','#d04040'];
    for(let lv=0;lv<=Math.min(step,levels.length-1);lv++){
      const color=colores[lv%colores.length];
      for(const id of levels[lv]){
        const info=G.vertices.get(id);
        if(!info)continue;
        const px=info.x*dw,py=info.y*dh;
        // Halo
        c.beginPath();c.arc(px,py,14,0,Math.PI*2);
        c.fillStyle=color+'22';c.fill();
        // Nodo
        c.beginPath();c.arc(px,py,lv===0?10:7,0,Math.PI*2);
        c.fillStyle=color;c.fill();
        c.strokeStyle='rgba(255,255,255,0.2)';c.lineWidth=1;c.stroke();
        c.font='7px JetBrains Mono';c.textAlign='center';
        c.fillStyle='#0a0d14';c.fillText('L'+lv,px,py+2.5);
        c.fillStyle=color+'cc';
        c.fillText(info.name.substring(0,4),px,py-14);
      }
    }

    if(log && step < levels.length){
      const ids=[...levels[step]].map(id=>G.vertices.get(id)?.name||id).join(', ');
      log.innerHTML += `<span style="color:${colores[step%5]}">Nivel ${step}:</span> Cola = {${ids}}<br>`;
    }

    step++;
    if(step >= levels.length) clearInterval(interval);
  }, stepMs);
}

function debugShowDijkstra() {
  if (!G.vertices) return;
  const destinos = [...G.vertices.keys()].filter(id => id !== state.jugadorPos);
  const destino = destinos[Math.floor(Math.random()*destinos.length)];
  const { dist, path } = G.dijkstra(state.jugadorPos, destino);

  const canvas = document.getElementById('debug-graph-canvas');
  if (!canvas) return;
  _drawDebugGraph(false, path);

  const log = document.getElementById('debug-bfs-log');
  if (log) {
    const names = path.map(id => G.vertices.get(id)?.name || id).join(' → ');
    log.innerHTML = `<span style="color:var(--gold)">Dijkstra:</span> ${names}<br>` +
      `<span style="color:var(--cream4)">Distancia mínima: </span><span style="color:var(--teal2)">${dist} paso(s)</span>`;
  }
}

function _updateGraphMetrics() {
  const info = document.getElementById('debug-graph-info');
  if (!info || !G.vertices) return;
  const { reachable } = G.bfs(state.jugadorPos, 2);
  const curr = G.vertices.get(state.jugadorPos);
  const grado = G.gradoNodo(state.jugadorPos);
  // Diámetro aproximado (mayor distancia BFS desde el origen)
  const { distances } = G.bfs(state.jugadorPos, 99);
  let maxDist = 0;
  for (const d of distances.values()) if (d > maxDist) maxDist = d;

  info.innerHTML = `
    <div class="debug-row">
      <span class="debug-key">Nodo actual</span>
      <span class="debug-val gold">${curr?.name}</span>
    </div>
    <div class="debug-row">
      <span class="debug-key">Grado del nodo</span>
      <span class="debug-val">deg(v) = ${grado}</span>
    </div>
    <div class="debug-row">
      <span class="debug-key">BFS alcance 2</span>
      <span class="debug-val">${reachable.size} nodos</span>
    </div>
    <div class="debug-row">
      <span class="debug-key">Excentricidad</span>
      <span class="debug-val">e(v) = ${maxDist}</span>
    </div>
    <div class="debug-row">
      <span class="debug-key">|V| vértices</span>
      <span class="debug-val">${G.vertices.size}</span>
    </div>
    <div class="debug-row">
      <span class="debug-key">|E| aristas</span>
      <span class="debug-val">${G.totalAristas}</span>
    </div>
    <div class="debug-row highlight">
      <span class="debug-key">Grafo conexo</span>
      <span class="debug-val">${G.esConexo() ? '✓ Sí' : '✗ No'}</span>
    </div>
    <div style="margin-top:6px;">
      <span class="algo-chip">BFS O(V+E)</span>
      <span class="algo-chip" style="margin-left:4px;border-color:rgba(138,96,208,0.3);color:var(--purple2);">Dijkstra O((V+E)logV)</span>
    </div>
  `;
}

/* ─────────────────────────────────────────────
   PESTAÑA: CONJUNTOS — con Probabilidades
───────────────────────────────────────────── */
function renderDebugSets(body) {
  if (!MC) return;

  const cands  = MC.getCandidatos();
  const total  = MC.total;
  const card   = MC.cardinalidad;
  const pct    = ((card/total)*100).toFixed(1);
  const lastOp = MC.ultimaOp;
  const probs  = MC.calcularProbabilidades();
  const mejor  = MC.mejoresHipotesis();

  // Alerta cuando K es muy pequeño
  const alertaK = card <= 5 && card > 0;
  const alertaHTML = alertaK ? `
    <div style="background:rgba(208,64,64,0.15);border:1px solid rgba(208,64,64,0.4);
                border-radius:5px;padding:8px 10px;margin-bottom:10px;
                font-family:var(--font-mono);font-size:9px;color:var(--red2);">
      ⚠ |K| = ${card} — ¡Casi tienes la solución!
      ${cands.slice(0,3).map(([s,a,l]) =>
        `<br>• ${SOSPECHOSOS.find(x=>x.id===s)?.name} · ${ARMAS.find(x=>x.id===a)?.name} · ${CUARTOS_DEF.find(x=>x.id===l)?.name}`
      ).join('')}
    </div>` : '';

  // Barras de probabilidad
  const barraS = _renderProbBars(probs.sospechosos, SOSPECHOSOS.map(s=>({id:s.id,name:s.name})), 'var(--gold)');
  const barraA = _renderProbBars(probs.armas,       ARMAS.map(a=>({id:a.id,name:a.name})),        'var(--teal2)');
  const barraL = _renderProbBars(probs.lugares,     CUARTOS_DEF.map(c=>({id:c.id,name:c.name})),  'var(--purple2)');

  // Cuadrícula K
  let gridHTML = '<div class="set-grid-wrap">';
  for (const s of SOSPECHOSOS) {
    gridHTML += `<div class="set-row">
      <span class="set-label" title="${s.name}">${s.name.substring(0,7)}</span>`;
    for (const a of ARMAS) {
      for (const l of CUARTOS_DEF) {
        const alive = cands.some(([cs,ca,cl])=>cs===s.id&&ca===a.id&&cl===l.id);
        const isSol = state.gameOver && state.solucion.s===s.id && state.solucion.a===a.id && state.solucion.l===l.id;
        gridHTML += `<div class="set-cell ${isSol?'solution':alive?'alive':'dead'}"
          title="${s.name} · ${a.name} · ${l.name}"></div>`;
      }
    }
    gridHTML += '</div>';
  }
  gridHTML += '</div>';

  body.innerHTML = `
    <div class="set-stat">
      <div class="big">${card}</div>
      <div class="sublabel">de ${total} candidatos en K (${pct}%)</div>
    </div>

    ${alertaHTML}

    <div class="set-formula">K ⊆ S×A×L &nbsp;·&nbsp; |S|=${SOSPECHOSOS.length} |A|=${ARMAS.length} |L|=${CUARTOS_DEF.length}</div>

    ${lastOp ? `<div class="set-op-tag">Última op: K ← K − {${lastOp.descripcion}}<br>
      −${lastOp.eliminados} eliminados · ${lastOp.restantes} restantes</div>` : ''}

    <div class="debug-section-title" style="margin-top:10px;">
      <span class="dot" style="background:var(--gold)"></span>
      Probabilidades P(X culpable) = |K∩X| / |K|
    </div>

    <div style="font-family:var(--font-mono);font-size:8px;color:var(--cream4);margin-bottom:6px;">
      Sospechosos — máx: <span style="color:var(--gold)">${SOSPECHOSOS.find(s=>s.id===mejor.s.id)?.name} (${(mejor.s.prob*100).toFixed(0)}%)</span>
    </div>
    ${barraS}

    <div style="font-family:var(--font-mono);font-size:8px;color:var(--cream4);margin:8px 0 6px;">
      Armas — máx: <span style="color:var(--teal2)">${ARMAS.find(a=>a.id===mejor.a.id)?.name} (${(mejor.a.prob*100).toFixed(0)}%)</span>
    </div>
    ${barraA}

    <div style="font-family:var(--font-mono);font-size:8px;color:var(--cream4);margin:8px 0 6px;">
      Lugares — máx: <span style="color:var(--purple2)">${CUARTOS_DEF.find(c=>c.id===mejor.l.id)?.name} (${(mejor.l.prob*100).toFixed(0)}%)</span>
    </div>
    ${barraL}

    <div class="debug-section-title" style="margin-top:12px;">
      <span class="dot" style="background:var(--teal2)"></span> Espacio K (cuadrícula S×A×L)
    </div>
    ${gridHTML}
    <div class="set-legend" style="margin-top:6px;">
      <div class="set-legend-item">
        <div class="set-legend-dot" style="background:rgba(58,170,90,0.65)"></div>Candidato
      </div>
      <div class="set-legend-item">
        <div class="set-legend-dot" style="background:rgba(10,12,18,0.7)"></div>Descartado
      </div>
      ${state.gameOver ? '<div class="set-legend-item"><div class="set-legend-dot" style="background:var(--gold)"></div>Solución</div>' : ''}
    </div>
    <div style="font-family:var(--font-mono);font-size:8px;color:var(--cream4);margin-top:6px;">
      Filas=sospechosos · Columnas=armas×cuartos
    </div>
  `;
}

function _renderProbBars(probMap, items, color) {
  if (!probMap) return '';
  let html = '<div style="display:flex;flex-direction:column;gap:3px;">';
  for (const { id, name } of items) {
    const p = probMap.get(id) || 0;
    const pPct = (p * 100).toFixed(0);
    const isMax = p > 0 && [...probMap.values()].every(v => v <= p);
    html += `
      <div style="display:flex;align-items:center;gap:5px;">
        <span style="font-family:var(--font-mono);font-size:7px;color:${isMax?'var(--cream2)':'var(--cream4)'};
                     width:54px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex-shrink:0;"
              title="${name}">${name.substring(0,7)}</span>
        <div style="flex:1;height:8px;background:rgba(200,168,75,0.06);border-radius:2px;overflow:hidden;border:1px solid rgba(200,168,75,0.1);">
          <div style="width:${pPct}%;height:100%;background:${p===0?'rgba(200,168,75,0.08)':p===1?'#c8a84b':color};
                      border-radius:2px;transition:width 0.4s;
                      box-shadow:${p===1?'0 0 6px rgba(200,168,75,0.5)':'none'}"></div>
        </div>
        <span style="font-family:var(--font-mono);font-size:7px;color:${p===0?'var(--cream4)':p===1?'var(--gold)':color};
                     width:26px;text-align:right;flex-shrink:0;">${pPct}%</span>
      </div>`;
  }
  html += '</div>';
  return html;
}

/* ─────────────────────────────────────────────
   PESTAÑA: LÓGICA — con Forward Chaining
───────────────────────────────────────────── */
function renderDebugLogic(body) {
  if (!ML) return;

  const formulas = ML.ultimasFormulas(8);
  const totalBC  = ML.tamañoBC;

  // Forward chaining
  let fcResultados = [];
  if (MC) {
    const probs = MC.calcularProbabilidades();
    fcResultados = ML.forwardChain(probs);
  }

  // Clasificar fórmulas
  const _clasificar = (f) => {
    if (!f.vars || f.vars.length === 0) return { tipo: 'contingencia', color: 'var(--cream4)' };
    const tv = ML.generarTablaVerdad(ML.bc.indexOf(f));
    if (!tv) return { tipo: 'contingencia', color: 'var(--cream4)' };
    const allTrue  = tv.rows.every(r => r.resultado);
    const allFalse = tv.rows.every(r => !r.resultado);
    if (allTrue)  return { tipo: 'tautología',   color: 'var(--green2)' };
    if (allFalse) return { tipo: 'contradicción', color: 'var(--red2)'   };
    return { tipo: 'contingencia', color: 'var(--teal2)' };
  };

  /**
   * Limpia el texto de una fórmula para mostrarlo en el panel:
   * elimina tokens internos (_cert, _elim, sosp_, arma_, lugar_, _culpable)
   * que son artefactos de la clave interna, no del texto visible.
   */
  const _limpiarTexto = (texto) => texto
    .replace(/\s*_cert\b/g, '')
    .replace(/\s*_elim\b/g, '')
    .replace(/sosp_/g, '')
    .replace(/arma_/g, '')
    .replace(/lugar_/g, '')
    .replace(/_culpable\b/g, '');

  /**
   * Convierte la clave interna de una variable (e.g. "sosp_coronel")
   * a un nombre legible para los encabezados de la tabla de verdad.
   */
  const _labelVar = (v) => {
    const limpio = v
      .replace('sosp_',  '')
      .replace('arma_',  '')
      .replace('lugar_', '')
      .replace('_culpable', '');
    // Buscar nombre completo
    const s = SOSPECHOSOS.find(x => x.id === limpio);
    if (s) return s.name.substring(0, 10);
    const a = ARMAS.find(x => x.id === limpio);
    if (a) return a.name.substring(0, 10);
    const l = CUARTOS_DEF.find(x => x.id === limpio);
    if (l) return l.name.substring(0, 10);
    return limpio.substring(0, 10);
  };

  const formulasHTML = formulas.length === 0
    ? '<div style="color:var(--cream4);font-size:11px;font-style:italic;">Sin fórmulas en BC</div>'
    : formulas.map((f, i) => {
        const idx = totalBC - formulas.length + i;
        const cls = _clasificar(f);
        return `<div class="logic-formula" style="border-left:2px solid ${cls.color}">
          <span class="lbl">φ${idx + 1} &nbsp;<span style="color:${cls.color}">[${cls.tipo}]</span></span>
          ${_limpiarTexto(f.texto)}
        </div>`;
      }).join('');

  // FC log
  const fcHTML = fcResultados.length > 0
    ? `<div style="background:rgba(58,170,90,0.08);border:1px solid rgba(58,170,90,0.2);
                   border-radius:4px;padding:7px 9px;margin-bottom:8px;">
        <div style="font-family:var(--font-mono);font-size:8px;color:var(--green2);margin-bottom:4px;">
          ⚡ Inferencias automáticas — ${fcResultados.length} nueva(s):
        </div>
        ${fcResultados.map(r => `<div style="font-family:var(--font-mono);font-size:8px;color:var(--cream3);">→ ${r}</div>`).join('')}
      </div>`
    : '';

  // Tabla de verdad última fórmula
  let tableHTML = '';
  if (ML.tamañoBC > 0) {
    const tv = ML.generarTablaVerdad(ML.tamañoBC - 1);
    if (tv && tv.vars.length > 0) {
      const verdaderas = tv.rows.filter(r => r.resultado).length;
      const filas = tv.rows.map(r =>
        `<tr class="${r.resultado ? 't-true' : 't-false'}">
          ${tv.vars.map(v => `<td>${r.asig[v] ? 'V' : 'F'}</td>`).join('')}
          <td>${r.resultado ? 'V' : 'F'}</td>
        </tr>`
      ).join('');
      tableHTML = `
        <div class="debug-section-title" style="margin-top:10px;">
          <span class="dot" style="background:var(--purple2)"></span>
          Tabla de verdad φ${ML.tamañoBC} (${verdaderas}/${tv.rows.length} filas V)
        </div>
        <div class="truth-table-wrap">
          <table class="truth-table">
            <tr>${tv.vars.map(v => `<th>${_labelVar(v)}</th>`).join('')}<th>φ</th></tr>
            ${filas}
          </table>
        </div>`;
    }
  }

  let statFilas = '—';
  if (ML.tamañoBC > 0) {
    const tv = ML.generarTablaVerdad(ML.tamañoBC - 1);
    if (tv) statFilas = `${tv.rows.filter(r => r.resultado).length}/${tv.rows.length}`;
  }

  body.innerHTML = `
    <div class="debug-row">
      <span class="debug-key">Fórmulas en BC</span>
      <span class="debug-val">${totalBC}</span>
    </div>
    <div class="debug-row" style="margin-bottom:8px;">
      <span class="debug-key">Filas verdaderas (φₙ)</span>
      <span class="debug-val">${statFilas}</span>
    </div>

    ${fcHTML}

    <div class="debug-section-title">
      <span class="dot" style="background:var(--purple2)"></span>
      Base de Conocimiento BC
    </div>
    <div style="font-family:var(--font-mono);font-size:8px;color:var(--cream4);margin-bottom:6px;">
      <span style="color:var(--green2)">■ tautología</span> &nbsp;
      <span style="color:var(--teal2)">■ contingencia</span> &nbsp;
      <span style="color:var(--red2)">■ contradicción</span>
    </div>
    ${formulasHTML}
    ${tableHTML}

    <div class="logic-rules" style="margin-top:10px;">
      <div class="logic-rule">
        <span class="symbol">①</span>
        <span>Modus Ponens: p→q, p ⊢ q</span>
      </div>
      <div class="logic-rule">
        <span class="symbol">②</span>
        <span>Modus Tollens: p→q, ¬q ⊢ ¬p</span>
      </div>
      <div class="logic-rule">
        <span class="symbol">③</span>
        <span>Forward Chain: P(X)=0 → ¬X en BC</span>
      </div>
      <div class="logic-rule">
        <span class="symbol">④</span>
        <span>Contradicción: BC∪{h}⊨⊥ → h imposible</span>
      </div>
    </div>
  `;
}
