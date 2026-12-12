import { makeRoster, memoryOne } from './core/strategies.js';

export const customStrategy = ([initial, bothCoop, cheated, iCheated, bothCheat]) =>
  memoryOne('Your household', { initial, bothCoop, cheated, iCheated, bothCheat });

export const fullPool = (custom) => [...makeRoster(), customStrategy(custom)];
