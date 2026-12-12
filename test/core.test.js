import { describe, it, expect } from 'vitest';
import { makeRng } from '../src/core/rng.js';
import { payoff } from '../src/core/payoff.js';
import { play } from '../src/core/match.js';
import { roundRobin } from '../src/core/tournament.js';
import { makeTown, step, shares, neighbours, richer } from '../src/core/evolution.js';
import * as S from '../src/core/strategies.js';

describe('payoff', () => {
  it('matches the 5/3/1/0 table', () => {
    expect(payoff(1, 1)).toEqual([3, 3]);
    expect(payoff(1, 0)).toEqual([0, 5]);
    expect(payoff(0, 1)).toEqual([5, 0]);
    expect(payoff(0, 0)).toEqual([1, 1]);
  });
});

describe('hand-computed matches', () => {
  const rng = makeRng(1);
  it('tit for tat vs always cheat, 5 rounds: 4 vs 9', () => {
    const r = play(S.titForTat(), S.alwaysCheat(), 5, 0, rng);
    expect([r.sa, r.sb]).toEqual([4, 9]);
  });
  it('always cooperate vs itself, 10 rounds: 30 each', () => {
    const r = play(S.alwaysCooperate(), S.alwaysCooperate(), 10, 0, rng);
    expect([r.sa, r.sb]).toEqual([30, 30]);
  });
  it('detective vs tit for tat, 5 rounds: 14 vs 14', () => {
    const r = play(S.detective(), S.titForTat(), 5, 0, rng);
    expect([r.sa, r.sb]).toEqual([14, 14]);
  });
  it('grudger vs detective: grudger never forgives the probe', () => {
    const r = play(S.grudger(), S.detective(), 6, 0, rng);
    expect(r.ha).toEqual([1, 1, 0, 0, 0, 0]);
  });
  it('noise 1 flips every move', () => {
    const r = play(S.alwaysCooperate(), S.alwaysCooperate(), 4, 1, rng);
    expect(r.ha).toEqual([0, 0, 0, 0]);
  });
});

describe('tournament', () => {
  it('tit for tat outscores always cheat over 200 rounds (full roster, self-play)', () => {
    const t = roundRobin(S.makeRoster(), 200, 0, makeRng(3));
    const score = (n) => t.find((x) => x.name === n).perRound;
    expect(score('Tit for tat')).toBeGreaterThan(score('Always cheat'));
  });
  it('always cheat wins a one-round tournament', () => {
    const t = roundRobin(S.makeRoster(), 1, 0, makeRng(3));
    expect(t[0].name).toBe('Always cheat');
  });
  it('two generous tit-for-tats earn more than two tit-for-tats under 5% mistakes (tuning seeds 1-60)', () => {
    let wins = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const rng = makeRng(seed);
      const g = play(S.generousTitForTat(), S.generousTitForTat(), 200, 0.05, rng).sa;
      const t = play(S.titForTat(), S.titForTat(), 200, 0.05, rng).sa;
      if (g > t) wins++;
    }
    expect(wins / 60).toBeGreaterThan(0.9);
  });
  it('in a round-robin of nice players that includes self-play, generous beats plain at 5% mistakes (tuning seeds 1-60)', () => {
    let wins = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const nice = [S.titForTat(), S.generousTitForTat(), S.grudger(), S.alwaysCooperate()];
      const t = roundRobin(nice, 200, 0.05, makeRng(seed));
      if (t.find((x) => x.name === 'Generous tit for tat').total > t.find((x) => x.name === 'Tit for tat').total) wins++;
    }
    expect(wins / 60).toBeGreaterThan(0.6);
  });
});

describe('evolution', () => {
  const base = { w: 12, h: 12, pool: S.makeRoster(), mix: [1, 1, 1, 0, 0, 0, 0], rounds: 8, noise: 0, mutation: 0 };
  it('without mutation never invents a strategy and keeps the head count', () => {
    const town = makeTown(base, makeRng(5));
    for (let g = 0; g < 40; g++) {
      step(town);
      const s = shares(town);
      expect(s.slice(3).every((x) => x === 0)).toBe(true);
      expect(s.reduce((a, b) => a + b, 0)).toBe(144);
    }
  });
  it('on the grid with mistakes, forgivers out-spread tit for tat (tuning seeds 1-10)', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const town = makeTown({ ...base, w: 20, h: 20, mix: [0, 0, 1, 0, 1, 0, 0], rounds: 10, noise: 0.05 }, makeRng(seed));
      for (let g = 0; g < 100; g++) step(town);
      expect(shares(town)[4]).toBeGreaterThan(shares(town)[2]);
    }
  });
  it('is deterministic for a seed', () => {
    const run = () => { const t = makeTown(base, makeRng(9)); for (let i = 0; i < 10; i++) step(t); return t.cells.join(''); };
    expect(run()).toBe(run());
  });
  it('wraps around the edges', () => {
    const town = makeTown(base, makeRng(1));
    const n = neighbours(town, 0);
    expect(n).toContain(143);      // diagonal across both edges
    expect(n).toContain(11);       // left across the edge
    expect(n).toContain(132);      // up across the edge
    expect(new Set(n).size).toBe(8);
  });
  it('mutation can bring in new strategies', () => {
    const town = makeTown({ ...base, mutation: 0.05 }, makeRng(2));
    for (let g = 0; g < 20; g++) step(town);
    expect(shares(town).slice(3).some((x) => x > 0)).toBe(true);
  });
});

describe('copying', () => {
  it('breaks ties between equally rich neighbours at random', () => {
    const picks = new Set();
    for (let seed = 1; seed <= 40; seed++) picks.add(richer(0, [1, 2, 3], [1, 9, 9, 4], makeRng(seed)));
    expect([...picks].sort()).toEqual([1, 2]);
  });
  it('stays put when nobody is strictly richer', () => {
    expect(richer(0, [1, 2], [9, 9, 3], makeRng(1))).toBe(null);
  });
});

describe('detective under mistakes', () => {
  // It can only see what happened, so a pushover's slip looks like a reply.
  it('exploits an opponent that never cheated during the probe', () => {
    expect(S.detective().move([1, 0, 1, 1], [1, 1, 1, 1])).toBe(0);
  });
  it('treats one accidental cheat during the probe as retaliation and plays tit for tat', () => {
    expect(S.detective().move([1, 0, 1, 1], [1, 1, 0, 1])).toBe(1);
  });
  it('ignores what it meant to do and counts what happened', () => {
    const r = play(S.detective(), S.titForTat(), 8, 0.3, makeRng(4));
    for (let i = 5; i < 8; i++) {
      const move = S.detective().move(r.ha.slice(0, i), r.hb.slice(0, i));
      expect(move).toBe(r.hb.slice(0, 4).includes(0) ? r.hb[i - 1] : 0);
    }
  });
});
