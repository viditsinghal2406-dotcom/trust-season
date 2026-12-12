import { play } from './match.js';

// A town on a torus. Each person plays their 8 neighbours for `rounds` rounds,
// then imitates the best-scoring person among themselves and their neighbours
// (only if that person scored strictly more). Ties go to a random pick.
// `mixed: true` is the control: partners are re-drawn at random every generation.
export function makeTown({ w, h, pool, mix, rounds, noise, mutation, mixed = false }, rng) {
  const n = w * h;
  const cells = new Array(n);
  const weights = mix.reduce((s, x) => s + x, 0);
  for (let i = 0; i < n; i++) {
    let r = rng() * weights, k = 0;
    while (k < mix.length - 1 && r >= mix[k]) { r -= mix[k]; k++; }
    cells[i] = k;
  }
  return { w, h, pool, rounds, noise, mutation, mixed, cells, scores: new Float64Array(n), generation: 0, rng };
}

export function neighbours(town, i) {
  const { w, h } = town;
  const x = i % w, y = (i / w) | 0;
  const out = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      out.push(((y + dy + h) % h) * w + ((x + dx + w) % w));
    }
  }
  return out;
}

// Returns who each person can imitate (lists) and which pairs play (edges, each pair once).
function partners(town) {
  const n = town.w * town.h;
  const lists = Array.from({ length: n }, () => []);
  const edges = [];
  const link = (i, j) => { lists[i].push(j); lists[j].push(i); edges.push([i, j]); };
  if (!town.mixed) {
    for (let i = 0; i < n; i++) for (const j of neighbours(town, i)) if (j > i) link(i, j);
  } else {
    // control: 4 random partners each, so about 8 per person, with no spatial structure
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 4; k++) {
        let j = (town.rng() * n) | 0;
        if (j === i) j = (j + 1) % n;
        link(i, j);
      }
    }
  }
  return { lists, edges };
}

export function step(town) {
  const { cells, pool, rounds, noise, rng } = town;
  const n = cells.length;
  const { lists, edges } = partners(town);
  const scores = new Float64Array(n);
  for (const [i, j] of edges) {
    const r = play(pool[cells[i]], pool[cells[j]], rounds, noise, rng);
    scores[i] += r.sa; scores[j] += r.sb;
  }
  const next = cells.slice();
  for (let i = 0; i < n; i++) {
    let best = scores[i], pick = [];
    for (const j of lists[i]) {
      if (scores[j] > best) { best = scores[j]; pick = [j]; }
      else if (scores[j] === best && pick.length) pick.push(j);
    }
    if (pick.length) next[i] = cells[pick[(rng() * pick.length) | 0]];
  }
  if (town.mutation > 0) {
    for (let i = 0; i < n; i++) {
      if (rng() < town.mutation) next[i] = (rng() * pool.length) | 0;
    }
  }
  town.cells = next;
  town.scores = scores;
  town.generation++;
}

export function shares(town) {
  const c = new Array(town.pool.length).fill(0);
  for (const k of town.cells) c[k]++;
  return c;
}
