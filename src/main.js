import '@fontsource/rokkitt/600.css';
import '@fontsource/rokkitt/800.css';
import '@fontsource/literata/400.css';
import '@fontsource/literata/400-italic.css';
import '@fontsource/literata/600.css';
import './style.css';

import { makeRng } from './core/rng.js';
import { makeTown, step, shares } from './core/evolution.js';
import { play } from './core/match.js';
import { roundRobin } from './core/tournament.js';
import { INFO } from './strategyInfo.js';
import { fullPool } from './pool.js';
import { DEFAULTS, encode, decode } from './url.js';
import { drawTown, seasonName } from './ui/town.js';
import { drawShares } from './ui/shares.js';
import { cropIcon } from './ui/crops.js';
import saved from './claims.json';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};
const pct = (x) => Math.round(x * 100) + '%';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

let settings = decode(location.hash);
let town, history, timer;

const SCENES = {
  takeover: { label: 'Cheats take over', note: 'Mostly trusting households, a few cheats, long seasons. Nobody here answers back.', set: { mix: [85, 15, 0, 0, 0, 0, 0, 0] } },
  comeback: { label: 'Tit for tat comes back', note: 'Cheats are the majority, but a few households answer in kind.', set: { mix: [0, 70, 30, 0, 0, 0, 0, 0] } },
  oneshot: { label: 'One meeting each', note: 'One dealing per season: cheating wins.', set: { mix: [30, 30, 40, 0, 0, 0, 0, 0], rounds: 1 } },
  neighbours: { label: 'Good neighbours', note: 'Two dealings a season, fixed neighbours. Cooperators often hold on.', set: { mix: [30, 30, 40, 0, 0, 0, 0, 0], rounds: 2 } },
  strangers: { label: 'Only strangers', note: 'The same village, but partners are drawn at random.', set: { mix: [30, 30, 40, 0, 0, 0, 0, 0], rounds: 2, mixed: true } },
  muddle: { label: 'A muddled year', note: 'Everyone lives here and 5% of moves go wrong.', set: { mix: [10, 20, 20, 15, 20, 10, 5, 0], noise: 0.05, mutation: 0.002 } },
};

function reset() {
  stop();
  const rng = makeRng(settings.seed);
  town = makeTown({
    w: settings.size, h: settings.size, pool: fullPool(settings.custom), mix: settings.mix.some((x) => x > 0) ? settings.mix : DEFAULTS.mix,
    rounds: settings.rounds, noise: settings.noise, mutation: settings.mutation, mixed: settings.mixed,
  }, rng);
  history = [shares(town)];
  window.history.replaceState(null, '', '#' + encode(settings));
  paint();
}

function paint() {
  drawTown($('town'), town);
  drawShares($('shares'), history);
  $('season').textContent = `${seasonName(town.generation)}, season ${town.generation}.`;
}

function advance() {
  step(town);
  history.push(shares(town));
  paint();
}

function stop() {
  clearInterval(timer);
  timer = null;
  $('play').textContent = 'Play';
}
function start() {
  stop();
  timer = setInterval(advance, 1000 / Number($('speed').value));
  $('play').textContent = 'Pause';
}

// ---- controls ----
const fields = {
  rounds: (v) => v, noise: pct, mutation: (v) => (v * 100).toFixed(1) + '%', size: (v) => `${v} × ${v} plots`,
};
const outputOf = (input) => input.parentElement.querySelector('output');

function syncControls() {
  for (const [id, fmt] of Object.entries(fields)) {
    $(id).value = settings[id];
    outputOf($(id)).textContent = fmt(settings[id]);
  }
  $('mixed').checked = settings.mixed;
  $('seed').value = settings.seed;
  document.querySelectorAll('#mix input').forEach((input, k) => {
    input.value = settings.mix[k];
    outputOf(input).textContent = settings.mix[k];
  });
}

function change(patch) {
  Object.assign(settings, patch);
  syncControls();
  reset();
}

INFO.forEach((info, k) => {
  const input = el('input', { type: 'range', min: 0, max: 100 });
  input.addEventListener('input', () => change({ mix: settings.mix.map((v, i) => (i === k ? Number(input.value) : v)) }));
  $('mix').append(el('label', { className: 'slider crop' }, cropIcon(k), el('span', {}, el('b', { textContent: info.name }), ` (${info.crop}). ${info.gloss}`), el('output'), input));
});

for (const id of Object.keys(fields)) $(id).addEventListener('input', () => change({ [id]: Number($(id).value) }));
$('mixed').addEventListener('change', () => change({ mixed: $('mixed').checked }));
$('seed').addEventListener('change', () => change({ seed: Math.max(0, Math.min(999999, Math.round(Number($('seed').value) || 0))) }));
$('dice').addEventListener('click', () => change({ seed: (Math.random() * 1e6) | 0 }));
$('share').addEventListener('click', async () => {
  await navigator.clipboard.writeText(location.href);
  $('share').textContent = 'Copied';
  setTimeout(() => ($('share').textContent = 'Copy link'), 1500);
});
$('play').addEventListener('click', () => (timer ? stop() : start()));
$('step').addEventListener('click', () => { stop(); advance(); });
$('reset').addEventListener('click', reset);
$('speed').addEventListener('input', () => timer && start());

function scene(key) {
  const s = SCENES[key];
  change({ ...DEFAULTS, seed: settings.seed, custom: settings.custom, ...s.set });
  $('scenarioNote').textContent = s.note;
  if (!calm) start();
}
for (const [key, s] of Object.entries(SCENES)) {
  const b = el('button', { textContent: s.label });
  b.addEventListener('click', () => scene(key));
  $('scenarios').append(b);
}
document.querySelectorAll('[data-scene]').forEach((b) => b.addEventListener('click', () => {
  scene(b.dataset.scene);
  $('town').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' });
}));

$('town').addEventListener('click', (e) => {
  const box = $('town').getBoundingClientRect();
  const x = Math.floor(((e.clientX - box.left) / box.width) * town.w);
  const y = Math.floor(((e.clientY - box.top) / box.height) * town.h);
  const i = y * town.w + x;
  const info = INFO[town.cells[i]];
  $('tip').textContent = `Plot ${x + 1}, ${y + 1}: ${info.name}. ${info.gloss} ${town.generation ? `Last harvest: ${town.scores[i]} points.` : "No harvest yet."}`;
});

// ---- replay a match ----
let deal = 1;
for (const id of ['a', 'b']) INFO.forEach((info, k) => $(id).append(new Option(info.name, k)));
$('a').value = 2;
$('b').value = 2;

function replay() {
  const pool = fullPool(settings.custom);
  const rounds = Number($('longRounds').value), noise = Number($('matchNoise').value);
  const a = Number($('a').value), b = Number($('b').value);
  const r = play(pool[a], pool[b], rounds, noise, makeRng(settings.seed + deal * 7919));
  outputOf($('longRounds')).textContent = rounds;
  outputOf($('matchNoise')).textContent = pct(noise);
  const row = (kind, moves) => el('div', { className: 'strip' }, cropIcon(kind, 30),
    ...moves.map((m) => el('i', { className: m ? 'share' : 'cheat', title: m ? 'shared' : 'cheated', textContent: m ? '○' : '✕' })));
  $('history').replaceChildren(row(a, r.ha), row(b, r.hb));
  $('result').textContent = `○ shared, ✕ cheated. ${INFO[a].name}: ${r.sa} points. ${INFO[b].name}: ${r.sb} points.`;
}
for (const id of ['a', 'b', 'longRounds']) $(id).addEventListener('input', replay);
$('matchNoise').addEventListener('input', () => { replay(); contest(); });
$('again').addEventListener('click', () => { deal++; replay(); });

// ---- contest ----
function contest() {
  const rounds = Number($('tRounds').value), noise = Number($('matchNoise').value);
  outputOf($('tRounds')).textContent = rounds;
  let pool = fullPool(settings.custom).map((s, kind) => ({ s, kind }));
  if ($('niceOnly').checked) pool = pool.filter(({ kind }) => ![1, 5, 6].includes(kind));
  // average several dealings so one lucky mistake doesn't decide the table
  const sums = new Map();
  for (let rep = 0; rep < 20; rep++) {
    for (const row of roundRobin(pool.map((p) => p.s), rounds, noise, makeRng(settings.seed * 31 + rep))) {
      sums.set(row.name, (sums.get(row.name) || 0) + row.perRound / 20);
    }
  }
  const rows = pool.map(({ s, kind }) => ({ kind, name: s.name, score: sums.get(s.name) })).sort((x, y) => y.score - x.score);
  $('board').replaceChildren(...rows.map((r) => {
    const bar = el('span', { className: 'bar' });
    bar.style.width = (r.score / 5) * 100 + '%';
    bar.style.background = INFO[r.kind].colour;
    return el('li', {}, cropIcon(r.kind), el('span', { textContent: r.name }), el('span', { className: 'track' }, bar), el('b', { textContent: r.score.toFixed(2) }));
  }));
}
$('tRounds').addEventListener('input', contest);
$('niceOnly').addEventListener('change', contest);

// ---- build your own ----
const TRAITS = ['On the first meeting', 'After we both shared', 'After they cheated me', 'After I cheated them', 'After we both cheated'];
TRAITS.forEach((label, i) => {
  const input = el('input', { type: 'range', min: 0, max: 1, step: 0.01, value: settings.custom[i] });
  const out = el('output', { textContent: pct(settings.custom[i]) });
  input.addEventListener('input', () => {
    settings.custom = settings.custom.map((v, j) => (j === i ? Number(input.value) : v));
    out.textContent = pct(settings.custom[i]);
    reset(); replay(); contest();
  });
  $('traits').append(el('label', { className: 'slider' }, label + ', I share', out, input));
});

// ---- claims ----
const range = (c) => `${pct(c.ci[0])} to ${pct(c.ci[1])}`;
const SENTENCES = {
  oneShotCheatWins: (c) => `In a one-meeting contest, always cheat beat tit for tat in ${c.wins} of ${c.n} seeds.`,
  longGameTftBeatsCheat: (c) => `Over 200 meetings, tit for tat beat always cheat in ${c.wins} of ${c.n} seeds.`,
  generousWinsAmongNice: (c) => `Among mostly nice players at 5% mistakes, generous tit for tat finished ahead of plain tit for tat in ${c.wins} of ${c.n} seeds (95% interval ${range(c)}). More often than not, not always.`,
  generousLosesInFullRoster: (c) => `With the whole roster in the room at 5% mistakes, it finished ahead in only ${c.wins} of ${c.n} seeds (95% interval ${range(c)}).`,
  neighboursProtectCooperators: (c) => `Fixed neighbours: cheats fell below a tenth of the village in ${c.spatial.cleared} of ${c.spatial.n} seeds. Strangers only: ${c.mixed.cleared} of ${c.mixed.n}.`,
  oneRoundTownFallsToCheats: (c) => `cheats were pushed below a tenth in ${c.cleared} of ${c.n} seeds.`,
};
const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
document.querySelectorAll('[data-claim]').forEach((node) => {
  const key = node.dataset.claim;
  const claim = saved.claims[key];
  if (!claim?.pass) { node.hidden = true; return; } // never show a number the sweep no longer supports
  node.append(el('span', { textContent: SENTENCES[key](claim) }));
  if (key === 'oneRoundTownFallsToCheats') return;
  const out = el('em', { className: 'fresh' });
  const button = el('button', { className: 'small', textContent: 'Check it on 100 fresh seeds' });
  button.addEventListener('click', () => {
    button.disabled = true;
    out.textContent = 'Running…';
    worker.addEventListener('message', function done({ data }) {
      if (data.claim !== key) return;
      worker.removeEventListener('message', done);
      button.disabled = false;
      out.textContent = `Seeds ${data.from} to ${data.from + 99}: ${SENTENCES[key](data.result)}`;
    });
    worker.postMessage({ claim: key, from: 100000 + ((Math.random() * 800000) | 0) });
  });
  node.append(' ', button, out);
});

window.addEventListener('resize', paint);
syncControls();
reset();
replay();
contest();
document.fonts.ready.then(paint);
