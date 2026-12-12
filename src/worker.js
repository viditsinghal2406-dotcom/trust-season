import { forgivingPairs, forgivingHeadOn, forgivingTown } from './core/sweep.js';

// Lets a reader rerun a claim on seeds of their own, off the main thread.
const RUNS = { generousPairsEarnMore: forgivingPairs, generousTrailsHeadOn: forgivingHeadOn, forgiversSpreadOnTheGrid: forgivingTown };

onmessage = ({ data: { claim, from } }) => {
  const seeds = Array.from({ length: 100 }, (_, i) => from + i);
  postMessage({ claim, from, result: RUNS[claim](seeds) });
};
