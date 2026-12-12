// Everything needed to replay a run lives in the URL hash.
export const DEFAULTS = {
  seed: 7,
  mix: [30, 30, 40, 0, 0, 0, 0, 0],
  rounds: 10,
  noise: 0,
  mutation: 0,
  size: 24,
  mixed: false,
  custom: [1, 1, 0.33, 1, 0.33], // initial, bothCoop, cheated, iCheated, bothCheat
};

export function encode(s) {
  return new URLSearchParams({
    seed: s.seed, mix: s.mix.join('.'), rounds: s.rounds, noise: s.noise,
    mutation: s.mutation, size: s.size, mixed: s.mixed ? 1 : 0, custom: s.custom.join('_'),
  }).toString();
}

export function decode(hash) {
  const q = new URLSearchParams(hash.replace(/^#/, ''));
  const num = (key, lo, hi) => {
    const v = Number(q.get(key));
    return q.get(key) !== null && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : DEFAULTS[key];
  };
  const list = (key, sep, hi) => {
    const v = (q.get(key) || '').split(sep).map(Number);
    return q.has(key) && v.length === DEFAULTS[key].length && v.every((x) => x >= 0 && x <= hi) ? v : DEFAULTS[key].slice();
  };
  return {
    seed: Math.round(num('seed', 0, 999999)),
    mix: list('mix', '.', 100),
    rounds: Math.round(num('rounds', 1, 50)),
    noise: num('noise', 0, 0.5),
    mutation: num('mutation', 0, 0.05),
    size: Math.round(num('size', 10, 40)),
    mixed: q.get('mixed') === '1',
    custom: list('custom', '_', 1),
  };
}
