import { INFO } from '../strategyInfo.js';

// Stacked share of the town over the seasons.
export function drawShares(canvas, history) {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(canvas.clientWidth * ratio);
  canvas.height = Math.round(canvas.clientHeight * ratio);
  const g = canvas.getContext('2d');
  const n = history.length;
  const span = Math.max(30, n - 1);
  const total = history[0].reduce((a, b) => a + b, 0);
  const base = new Array(n).fill(0);
  const X = (t) => (t / span) * canvas.width;
  for (let k = 0; k < history[0].length; k++) {
    g.beginPath();
    for (let t = 0; t < n; t++) g.lineTo(X(t), canvas.height * (1 - (base[t] + history[t][k]) / total));
    if (n === 1) g.lineTo(3 * ratio, canvas.height * (1 - (base[0] + history[0][k]) / total));
    if (n === 1) g.lineTo(3 * ratio, canvas.height * (1 - base[0] / total));
    for (let t = n - 1; t >= 0; t--) g.lineTo(X(t), canvas.height * (1 - base[t] / total));
    g.closePath();
    g.fillStyle = INFO[k].colour;
    g.fill();
    for (let t = 0; t < n; t++) base[t] += history[t][k];
  }
}
