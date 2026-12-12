import { payoff } from './payoff.js';

// Play two strategies for `rounds` rounds. Each intended move flips with probability `noise`.
export function play(a, b, rounds, noise, rng) {
  const ha = [], hb = [];
  let sa = 0, sb = 0;
  for (let i = 0; i < rounds; i++) {
    let ma = a.move(ha, hb, rng);
    let mb = b.move(hb, ha, rng);
    if (noise > 0) {
      if (rng() < noise) ma = 1 - ma;
      if (rng() < noise) mb = 1 - mb;
    }
    const [pa, pb] = payoff(ma, mb);
    sa += pa; sb += pb;
    ha.push(ma); hb.push(mb);
  }
  return { sa, sb, ha, hb };
}
