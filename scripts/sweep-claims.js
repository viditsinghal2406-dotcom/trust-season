// Runs every number the site quotes, over seeds that were never used while tuning.
//   node scripts/sweep-claims.js          recompute and write src/claims.json
//   node scripts/sweep-claims.js --check  fail if claims.json is stale or a claim no longer holds
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { beats, townSweep, NICE_FIELD, CLAIM_MIX, FORGIVE_MIX } from '../src/core/sweep.js';
import { makeRoster, titForTat, generousTitForTat } from '../src/core/strategies.js';
import { play } from '../src/core/match.js';
import { makeRng } from '../src/core/rng.js';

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
// Two generous households against two tit-for-tats, 200 meetings, 5% mistakes.
let twinWins = 0;
for (const seed of S200) {
  const g = play(generousTitForTat(), generousTitForTat(), 200, 0.05, makeRng(seed)).sa;
  if (g > play(titForTat(), titForTat(), 200, 0.05, makeRng(seed)).sa) twinWins++;
}
claim('generousPairsEarnMore', { wins: twinWins, n: 200 }, twinWins >= 190);
// The same two, but each only ever meets others: here forgiveness does not pay.
const noSelf = beats(NICE_FIELD, 'Generous tit for tat', 'Tit for tat', { rounds: 200, noise: 0.05, seeds: S200, selfPlay: false });
claim('generousTrailsHeadOn', noSelf, noSelf.ci[1] < 0.5);
const gridForgive = townSweep({ mix: FORGIVE_MIX, rounds: 10, noise: 0.05, mixed: false, seeds: S100 });
const strangerForgive = townSweep({ mix: FORGIVE_MIX, rounds: 10, noise: 0.05, mixed: true, seeds: S100 });
claim('forgiversSpreadOnTheGrid', { grid: gridForgive.forgiversAhead, strangers: strangerForgive.forgiversAhead, n: 100 }, gridForgive.forgiversAhead >= 90 && strangerForgive.forgiversAhead <= 20);

// The town, across season lengths, on a 20 x 20 grid after 100 seasons.
const window = [];
for (let rounds = 1; rounds <= 10; rounds++) {
  const spatial = townSweep({ mix: CLAIM_MIX, rounds, mixed: false, seeds: S100 });
  const strangers = townSweep({ mix: CLAIM_MIX, rounds, mixed: true, seeds: S100 });
  window.push({ rounds, spatial: spatial.cleared, strangers: strangers.cleared });
}
const at = (r) => window[r - 1];
claim('neighboursProtectCooperators', { window }, at(2).spatial >= 40 && at(2).strangers <= 5);
claim('oneRoundTownFallsToCheats', { cleared: at(1).spatial, n: 100 }, at(1).spatial <= 5);
claim('longSeasonsStrangers', { cleared: at(10).strangers, n: 100 }, at(10).strangers >= 95);

writeFileSync(new URL('src/claims.json', root), JSON.stringify({ hash: coreHash(), claims }, null, 2) + '\n');
