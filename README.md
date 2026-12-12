# Trust Season

A village of farming households that play the prisoner's dilemma with their neighbours and copy whoever gets richer. You can tune who moves in, how often they deal, and how often they make mistakes.

Live: https://viditsinghal2406-dotcom.github.io/trust-season/

![The village with its controls](docs/screenshot.png)

## Run it locally

```
npm install
npm run dev      # play with it
npm test         # the rules, checked against hand-computed matches
npm run claims   # rerun every number the page quotes
npm run build
```

`npm run build` refuses to build if `src/claims.json` is out of date or a claim no longer holds.

## The model

Two households choose to share or cheat. Both share: 3 points each. Both cheat: 1 each. One cheats a sharer: 5 for the cheat, 0 for the sharer.

A strategy is a rule for choosing. There are seven built in, plus one you build from five sliders: the chance of sharing on the first meeting, and after each of the four things that can happen in a round.

A mistake means a move comes out the opposite of what was meant. Players react to what actually happened, not to what was intended.

The village is a square grid that wraps around at the edges. Each season every household plays its eight neighbours, then copies the richest of them if that one is strictly richer than itself. Ties are broken at random. Everyone changes at once. Mutation is a small chance of picking a new strategy at random. "Strangers only" is the control case: partners are redrawn at random every season.

Everything random comes from one seeded generator, so a seed and settings (both in the page address) always give the same village.

## What the sweeps say

These were run on seeds that were never used while building.

- One meeting: always cheat beats tit for tat. 200 meetings: tit for tat beats always cheat.
- At 5% mistakes, generous tit for tat finishes ahead of tit for tat among mostly nice players (138 of 200 seeds) and behind it with the full roster in the room (ahead in only 70 of 200).
- With two dealings a season, fixed neighbours push cheats below a tenth of the village in 59 of 100 seeds. Random strangers never do (0 of 100).

The spatial result depends on the copying rule described above. A different rule can give a different village.

## Credits

Robert Axelrod's *The Evolution of Cooperation* (1984) for the tournaments and tit for tat. Nicky Case's [The Evolution of Trust](https://ncase.me/trust/), the explorable that made me want to poke at this myself. Fonts: Rokkitt and Literata.

## What I learned

I expected forgiveness to be a plain good idea once mistakes were possible. It isn't. It pays in a room of mostly nice players and costs you in a room with cheats and coin-flippers. I also expected neighbourhoods to do the heavy lifting. With ten dealings a season, the same starting mix clears out its cheats even among strangers (100 of 100 seeds). The grid earns its keep when households only deal twice.
