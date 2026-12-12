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

Run on seeds that were never used while building.

- One meeting per match: always cheat finishes the round-robin ahead of tit for tat. 200 meetings: the order flips, although cheat still edges tit for tat in their own match.
- At 5% mistakes, two generous households earn more than two tit-for-tats (200 of 200 seeds). Head to head in a contest without self-play, the generous one is ahead in only 4 of 200.
- On the grid, with 5% mistakes and ten meetings a season, a half-and-half village ends with more forgivers than copycats in most seeds. Among strangers it rarely does.
- With two or three meetings a season, fixed neighbours push cheats out far more often than random strangers do. From about six meetings, strangers manage too. With one, nobody does.

The page shows the exact counts. The town results depend on the copying rule described above, a 20 by 20 grid and 100 seasons.

## Credits

Robert Axelrod's *The Evolution of Cooperation* (1984) for the tournaments and tit for tat. Nicky Case's [The Evolution of Trust](https://ncase.me/trust/), an explorable on the same question and worth your time. Fonts: Rokkitt and Literata.

## What I learned

My first write-up said generous tit for tat beats tit for tat among nice players. It did in my tournament, but only because each strategy also played a copy of itself. Take that one match away and the result reverses. The honest version is about who you keep meeting, which is also why the grid matters.
