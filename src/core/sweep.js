import { makeRng } from './rng.js';
import { roundRobin } from './tournament.js';
import { makeTown, step, shares } from './evolution.js';
import { play } from './match.js';
import * as S from './strategies.js';

// Forgiveness claim: half tit for tat, half generous.
export const FORGIVE_MIX = [0, 0, 50, 0, 50, 0, 0, 0];

// Town claims: a third always cooperate, a third always cheat, the rest tit for tat.
export const CLAIM_MIX = [30, 30, 40, 0, 0, 0, 0];
export const NICE_FIELD = () => [S.alwaysCooperate(), S.titForTat(), S.grudger(), S.generousTitForTat()];

// 95% Wilson interval for a proportion
export function wilson(k, n) {
  const z = 1.96, p = k / n, d = 1 + z * z / n;
  const mid = (p + z * z / (2 * n)) / d;
  const half = (z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / d;
  return [Math.max(0, mid - half), Math.min(1, mid + half)];
}

// Fraction of seeds in which strategy `a` ends with more points than `b`.
export function beats(field, a, b, { rounds, noise, seeds, selfPlay = true }) {
  let wins = 0, diff = 0;
  for (const seed of seeds) {
    const t = roundRobin(field(), rounds, noise, makeRng(seed), { selfPlay });
    const sa = t.find((x) => x.name === a).total, sb = t.find((x) => x.name === b).total;
    if (sa > sb) wins++;
    diff += sa - sb;
  }
  return { wins, n: seeds.length, rate: wins / seeds.length, ci: wilson(wins, seeds.length), meanDiff: diff / seeds.length };
}

// Run a town many times; report how much of it ends up "nice" and how often cheaters nearly vanish.
export function townSweep({ mix, rounds, noise = 0, mixed, size = 20, generations = 100, mutation = 0, seeds }) {
  let nice = 0, cleared = 0, forgiversAhead = 0;
  const total = size * size;
  for (const seed of seeds) {
    const town = makeTown({ w: size, h: size, pool: S.makeRoster(), mix, rounds, noise, mutation, mixed }, makeRng(seed));
    for (let g = 0; g < generations; g++) step(town);
    const s = shares(town); // order: ALLC, ALLD, TFT, Grudger, GTFT, Detective, Random
    nice += (s[0] + s[2] + s[3] + s[4]) / total;
    if (s[1] / total < 0.1) cleared++;
    if (s[4] > s[2]) forgiversAhead++;
  }
  return { niceShare: nice / seeds.length, cleared, forgiversAhead, n: seeds.length, rate: cleared / seeds.length, ci: wilson(cleared, seeds.length) };
}

export function forgivingPairs(seeds) {
  const earns = (make, seed) => play(make(), make(), 200, 0.05, makeRng(seed)).sa;
  return { wins: seeds.filter((s) => earns(S.generousTitForTat, s) > earns(S.titForTat, s)).length, n: seeds.length };
}

export const forgivingHeadOn = (seeds) =>
  beats(NICE_FIELD, 'Generous tit for tat', 'Tit for tat', { rounds: 200, noise: 0.05, seeds, selfPlay: false });

export function forgivingTown(seeds) {
  const town = (mixed) => townSweep({ mix: FORGIVE_MIX, rounds: 10, noise: 0.05, mixed, seeds }).forgiversAhead;
  return { grid: town(false), strangers: town(true), n: seeds.length };
}
