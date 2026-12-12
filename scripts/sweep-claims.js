// Runs every number the site quotes, over seeds that were never used while tuning.
//   node scripts/sweep-claims.js          recompute and write src/claims.json
//   node scripts/sweep-claims.js --check  fail if claims.json is stale or a claim no longer holds
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { beats, townSweep, NICE_FIELD } from '../src/core/sweep.js';
import { makeRoster } from '../src/core/strategies.js';

const root = new URL('..', import.meta.url);
const coreHash = () => {
  const h = createHash('sha256');
  for (const f of readdirSync(new URL('src/core/', root)).sort()) h.update(readFileSync(new URL('src/core/' + f, root), 'utf8').replace(/\r/g, ''));
  h.update(readFileSync(new URL('scripts/sweep-claims.js', root), 'utf8').replace(/\r/g, ''));
  return h.digest('hex').slice(0, 16);
};

if (process.argv.includes('--check')) {
  const saved = JSON.parse(readFileSync(new URL('src/claims.json', root)));
  const failed = Object.entries(saved.claims).filter(([, c]) => !c.pass).map(([k]) => k);
  if (saved.hash !== coreHash()) { console.error('claims.json is stale: run npm run claims'); process.exit(1); }
  if (failed.length) { console.error('claims that no longer hold: ' + failed.join(', ')); process.exit(1); }
  console.log('claims ok');
  process.exit(0);
}

const seeds = (from, n) => Array.from({ length: n }, (_, i) => from + i);
const S200 = seeds(5000, 200);
const S100 = seeds(9000, 100);
const claims = {};
const claim = (key, data, pass) => { claims[key] = { ...data, pass }; console.log(key, pass ? 'PASS' : 'FAIL', JSON.stringify(data)); };

const shortGame = beats(makeRoster, 'Always cheat', 'Tit for tat', { rounds: 1, noise: 0, seeds: S200 });
claim('oneShotCheatWins', shortGame, shortGame.ci[0] > 0.6);
const longGame = beats(makeRoster, 'Tit for tat', 'Always cheat', { rounds: 200, noise: 0, seeds: S200 });
claim('longGameTftBeatsCheat', longGame, longGame.ci[0] > 0.95);
const niceNoise = beats(NICE_FIELD, 'Generous tit for tat', 'Tit for tat', { rounds: 200, noise: 0.05, seeds: S200 });
claim('generousWinsAmongNice', niceNoise, niceNoise.ci[0] > 0.5);
const fullNoise = beats(makeRoster, 'Generous tit for tat', 'Tit for tat', { rounds: 200, noise: 0.05, seeds: S200 });
claim('generousLosesInFullRoster', fullNoise, fullNoise.ci[1] < 0.5);

// Town: a third always-cooperate, a third always-cheat, the rest tit for tat.
const mix = [30, 30, 40, 0, 0, 0, 0];
const spatial = townSweep({ mix, rounds: 2, mixed: false, seeds: S100 });
const mixedCtl = townSweep({ mix, rounds: 2, mixed: true, seeds: S100 });
claim('neighboursProtectCooperators', { spatial, mixed: mixedCtl }, spatial.ci[0] > mixedCtl.ci[1]);
const one = townSweep({ mix, rounds: 1, mixed: false, seeds: S100 });
claim('oneRoundTownFallsToCheats', one, one.ci[1] < 0.1);
const longStrangers = townSweep({ mix, rounds: 10, mixed: true, seeds: S100 });
claim('longSeasonsStrangers', longStrangers, longStrangers.ci[0] > 0.5);

writeFileSync(new URL('src/claims.json', root), JSON.stringify({ hash: coreHash(), claims }, null, 2) + '\n');
