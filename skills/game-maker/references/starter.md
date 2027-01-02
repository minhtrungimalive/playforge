# The 2D starter and its checks

Read this when the game is 2D and you are about to write code.

## What is in `assets/starter/`

Copy `assets/starter/` to a new folder, run `npm install`, then `npm run build`, which writes `dist/index.html`.

Three sample games share one core and show how a game is written. Read the closest one, write a new game file beside it, then delete all three. Do not recolour a sample and hand it over:

| File | Genre | What it teaches |
|---|---|---|
| `games/platformer.js` | Platformer | Jump physics, levels drawn as text, camera, patrolling enemies |
| `games/match3.js` | Match-3, turn based | State machine, chain reactions, always a legal move, swiping |
| `games/survivor.js` | Action, many enemies | Waves, auto-fire, level-up choices, virtual stick |

`core.js` handles the loop, touch and keys, synthesised sound, particles, shake and saved scores. A game is one object that follows the contract written at the top of `core.js`.

The look comes from three more files, shared by every game:

| File | What it gives | Guide |
|---|---|---|
| `theme.js` | One palette, typeface and shape per game, with a contrast check | `references/art-direction.md` |
| `art.js` | Background layers, mist, tiles with rounded edges and grass, outlined sprites, shadows, a light pass | `references/art-2d.md` |
| `ui.js` + `index.html` | Title screen with the game playing behind it, chips, buttons, pause, result with stars | `references/ui.md` |

**The key part of the contract: `step(S, input, dt)` only reads and changes data.** No drawing, no sound, no `Math.random` (use `rnd(S)`). Anything worth seeing or hearing is returned as an event, and `fx` does the rest. That is why bots can play hundreds of rounds in seconds in Node, why any bug can be replayed from its seed, and why changing the art cannot break the rules.

## The checks, one by one

`node ../../scripts/check.mjs .` runs all of these and prints one scorecard. Singly:

```bash
node playtest.mjs            # bots play, no browser needed
python scripts/shoot2d.py dist/index.html shots --plan "survivor:900,match3:400"
python scripts/audit.py dist/index.html --out audit    # the shared standard; works on any HTML game, 3D included
node scripts/curve.mjs src/games/mygame.js --svg curve.svg   # the difficulty curve, for three kinds of player
```

`playtest.mjs` is written for the three samples. Rewrite the checks for the new game and keep these ideas (the full list is in `standard.md`):
- A bot can win, but not every time (unless the game only asks you to reach a goal). Standing still or mashing buttons loses or does far worse.
- Every level can be finished and every item can be reached. For fixed levels, let a path finder prove it (`solve` in `playtest.mjs`): eyes often miss a ledge that is just too high.
- No NaN, and the same seed gives the same result.
- The art direction passes `checkTheme`: text is readable and playable things stand out from the scenery.
- For a game with loot or levels: every drop rate is measured against its table, and a bot's long hunt ends at the level, death count and loot you intended (`assets/systems/playtest.mjs`).
- Open the screenshots: text is readable, the character stands out from the background, buttons do not cover the play area.
- Try real touch: swipe, hold, pause, lose and replay.

A bot cannot tell fun from boring, and its reflexes are better than a person's. Tell the user that difficulty needs human players.

