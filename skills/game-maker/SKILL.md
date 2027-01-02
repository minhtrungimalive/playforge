---
name: game-maker
description: The starting skill for any game request. Makes games of any genre from an idea to one file that plays on a phone, checked by bots, with depth when wanted (loot, inventory, levels, open map, abilities). Use when someone says "make a game", brings a game idea in any genre, or says a game is boring, shallow, too hard, too easy or feels flat.
---

# Make a game of any genre

**The approach changes with the request; the quality bar does not.** Every game gets its own rules, look and name, and passes the same four gates in `references/standard.md`.

## Workflow

1. **Brief** (`references/adapt.md`): quality level, the loop in one sentence, art direction, the one thing that makes it different, what gets built now. Ask at most one question, and only if the answer changes the whole approach. Choose the rest and say what you chose.
2. **Rules of the genre**: its entry in `references/genres.md`. If the genre is not there or is a mix, build it from `references/blocks.md`.
3. **Base**: 2D → `assets/starter/` (`references/starter.md`). 3D → the `game-3d-web` skill. An existing Unity, Godot or Phaser project → work inside it, to the same standard.
4. **Grey-box**: plain shapes, complete rules, bots playing. Pass Gate A before drawing anything.
5. **Make it good**, reading only what this game needs (table below).
6. **Check** with one command, fix the first thing it names, repeat: `node scripts/check.mjs <project>`. Then look at the pictures it leaves in `audit/`.

## Read only what this game needs

Each file is 400 to 800 words unless noted. A prototype needs none of them; a polished game needs most.

| When | Read | And use |
|---|---|---|
| Always, once | `standard.md` | the four gates |
| Any game that will be shown to someone | `art-direction.md`, `ui.md` | `theme.js`, `ui.js` |
| 2D visuals beyond flat shapes | `art-2d.md` | `art.js` |
| It plays correctly but feels dead | `feel.md` | |
| A new player would not know what to do | `first-minute.md` | `teach` list, `src/teach.js` |
| More than one level, wave or tier; "too hard", "too easy" | `levels.md` | `scripts/curve.mjs` |
| Meant for more than one sitting: RPG, loot, progression, open map; "shallow" (1 650 words) | `depth.md` | `assets/systems/` |

Companion skills, when present: `game-character` (people, creatures, vehicles), `game-graphics-12` (realistic 3D rendering), `game-from-video` (a reference video), `game-animation` (trailers).

## The one rule of the code

`step(S, input, dt)` only reads and changes data: no drawing, no sound, no `Math.random` (use the seeded `rnd(S)`). Anything worth seeing or hearing leaves as an event. That is why bots can play hundreds of rounds a second, why a bug can be replayed from its seed, and why changing the art cannot break the rules. It holds in any engine.

## What a bot cannot tell you

Whether the game is fun, and how hard it is for a person: a bot reacts in one frame. Say in the handover that difficulty needs human players, and that touch was or was not tried on a real phone.

## Handover

The HTML file, one screenshot, the controls in one line, the quality level reached, what failed or could not be checked. Suggest exactly one next step.

## Boundaries

Game mechanics are free to use. Characters, names, art and music from other games are not: give things new names and draw them new. For real money, betting or paid random boxes, ask what the game is for and remind the user to check the law where it ships.
