/**
 * board.js — Renderizado del Tablero Principal
 * Misterio en Villa Oscura — Rediseño Visual v2
 *
 * Cada habitación tiene identidad visual propia:
 * paleta, icono arquitectónico, decoración temática.
 * Conexiones estilizadas con iluminación ambiental.
 */

const boardCanvas = document.getElementById('board');
const ctx         = boardCanvas.getContext('2d');

let W = 0;
let H = 0;

/* ── Dimensiones de habitaciones ── */
const ROOM_W = 96;
const ROOM_H = 52;

/* ──────────────────────────────────────────────
   IDENTIDAD VISUAL POR HABITACIÓN
   Cada cuarto tiene: paleta propia, icono, patrón
────────────────────────────────────────────── */
const ROOM_IDENTITY = {
  cocina:     { accent: '#d4804a', dim: '#5a2e12', icon: '🔪', pattern: 'tiles',    label: 'COCINA'      },
  ballroom:   { accent: '#7a60d0', dim: '#2a1a5a', icon: '🎵', pattern: 'parquet',  label: 'SALÓN'       },
  conserv:    { accent: '#4a9a60', dim: '#1a3a22', icon: '🌿', pattern: 'garden',   label: 'CONSERV.'    },
  billar:     { accent: '#60a0c8', dim: '#1a3a5a', icon: '🎱', pattern: 'felt',     label: 'BILLAR'      },
  biblioteca: { accent: '#c8a84b', dim: '#4a3a10', icon: '📚', pattern: 'shelves',  label: 'BIBLIOTECA'  },
  estudio:    { accent: '#b05050', dim: '#4a1818', icon: '🕯', pattern: 'wood',     label: 'ESTUDIO'     },
  sala:       { accent: '#a08060', dim: '#3a2812', icon: '🛋', pattern: 'carpet',   label: 'SALA'        },
  comedor:    { accent: '#8ab040', dim: '#2a3a10', icon: '🍷', pattern: 'marble',   label: 'COMEDOR'     },
};

/* ──────────────────────────────────────────────
   RESIZE
────────────────────────────────────────────── */
function resizeCanvas() {
  const wrap = document.getElementById('canvas-wrap');
  W = wrap.clientWidth;
  H = wrap.clientHeight;
  boardCanvas.width  = W;
  boardCanvas.height = H;
  renderBoard();
}

/* ──────────────────────────────────────────────
   HELPERS
────────────────────────────────────────────── */
function getRoomPixel(id) {
  const r = CUARTOS_DEF.find(c => c.id === id);
  return { x: r.x * W, y: r.y * H };
}

function roundRect(cx, x, y, w, h, r) {
  cx.beginPath();
  cx.moveTo(x+r, y); cx.lineTo(x+w-r, y); cx.arcTo(x+w,y, x+w,y+r, r);
  cx.lineTo(x+w, y+h-r); cx.arcTo(x+w,y+h, x+w-r,y+h, r);
  cx.lineTo(x+r, y+h);   cx.arcTo(x,y+h, x,y+h-r, r);
  cx.lineTo(x, y+r);     cx.arcTo(x,y, x+r,y, r);
  cx.closePath();
}

/* Patrón de piso según habitación */
function drawFloorPattern(id, px, py) {
  const id2 = ROOM_IDENTITY[id];
  if (!id2) return;
  const rx = px - ROOM_W/2 + 4;
  const ry = py - ROOM_H/2 + 18;
  const rw = ROOM_W - 8;
  const rh = ROOM_H - 22;
  ctx.save();
  ctx.beginPath();
  roundRect(ctx, px-ROOM_W/2+2, py-ROOM_H/2+14, ROOM_W-4, ROOM_H-18, 3);
  ctx.clip();

  switch(id2.pattern) {
    case 'tiles': {
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 0.5;
      for(let x=rx; x<rx+rw; x+=8) {
        ctx.beginPath(); ctx.moveTo(x,ry); ctx.lineTo(x,ry+rh); ctx.stroke();
      }
      for(let y=ry; y<ry+rh; y+=8) {
        ctx.beginPath(); ctx.moveTo(rx,y); ctx.lineTo(rx+rw,y); ctx.stroke();
      }
      break;
    }
    case 'parquet': {
      ctx.strokeStyle = 'rgba(255,255,255,0.04)';
      ctx.lineWidth = 0.5;
      for(let x=rx; x<rx+rw; x+=12) {
        ctx.beginPath(); ctx.moveTo(x,ry); ctx.lineTo(x+6,ry+rh); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x+6,ry); ctx.lineTo(x,ry+rh); ctx.stroke();
      }
      break;
    }
    case 'shelves': {
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      for(let y=ry+5; y<ry+rh; y+=8) {
        ctx.beginPath(); ctx.moveTo(rx,y); ctx.lineTo(rx+rw,y); ctx.stroke();
      }
      break;
    }
    default: {
      ctx.strokeStyle = 'rgba(255,255,255,0.03)';
      ctx.lineWidth = 0.5;
      for(let x=rx; x<rx+rw; x+=10) {
        ctx.beginPath(); ctx.moveTo(x,ry); ctx.lineTo(x,ry+rh); ctx.stroke();
      }
      break;
    }
  }
  ctx.restore();
}

/* Token de jugador */
function drawToken(x, y, color, label, ring = false) {
  // Anillo exterior
  if (ring) {
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI*2);
    ctx.strokeStyle = color + '55';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // Sombra
  ctx.shadowColor = color;
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.arc(x, y, 8, 0, Math.PI*2);
  const tg = ctx.createRadialGradient(x-2, y-2, 0, x, y, 8);
  tg.addColorStop(0, color + 'ff');
  tg.addColorStop(1, color + '99');
  ctx.fillStyle = tg;
  ctx.fill();
  ctx.shadowBlur = 0;
  // Label
  ctx.font = 'bold 7px "JetBrains Mono"';
  ctx.fillStyle = '#080a0f';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y);
}

/* ──────────────────────────────────────────────
   RENDER PRINCIPAL
────────────────────────────────────────────── */
function renderBoard() {
  if (!W || !G.vertices) return;

  ctx.clearRect(0, 0, W, H);

  /* ── Fondo oscuro ── */
  const bgGrad = ctx.createRadialGradient(W*0.5, H*0.4, 0, W*0.5, H*0.5, Math.max(W,H)*0.7);
  bgGrad.addColorStop(0, '#111520');
  bgGrad.addColorStop(1, '#080a0f');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  /* ── Grid blueprint ── */
  ctx.strokeStyle = 'rgba(42,95,158,0.06)';
  ctx.lineWidth = 0.5;
  for(let x=0; x<W; x+=28) {
    ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,H); ctx.stroke();
  }
  for(let y=0; y<H; y+=28) {
    ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke();
  }

  /* ── BFS reachable ── */
  let reachable = new Set();
  if (state.fase === 'move' && state.turnoActual === 0) {
    reachable = G.bfs(state.jugadorPos, 2).reachable;
  }

  /* ── Aristas / corredores ── */
  const drawnEdges = new Set();
  for (const [id, neighbors] of G.aristas) {
    for (const nb of neighbors) {
      const key = [id, nb].sort().join('|');
      if (drawnEdges.has(key)) continue;
      drawnEdges.add(key);

      const p1 = getRoomPixel(id);
      const p2 = getRoomPixel(nb);

      // Halo de corredor
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = 'rgba(200,168,75,0.06)';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Línea principal
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = 'rgba(200,168,75,0.22)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineCap = 'butt';

      // Punto de conexión
      const mx = (p1.x + p2.x)/2;
      const my = (p1.y + p2.y)/2;
      ctx.beginPath();
      ctx.arc(mx, my, 2, 0, Math.PI*2);
      ctx.fillStyle = 'rgba(200,168,75,0.25)';
      ctx.fill();
    }
  }

  /* ── Cuartos ── */
  for (const [id, info] of G.vertices) {
    const px = info.x * W;
    const py = info.y * H;
    const identity = ROOM_IDENTITY[id] || { accent: '#c8a84b', dim: '#5a4a1a', icon: '🏛', label: id };

    const isPlayer    = state.jugadorPos === id;
    const isIA        = state.iaPos === id;
    const isReachable = reachable.has(id);
    const isSolRoom   = state.gameOver && state.solucion && state.solucion.l === id;

    /* Glow ambiental exterior */
    const glowColor = isPlayer    ? identity.accent + '40'
                    : isReachable ? '#3aaa5a30'
                    : isSolRoom   ? '#d0404038'
                    :               identity.accent + '12';
    const glowRadius = isPlayer ? 28 : 18;
    const glow = ctx.createRadialGradient(px, py, 0, px, py, glowRadius*1.6);
    glow.addColorStop(0, glowColor);
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(px - glowRadius*2, py - glowRadius*2, glowRadius*4, glowRadius*4);

    /* Sombra del rectángulo */
    ctx.shadowColor = isPlayer ? identity.accent : 'rgba(0,0,0,0.6)';
    ctx.shadowBlur  = isPlayer ? 18 : 8;
    ctx.shadowOffsetY = isPlayer ? 0 : 3;

    /* ── Fondo del cuarto ── */
    const grad = ctx.createLinearGradient(
      px - ROOM_W/2, py - ROOM_H/2,
      px + ROOM_W/2, py + ROOM_H/2
    );
    if (isSolRoom) {
      grad.addColorStop(0, 'rgba(90,26,26,0.95)');
      grad.addColorStop(1, 'rgba(40,10,10,0.9)');
    } else if (isReachable) {
      grad.addColorStop(0, 'rgba(28,58,38,0.95)');
      grad.addColorStop(1, 'rgba(12,28,16,0.9)');
    } else {
      grad.addColorStop(0, identity.dim + 'f8');
      grad.addColorStop(0.5, identity.dim + 'cc');
      grad.addColorStop(1, '#0d101888');
    }
    ctx.fillStyle = grad;
    roundRect(ctx, px - ROOM_W/2, py - ROOM_H/2, ROOM_W, ROOM_H, 5);
    ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;

    /* Patrón de suelo */
    drawFloorPattern(id, px, py);

    /* Borde del cuarto */
    const borderColor = isPlayer    ? identity.accent
                      : isReachable ? '#3aaa5a'
                      : isSolRoom   ? '#d04040'
                      :               identity.accent + '60';
    ctx.strokeStyle = borderColor;
    ctx.lineWidth   = isPlayer ? 1.5 : 0.8;
    ctx.stroke();

    /* Línea superior de acento (como rodapié arquitectónico) */
    ctx.beginPath();
    ctx.moveTo(px - ROOM_W/2 + 5, py - ROOM_H/2 + 1);
    ctx.lineTo(px + ROOM_W/2 - 5, py - ROOM_H/2 + 1);
    ctx.strokeStyle = identity.accent + (isPlayer ? 'cc' : '44');
    ctx.lineWidth = 1.5;
    ctx.stroke();

    /* ── Icono de habitación ── */
    ctx.font = '10px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(identity.icon, px - ROOM_W/2 + 10, py - ROOM_H/2 + 9);

    /* ── Nombre / label ── */
    ctx.font         = `${isPlayer ? 'bold ' : ''}10px "JetBrains Mono"`;
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle    = isPlayer    ? identity.accent
                     : isReachable ? '#3aaa5a'
                     :               identity.accent + 'aa';
    ctx.fillText(identity.label, px + 4, py - ROOM_H/2 + 9);

    /* Nombre completo en centro del cuarto */
    ctx.font         = '9px "Crimson Text"';
    ctx.fillStyle    = isPlayer ? '#e8e0cc' : '#7a706088';
    ctx.fillText(info.name, px, py + 4);

    /* ── Tokens ── */
    if (isPlayer && isIA) {
      drawToken(px - 11, py + 14, identity.accent, 'T', true);
      drawToken(px + 11, py + 14, '#d04040', 'IA', false);
    } else {
      if (isPlayer) drawToken(px, py + 14, identity.accent, 'T', true);
      if (isIA)     drawToken(px, py + 14, '#d04040', 'IA', false);
    }
  }

  /* ── HUD — indicador de fase ── */
  if (state.fase === 'move') {
    const hud = 'Selecciona un cuarto verde — BFS alcance 2';
    ctx.font = '10px "JetBrains Mono"';
    const tw = ctx.measureText(hud).width;
    const hx = W/2 - tw/2 - 10;
    const hy = H - 22;
    ctx.fillStyle = 'rgba(8,10,15,0.75)';
    ctx.beginPath();
    ctx.roundRect(hx - 4, hy - 8, tw + 28, 20, 3);
    ctx.fill();
    ctx.fillStyle = '#3aaa5a';
    ctx.textAlign = 'left';
    ctx.fillText('▸ ' + hud, hx, hy + 2);
  }

  /* ── Título de la mansión ── */
  ctx.font = '10px "JetBrains Mono"';
  ctx.fillStyle = 'rgba(200,168,75,0.25)';
  ctx.textAlign = 'center';
  ctx.fillText('— VILLA OSCURA —', W/2, 16);
}

/* ──────────────────────────────────────────────
   CLICK EN CANVAS
────────────────────────────────────────────── */
boardCanvas.addEventListener('click', (e) => {
  if (state.fase !== 'move' || state.turnoActual !== 0) return;

  const rect = boardCanvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;

  const { reachable } = G.bfs(state.jugadorPos, 2);

  for (const id of reachable) {
    const info = G.vertices.get(id);
    const px = info.x * W;
    const py = info.y * H;

    if (mx >= px-ROOM_W/2 && mx <= px+ROOM_W/2 && my >= py-ROOM_H/2 && my <= py+ROOM_H/2) {
      moveJugador(id);
      return;
    }
  }
});
