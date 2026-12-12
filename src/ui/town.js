import { drawCrop } from './crops.js';
import { INFO } from '../strategyInfo.js';

const SEASONS = ['#e9dcb4', '#d3dca8', '#f0d58c', '#dccdb0']; // sowing, rains, harvest, fallow
export const seasonName = (g) => ['Sowing', 'Rains', 'Harvest', 'Fallow'][g % 4];

export function drawTown(canvas, town) {
  const ratio = window.devicePixelRatio || 1;
  const css = canvas.clientWidth;
  if (canvas.width !== Math.round(css * ratio)) canvas.width = canvas.height = Math.round(css * ratio);
  const g = canvas.getContext('2d');
  const cell = canvas.width / town.w;
  g.fillStyle = SEASONS[town.generation % 4];
  g.fillRect(0, 0, canvas.width, canvas.height);
  // the richest plot sets the scale, so plant size reads as last season's harvest
  let top = 0;
  for (const s of town.scores) if (s > top) top = s;
  for (let i = 0; i < town.cells.length; i++) {
    const x = (i % town.w) * cell, y = ((i / town.w) | 0) * cell;
    const kind = town.cells[i];
    g.fillStyle = INFO[kind].colour + '30';
    g.fillRect(x + cell * 0.04, y + cell * 0.04, cell * 0.92, cell * 0.92);
    const grown = top ? 0.6 + 0.38 * (town.scores[i] / top) : 0.8;
    drawCrop(g, kind, x + cell / 2, y + cell / 2, cell * grown);
  }
}
