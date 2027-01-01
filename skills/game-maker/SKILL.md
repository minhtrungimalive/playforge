---
name: game-maker
description: Makes games of any genre (platformer, match-3, shooter, survivor, adventure, tower defense, RPG, card, quiz, idle, sports, racing) from an idea to a build that plays on a phone, with touch controls, sound, saved scores and bots that check the game can be won, and gives it depth when asked, with loot at measured drop rates, inventory and upgrades, levels, monster zones on an open map, target and area abilities. Use when someone says "make a game", "2D game", "mini game", brings a game idea, or says a game is boring, shallow, too hard, too easy or feels flat. This is the starting skill for every game request.
---

# Make a game of any genre

**The approach changes with the request; the quality bar does not.** Every game has its own rules, look and name, and every game passes the same four gates in `references/standard.md` before it is delivered.

## Workflow

1. **Read the request and fill in the brief** from `references/adapt.md`: quality level, the loop in one sentence, art direction, the one thing that makes it different, what gets built now. The brief decides which skills to use and which parts to skip. Ask at most one question, and only when the answer changes the whole approach (2D or 3D, the genre). Choose the rest yourself and say what you chose.
2. **Take the core rules** of the genre from `references/genres.md`: starting numbers, common mistakes, what a bot should check. For an unusual or mixed genre, see that section of `adapt.md`.
3. **Pick a base**:
   - 2D, or no need for depth: the starter here, `assets/starter/`.
   - 3D: the `game-3d-web` skill.
   - An existing Unity, Godot or Phaser project: work inside it, to the same standard.
4. **Grey-box build**: plain shapes, complete rules, bots playing it. Pass **Gate A** before drawing anything.
5. **Art direction, then visuals and interface.** Write the game's `theme` first (`references/art-direction.md`), build depth, light and material with the art kit (`references/art-2d.md`), and give it designed screens (`references/ui.md`). Then **game feel** from `references/feel.md`.
   - **The first minute**: teach by asking for one action at a time and waiting for it (`references/first-minute.md`, the `teach` list in a game and `src/teach.js`).
   - **Levels and difficulty**: decide the curve first, then measure it with `scripts/curve.mjs`, which plays every level as an expert, an average player and a beginner and names walls, spikes and levels out of order (`references/levels.md`).
   - **Depth**, when the game is meant to be played for more than one sitting (RPG, open world, loot, progression, or the user calls it shallow): read `references/depth.md` and start from `assets/systems/`, which holds measured drop tables, items, a chest screen with a forge (`bag.js`, `chest.css`, and `npm run build` for a demo page that runs the loop without a game), monster zones, levels, and target and area abilities, with the checks that keep them honest.
6. **Grade it**: `audit.py` for Gate B, your eyes for Gates C and D. Fix the three weakest points and grade again.

Companion skills, when present: `game-character` (characters), `game-graphics-12` (3D graphics), `game-from-video` (analysing a reference video), `game-animation` (trailers).

## The 2D starter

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

## Verification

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

## Handover

Send the HTML file, one screenshot, the controls in one line, the quality level reached, and the lines that failed or could not be checked on a real device. Suggest exactly one next step.

## Boundaries

Game mechanics are free to use. Characters, names, art and music from other games are not: give things new names and draw them new. For a game with real money, betting or paid random boxes, ask about its purpose and remind the user to check the law where it will be released.
