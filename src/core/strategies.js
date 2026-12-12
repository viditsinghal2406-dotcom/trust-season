// A strategy is { name, move(mine, theirs, rng) }.
// mine/theirs are arrays of the moves actually played so far (after any mistakes).
// Strategies react to what really happened, not to what was intended.

// Memory-one: probability of cooperating given the last round's outcome.
export function memoryOne(name, p) {
  return {
    name,
    p,
    move(mine, theirs, rng) {
      if (mine.length === 0) return rng() < p.initial ? 1 : 0;
      const me = mine[mine.length - 1], them = theirs[theirs.length - 1];
      let prob;
      if (me && them) prob = p.bothCoop;
      else if (me && !them) prob = p.cheated;      // I cooperated, they cheated
      else if (!me && them) prob = p.iCheated;     // I cheated, they cooperated
      else prob = p.bothCheat;
      return rng() < prob ? 1 : 0;
    },
  };
}

const GENEROSITY = 1 / 3; // standard value for payoffs 5/3/1/0

export const alwaysCooperate = () => memoryOne('Always cooperate', { initial: 1, bothCoop: 1, cheated: 1, iCheated: 1, bothCheat: 1 });
export const alwaysCheat = () => memoryOne('Always cheat', { initial: 0, bothCoop: 0, cheated: 0, iCheated: 0, bothCheat: 0 });
export const titForTat = () => memoryOne('Tit for tat', { initial: 1, bothCoop: 1, cheated: 0, iCheated: 1, bothCheat: 0 });
export const generousTitForTat = () => memoryOne('Generous tit for tat', { initial: 1, bothCoop: 1, cheated: GENEROSITY, iCheated: 1, bothCheat: GENEROSITY });
export const randomPlayer = () => memoryOne('Random', { initial: 0.5, bothCoop: 0.5, cheated: 0.5, iCheated: 0.5, bothCheat: 0.5 });

export const grudger = () => ({
  name: 'Grudger',
  move(mine, theirs) {
    return theirs.includes(0) ? 0 : 1;
  },
});

// Opens C, D, C, C to probe. If they never hit back, it cheats forever; otherwise tit for tat.
export const detective = () => ({
  name: 'Detective',
  move(mine, theirs) {
    const n = mine.length;
    if (n < 4) return [1, 0, 1, 1][n];
    if (!theirs.slice(0, 4).includes(0)) return 0;
    return theirs[n - 1];
  },
});

export const custom = (p) => memoryOne('Custom', p);

export const ROSTER = [
  alwaysCooperate, alwaysCheat, titForTat, grudger, generousTitForTat, detective, randomPlayer,
];
export const makeRoster = () => ROSTER.map((f) => f());
