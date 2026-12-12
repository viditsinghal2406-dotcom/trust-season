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
    // control: eight rounds of random pairing, so everyone has exactly eight partners, as on the grid,
    // and only the geography differs. (Village width is even, so nobody is left over.)
    const order = Array.from({ length: n }, (_, i) => i);
    for (let k = 0; k < 8; k++) {
      for (let i = n - 1; i > 0; i--) {
        const j = (town.rng() * (i + 1)) | 0;
        [order[i], order[j]] = [order[j], order[i]];
      }
      for (let i = 0; i + 1 < n; i += 2) link(order[i], order[i + 1]);
    }
  }
  return { lists, edges };
}

// Who to copy: the richest of the others if strictly richer than me, ties broken at random. Null means stay.
export function richer(i, others, scores, rng) {
  let best = scores[i], pick = [];
  for (const j of others) {
    if (scores[j] > best) { best = scores[j]; pick = [j]; }
    else if (scores[j] === best && pick.length) pick.push(j);
  }
  return pick.length ? pick[(rng() * pick.length) | 0] : null;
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
  town.played = cells; // who earned these scores
  for (let i = 0; i < n; i++) {
    const j = richer(i, lists[i], scores, rng);
    if (j !== null) next[i] = cells[j];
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
