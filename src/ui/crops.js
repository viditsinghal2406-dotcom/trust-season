import { INFO } from '../strategyInfo.js';

// Hand-built glyphs, drawn in a unit box centred on (0,0), roughly -0.5..0.5.
const stroke = (g, pts) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };

const DRAW = {
  rice(g) { for (const x of [-0.25, 0, 0.25]) { stroke(g, [x, 0.4, x - 0.02, 0]); stroke(g, [x - 0.02, 0.1, x - 0.14, -0.2]); stroke(g, [x - 0.02, 0.05, x + 0.14, -0.28]); } },
  thorn(g) { stroke(g, [-0.38, 0.38, 0, -0.1, 0.38, 0.38]); stroke(g, [0, 0.4, 0, -0.4]); for (const [x, y] of [[-0.2, 0.18], [0.2, 0.18], [0, -0.2]]) { stroke(g, [x, y, x - 0.14, y - 0.14]); stroke(g, [x, y, x + 0.14, y - 0.14]); } },
  sugarcane(g) { for (const x of [-0.22, 0.02, 0.24]) { stroke(g, [x, 0.42, x + 0.04, -0.38]); for (const y of [0.18, -0.08]) stroke(g, [x - 0.07, y, x + 0.09, y - 0.02]); stroke(g, [x + 0.04, -0.3, x + 0.18, -0.42]); } },
  chilli(g) { stroke(g, [0, 0.42, 0, -0.3]); for (const [x, y] of [[-0.22, -0.1], [0.22, 0], [0, -0.34]]) { g.beginPath(); g.ellipse(x, y, 0.09, 0.2, x * 1.5, 0, Math.PI * 2); g.fill(); } },
  mustard(g) { for (const [x, y] of [[-0.24, -0.16], [0.02, -0.34], [0.26, -0.1]]) { stroke(g, [0, 0.42, x, y]); for (const [dx, dy] of [[0, -0.07], [-0.08, 0.02], [0.08, 0.02]]) dot(g, x + dx, y + dy, 0.075); } },
  millet(g) { for (const x of [-0.18, 0.18]) { stroke(g, [x, 0.42, x, -0.05]); g.beginPath(); g.ellipse(x, -0.22, 0.1, 0.24, x, 0, Math.PI * 2); g.fill(); } },
  wildflower(g) { stroke(g, [0, 0.42, 0, -0.05]); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; dot(g, Math.cos(a) * 0.19, -0.18 + Math.sin(a) * 0.19, 0.09); } },
  marigold(g) { stroke(g, [0, 0.42, 0, 0]); stroke(g, [0, 0.25, -0.22, 0.1]); dot(g, 0, -0.14, 0.26); g.strokeStyle = '#f7ecd0'; g.beginPath(); g.arc(0, -0.14, 0.13, 0, Math.PI * 2); g.stroke(); },
};

export function drawCrop(g, kind, cx, cy, size, ink) {
  g.save();
  g.translate(cx, cy);
  g.scale(size, size);
  g.lineWidth = 0.075;
  g.lineCap = 'round';
  g.strokeStyle = g.fillStyle = ink ?? INFO[kind].colour;
  DRAW[INFO[kind].crop](g);
  g.restore();
}

export function cropIcon(kind, px = 26) {
  const c = document.createElement('canvas');
  const ratio = window.devicePixelRatio || 1;
  c.width = c.height = px * ratio;
  c.style.width = c.style.height = px + 'px';
  c.setAttribute('aria-hidden', 'true');
  drawCrop(c.getContext('2d'), kind, c.width / 2, c.height / 2, c.width * 0.95);
  return c;
}
