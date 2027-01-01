# Levels and difficulty

Read this when the game has more than one level, wave, zone or tier, or when the user says it is too hard, too easy, unfair, or "gets boring".

## Decide the curve before building the levels

Write one line per level before making any of them:

| Level | The one new thing | Where the player first meets it | Target for the average player |
|---|---|---|---|
| 1 | moving and the goal | alone, nothing can hurt them | wins 95% |
| 2 | the first enemy | one enemy, plenty of room | 90% |
| 3 | a gap that needs the run-up | over solid ground first, then over a drop | 80% |
| ... | | | falling gently to 40 to 60% on the last |

Rules that hold across genres:

- **One new idea per level**, met first where failing costs nothing, then where it costs a little, then combined with an earlier idea. A level that introduces two things teaches neither.
- **Rest after a peak.** After the hardest level so far, the next one is easier and shows off something pleasant. A curve that only rises exhausts people.
- **Harder means more to think about or less room for error, not more waiting.** Doubling an enemy's health doubles the time, not the difficulty.
- **The first level cannot be lost by a beginner** who does roughly the right thing. Its job is to be finished.
- **Difficulty the player chooses** (optional objectives, a harder route, a star for no damage) serves both the tired and the skilled with one level.
- For endless and wave games the "levels" are minutes: decide what changes at each minute mark, and how long a good run lasts (90 seconds to 3 minutes for a phone game).

## Measure the curve

`scripts/curve.mjs` plays every level many times with three model players made from the game's own bot: an expert, an average player who looks at the screen every quarter second and sometimes freezes, and a beginner who reacts in half a second and freezes often.

```bash
node scripts/curve.mjs src/games/mygame.js --svg curve.svg          # a starter game: default export with create, step, bot, levels
node scripts/curve.mjs src/rules.js --levels 0..8 --as tier         # named exports, create(seed,{tier:n})
```

It prints a table and names what is wrong:

| Word | Meaning | Usual fix |
|---|---|---|
| WALL | the expert wins under half, or the average player under 15% | lower the numbers, or add room to recover |
| SPIKE | the average player's win rate falls more than 30 points in one level | split the jump across two levels, or teach the new idea first |
| ORDER | a level is clearly easier than the one before it | swap them, unless it is a rest on purpose |
| WALK | the beginner still wins 95% past halfway | ask something of the player: less room, a timer, a second thing to watch |
| FLAT | first and last level are equally hard | the game has no curve yet |
| START | the beginner loses the first level too often | make level 1 safer |

The command exits with an error on WALL or SPIKE, so it can guard a build. Fix, run again, and put the before-and-after table in the handover.

What it cannot see: whether a level is interesting, whether a death felt fair, whether the player understood why they lost. Those need people. Say in the handover that the curve was measured with model players and that the last fifth of the tuning needs real ones.

## Fixed levels

For hand-made levels (platformer, puzzle) also prove each one can be finished and every item reached, with the path finder in the starter's `playtest.mjs`. Eyes miss a ledge that is one pixel too high; a search does not.

## Unfair is different from hard

Players forgive hard and leave over unfair. Unfair is: damage with no warning; an enemy or pit that appears from off screen faster than anyone can react; losing progress to a control the game never explained; a required item that can be missed for good; random results that decide the round by themselves. Check each level against that list.
