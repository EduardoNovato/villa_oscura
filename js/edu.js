/**
 * edu.js — Módulo Educativo Interactivo
 * Villa Oscura — Demo Académico v2
 *
 * Gestiona:
 *   - Apertura/cierre del overlay educativo
 *   - Tabs: ¿Cómo jugar?, Grafos, Conjuntos, Lógica
 *   - Demostraciones interactivas en Canvas
 *   - Tablas de verdad dinámicas
 *   - Diagramas de Venn interactivos
 */

/* ─────────────────────────────────────────────
   CONTROL PRINCIPAL
───────────────────────────────────────────── */

function openEdu(tab = 'howto') {
  document.getElementById('edu-overlay').classList.add('show');
  switchEduTab(tab);
}

function closeEdu() {
  document.getElementById('edu-overlay').classList.remove('show');
}

function switchEduTab(tab) {
  // Tabs
  document.querySelectorAll('.edu-tab').forEach(t => {
    t.classList.toggle('active', t.dataset.edu === tab);
  });
  // Bodies
  document.querySelectorAll('.edu-body').forEach(b => {
    b.classList.toggle('active', b.id === 'edu-' + tab);
  });
  // Inicializar demos según tab
  setTimeout(() => {
    if (tab === 'graphs') { eduGraphDemo('bfs'); }
    if (tab === 'sets')   { vennDemo('union'); }
    if (tab === 'logic')  { logicDemo('neg'); }
  }, 60);
}

/* ─────────────────────────────────────────────
   DEMO: GRAFO INTERACTIVO
───────────────────────────────────────────── */

let _eduGraphMode = 'bfs';

function eduGraphDemo(mode) {
  _eduGraphMode = mode;
  document.querySelectorAll('#edu-graphs .op-btn').forEach((b, i) => {
    b.classList.toggle('active', ['bfs','dijkstra','degree'][i] === mode);
  });

  const canvas = document.getElementById('edu-graph-canvas');
  if (!canvas) return;
  const c = canvas.getContext('2d');
  const dw = canvas.offsetWidth || 600;
  const dh = 180;
  canvas.width  = dw;
  canvas.height = dh;

  // Fondo
  c.fillStyle = '#111520';
  c.fillRect(0, 0, dw, dh);

  // Grid blueprint
  c.strokeStyle = 'rgba(42,95,158,0.08)';
  c.lineWidth = 0.5;
  for(let x=0; x<dw; x+=24){ c.beginPath(); c.moveTo(x,0); c.lineTo(x,dh); c.stroke(); }
  for(let y=0; y<dh; y+=24){ c.beginPath(); c.moveTo(0,y); c.lineTo(dw,y); c.stroke(); }

  if (!G || !G.vertices || G.vertices.size === 0) {
    c.fillStyle = 'rgba(200,168,75,0.4)';
    c.font = '11px JetBrains Mono';
    c.textAlign = 'center';
    c.fillText('Inicia una partida para ver el grafo en vivo', dw/2, dh/2);
    return;
  }

  const ORIGEN = 'cocina';
  const DESTINO = 'biblioteca';

  let highlighted = new Set();
  let distances   = new Map();
  let path        = [];
  let descText    = '';

  if (mode === 'bfs') {
    const res = G.bfs(ORIGEN, 2);
    highlighted = res.reachable;
    distances   = res.distances;
    descText = `BFS desde "${G.vertices.get(ORIGEN).name}" · alcance 2 pasos · O(V+E) · nodos en verde = alcanzables`;
  } else if (mode === 'dijkstra') {
    const res = G.dijkstra(ORIGEN, DESTINO);
    path = res.path;
    path.forEach(id => highlighted.add(id));
    descText = `Dijkstra: Cocina → Biblioteca · distancia mínima = ${res.dist} pasos · O((V+E) log V)`;
  } else {
    descText = `Grado de cada nodo (número de aristas). Cocina: ${G.gradoNodo('cocina')} · Ballroom: ${G.gradoNodo('ballroom')} · Billar: ${G.gradoNodo('billar')}`;
  }

  // Aristas
  const drawn = new Set();
  for (const [id, neighbors] of G.aristas) {
    for (const nb of neighbors) {
      const key = [id, nb].sort().join('|');
      if (drawn.has(key)) continue;
      drawn.add(key);
      const p1 = G.vertices.get(id);
      const p2 = G.vertices.get(nb);
      const inPath = path.includes(id) && path.includes(nb) &&
        Math.abs(path.indexOf(id) - path.indexOf(nb)) === 1;
      c.beginPath();
      c.moveTo(p1.x*dw, p1.y*dh);
      c.lineTo(p2.x*dw, p2.y*dh);
      c.strokeStyle = inPath ? 'rgba(200,168,75,0.7)' : 'rgba(200,168,75,0.15)';
      c.lineWidth   = inPath ? 2 : 1;
      c.setLineDash(inPath ? [] : [3,4]);
      c.stroke();
      c.setLineDash([]);
    }
  }

  // Nodos
  for (const [id, info] of G.vertices) {
    const px = info.x * dw;
    const py = info.y * dh;
    const isOrig  = id === ORIGEN && mode !== 'degree';
    const isDest  = id === DESTINO && mode === 'dijkstra';
    const isReach = highlighted.has(id);
    const grado   = G.gradoNodo(id);

    c.beginPath();
    c.arc(px, py, isOrig ? 10 : 7, 0, Math.PI*2);
    c.fillStyle = isOrig  ? '#c8a84b'
                : isDest  ? '#d04040'
                : isReach ? '#3aaa5a'
                :           '#1a2035';
    c.fill();
    c.strokeStyle = isOrig || isReach ? 'rgba(200,168,75,0.5)' : 'rgba(200,168,75,0.2)';
    c.lineWidth = 1;
    c.stroke();

    // Etiqueta
    c.font = '8px JetBrains Mono';
    c.fillStyle = isReach || isOrig ? '#c8bfa8' : '#4a4438';
    c.textAlign = 'center';
    c.fillText(info.name.substring(0,5), px, py - 13);

    if (mode === 'bfs' && distances.has(id) && distances.get(id) > 0) {
      c.fillStyle = '#3aaa5a';
      c.fillText('d='+distances.get(id), px, py + 18);
    }
    if (mode === 'degree') {
      c.fillStyle = '#c8a84b';
      c.fillText('g='+grado, px, py + 18);
    }
  }

  const descEl = document.getElementById('edu-graph-desc');
  if (descEl) descEl.textContent = '▸ ' + descText;
}

/* ─────────────────────────────────────────────
   DEMO: VENN INTERACTIVO
───────────────────────────────────────────── */

let _vennMode = 'union';

// Conjuntos de ejemplo con sospechosos/armas
const VENN_A = ['Coronel', 'Srta. Escarlata', 'Prof. Ciruela', 'Rev. Verde'];
const VENN_B = ['Prof. Ciruela', 'Rev. Verde', 'Sra. Pavorreal', 'Srta. Blanca'];
const VENN_U = ['Coronel', 'Srta. Escarlata', 'Prof. Ciruela', 'Sra. Pavorreal', 'Rev. Verde', 'Srta. Blanca'];

function vennDemo(mode) {
  _vennMode = mode;
  document.querySelectorAll('#edu-sets .op-btn').forEach(b => {
    b.classList.toggle('active', b.textContent.trim().replace(/\s/g,'') === {
      union: 'A∪B', intersect: 'A∩B', diff_ab: 'A−B', diff_ba: 'B−A', complement: 'Aᶜ'
    }[mode]);
  });

  const canvas = document.getElementById('edu-venn-canvas');
  if (!canvas) return;
  const c = canvas.getContext('2d');
  const dw = canvas.offsetWidth || 560;
  const dh = 200;
  canvas.width  = dw;
  canvas.height = dh;

  c.clearRect(0,0,dw,dh);
  c.fillStyle = '#111520';
  c.fillRect(0,0,dw,dh);

  const cx = dw/2, cy = dh/2;
  const r  = 65;
  const dx = 38;

  const inA    = (x,y) => Math.hypot(x-(cx-dx), y-cy) <= r;
  const inB    = (x,y) => Math.hypot(x-(cx+dx), y-cy) <= r;
  const inU    = true;

  function highlightRegion(test, color) {
    const img = c.createImageData(dw, dh);
    for(let y=0;y<dh;y++) for(let x=0;x<dw;x++) {
      if (test(x,y)) {
        const i = (y*dw+x)*4;
        const [r2,g,b] = color;
        img.data[i]=r2; img.data[i+1]=g; img.data[i+2]=b; img.data[i+3]=55;
      }
    }
    c.putImageData(img,0,0);
  }

  // Highlight region
  const regions = {
    union:      (x,y) => inA(x,y) || inB(x,y),
    intersect:  (x,y) => inA(x,y) && inB(x,y),
    diff_ab:    (x,y) => inA(x,y) && !inB(x,y),
    diff_ba:    (x,y) => !inA(x,y) && inB(x,y),
    complement: (x,y) => {
      const pad = 16;
      return !inA(x,y) && x>pad && x<dw-pad && y>pad && y<dh-pad;
    },
  };
  const colors = {
    union: [200,168,75], intersect: [40,160,160],
    diff_ab: [138,96,208], diff_ba: [208,64,64], complement: [58,170,90],
  };
  if (regions[mode]) highlightRegion(regions[mode], colors[mode]);

  // Círculos
  c.globalAlpha = 1;
  c.beginPath(); c.arc(cx-dx, cy, r, 0, Math.PI*2);
  c.strokeStyle = 'rgba(200,168,75,0.5)'; c.lineWidth = 1.5; c.stroke();
  c.beginPath(); c.arc(cx+dx, cy, r, 0, Math.PI*2);
  c.strokeStyle = 'rgba(40,160,160,0.5)'; c.lineWidth = 1.5; c.stroke();

  // Rectángulo universo
  c.strokeStyle = 'rgba(200,168,75,0.15)'; c.lineWidth = 1;
  c.strokeRect(14, 14, dw-28, dh-28);
  c.font = '9px JetBrains Mono'; c.fillStyle = 'rgba(200,168,75,0.3)';
  c.textAlign = 'left'; c.fillText('U', 20, 26);

  // Labels
  c.font = 'bold 12px Playfair Display';
  c.textAlign = 'center'; c.fillStyle = 'rgba(200,168,75,0.7)';
  c.fillText('A', cx - dx - r*0.6, cy - r*0.7);
  c.fillStyle = 'rgba(40,160,160,0.7)';
  c.fillText('B', cx + dx + r*0.6, cy - r*0.7);

  // Elementos
  const onlyA = VENN_A.filter(x => !VENN_B.includes(x));
  const inter = VENN_A.filter(x => VENN_B.includes(x));
  const onlyB = VENN_B.filter(x => !VENN_A.includes(x));
  c.font = '8px JetBrains Mono'; c.textAlign = 'center';

  const isHighA = ['union','diff_ab'].includes(mode);
  const isHighI = ['union','intersect'].includes(mode);
  const isHighB = ['union','diff_ba'].includes(mode);

  onlyA.forEach((el,i) => {
    c.fillStyle = isHighA ? '#e6c96a' : 'rgba(200,168,75,0.3)';
    c.fillText(el, cx-dx-22, cy - 14 + i*16);
  });
  inter.forEach((el,i) => {
    c.fillStyle = isHighI ? '#28a0a0' : 'rgba(40,160,160,0.3)';
    c.fillText(el, cx, cy - 8 + i*16);
  });
  onlyB.forEach((el,i) => {
    c.fillStyle = isHighB ? '#3aaa5a' : 'rgba(58,170,90,0.3)';
    c.fillText(el, cx+dx+22, cy - 14 + i*16);
  });

  const resultSet = {
    union:      [...new Set([...VENN_A, ...VENN_B])],
    intersect:  inter,
    diff_ab:    onlyA,
    diff_ba:    onlyB,
    complement: VENN_U.filter(x => !VENN_A.includes(x)),
  }[mode];

  const labels = {
    union:      `A ∪ B = {${resultSet.join(', ')}}  · |A ∪ B| = ${resultSet.length}`,
    intersect:  `A ∩ B = {${resultSet.join(', ')}}  · |A ∩ B| = ${resultSet.length}`,
    diff_ab:    `A − B = {${resultSet.join(', ')}}  · |A − B| = ${resultSet.length}`,
    diff_ba:    `B − A = {${resultSet.join(', ')}}  · |B − A| = ${resultSet.length}`,
    complement: `Aᶜ = U − A = {${resultSet.join(', ')}}  · |Aᶜ| = ${resultSet.length}`,
  }[mode];

  const descEl = document.getElementById('edu-venn-desc');
  if (descEl) descEl.textContent = '▸ ' + labels;
}

/* ─────────────────────────────────────────────
   DEMO: TABLAS DE VERDAD DINÁMICAS
───────────────────────────────────────────── */

function logicDemo(op) {
  document.querySelectorAll('#edu-logic .op-btn').forEach((b,i) => {
    b.classList.toggle('active', ['neg','and','or','imp','bic'][i] === op);
  });

  const defs = {
    neg: {
      header: ['p', '¬p'],
      rows: [[1,0],[0,1]],
      desc: '¬p (NOT): invierte el valor de verdad. Falso se vuelve verdadero y viceversa.',
    },
    and: {
      header: ['p', 'q', 'p ∧ q'],
      rows: [[1,1,1],[1,0,0],[0,1,0],[0,0,0]],
      desc: 'p ∧ q (AND): verdadero únicamente si AMBAS proposiciones son verdaderas.',
    },
    or: {
      header: ['p', 'q', 'p ∨ q'],
      rows: [[1,1,1],[1,0,1],[0,1,1],[0,0,0]],
      desc: 'p ∨ q (OR): verdadero si AL MENOS UNA proposición es verdadera.',
    },
    imp: {
      header: ['p', 'q', 'p → q'],
      rows: [[1,1,1],[1,0,0],[0,1,1],[0,0,1]],
      desc: 'p → q (Implicación): falso SOLO cuando la hipótesis p es V y la conclusión q es F.',
    },
    bic: {
      header: ['p', 'q', 'p ↔ q'],
      rows: [[1,1,1],[1,0,0],[0,1,0],[0,0,1]],
      desc: 'p ↔ q (Bicondicional): verdadero cuando p y q tienen el MISMO valor de verdad.',
    },
  };

  const def = defs[op];
  const lastCol = def.header.length - 1;

  let html = `<table class="edu-truth-table"><thead><tr>`;
  def.header.forEach(h => { html += `<th>${h}</th>`; });
  html += `</tr></thead><tbody>`;

  def.rows.forEach(row => {
    const result = row[lastCol];
    html += `<tr class="${result ? 't-true' : 't-false'}">`;
    row.forEach(v => {
      html += `<td>${v ? 'V' : 'F'}</td>`;
    });
    html += `</tr>`;
  });
  html += `</tbody></table>`;

  const wrap = document.getElementById('logic-table-wrap');
  if (wrap) wrap.innerHTML = html;

  const descEl = document.getElementById('logic-desc');
  if (descEl) descEl.textContent = '▸ ' + def.desc;
}

/* ─────────────────────────────────────────────
   RESIZE de canvas educativos
───────────────────────────────────────────── */
window.addEventListener('resize', () => {
  if (document.getElementById('edu-overlay').classList.contains('show')) {
    const activeTab = document.querySelector('.edu-tab.active');
    if (activeTab) switchEduTab(activeTab.dataset.edu);
  }
});
