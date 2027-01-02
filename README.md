# Playforge

Six skills that teach Claude to make games: from an idea to something playable on a phone, with bots that check the game can be won.

![Sample games: city driving, island adventure, platformer, match-3, survivor](docs/games.jpg)

![Creatures sculpted and animated with the skills: scorpion, wolf, stone guardian, boss](docs/creatures.jpg)

## One command

`node skills/game-maker/scripts/check.mjs <project>` runs every check a game project has (bots, build, the shared standard, the difficulty curve) and prints one scorecard with what to fix first.

## The skills

| Skill | What it does |
|---|---|
| [game-maker](skills/game-maker/SKILL.md) | The starting point for any genre. Three playable 2D samples, an art kit (background layers, light, tiles, outlined sprites), one theme per game with a contrast check, designed screens, a shared quality standard, and a script that grades any HTML game. Depth systems for longer games: measured drop tables, inventory and upgrades, levels, monster zones, target and area abilities |
| [game-3d-web](skills/game-3d-web/SKILL.md) | 3D games in the browser with Three.js. Two playable samples: island adventure and city driving |
| [game-character](skills/game-character/SKILL.md) | Works out the cast from the game, then builds people in three tiers: realistic, seamless chibi, cartoon. Measures any model on proportions, surface, shading and physics. Exports GLB, sprite sheets and pixel art |
| [game-graphics-12](skills/game-graphics-12/SKILL.md) | Twelve techniques, in order, that take flat graphics to near-realistic |
| [game-animation](skills/game-animation/SKILL.md) | Trailers and short films rendered from a game scene to MP4 |
| [game-from-video](skills/game-from-video/SKILL.md) | Turns a gameplay video into a brief you can build from |

![Characters: a realistic warrior, two chibi characters, a cartoon knight](docs/characters.jpg)

A robed mage built with the realistic tier, casting an area spell in the sample viewer:

![The caravan mage: portrait, meteor circle, frost nova, lightning](docs/mage.jpg)

## Organised like a studio

Each skill, and each guide inside it, stands in for one department. The aim is work that could ship, not work that merely runs.

| Department | Where it lives | State |
|---|---|---|
| Engineering and QA | `game-maker` core, bots, `audit.py`; `game-3d-web` | In place |
| Characters | `game-character` | In place |
| 3D graphics | `game-graphics-12` | In place |
| Art direction | `game-maker/references/art-direction.md`, `theme.js` | In place for 2D |
| 2D art | `game-maker/references/art-2d.md`, `art.js` | In place |
| Interface | `game-maker/references/ui.md`, `ui.js` | In place for 2D |
| Level design and difficulty | `game-maker/references/levels.md`, `scripts/curve.mjs` | In place |
| First-minute teaching | `game-maker/references/first-minute.md`, `teach.js` | In place for 2D |
| Systems and economy | `game-maker/references/depth.md`, `assets/systems/` | In place |
| Creatures | `game-character/references/creatures.md`, `scripts/creature/` | In place |
| World building | `game-3d-web/references/open-world.md` | Guide only |

![The 2D samples before and after the art and interface work](docs/2d-before-after.jpg)

## Install

For Claude Code, copy the skills into your skills folder:

```bash
git clone https://github.com/minhtrungimalive/playforge
mkdir -p ~/.claude/skills
cp -r playforge/skills/* ~/.claude/skills/
```

For one project only, copy them to `.claude/skills/` inside that project instead.

Install all six together: `game-maker` hands over to the others when a game needs 3D, characters or better graphics.

## Use

Ask in plain words:

- "Make a match-3 game about a night market."
- "Make a knight for my platformer, with walk, run and attack."
- "My wet road looks like plastic. Fix it."
- "Here is a gameplay video. Make a game like this."

## Try the samples without Claude

```bash
cd skills/game-maker/assets/starter    # or skills/game-3d-web/assets/starter
npm install
node build.mjs                         # writes dist/index.html; open it in a browser
node playtest.mjs                      # bots play the games and report
```

For the island adventure, run `node build.mjs adventure` in the 3D starter.

## What you need

- Node.js 20 or later for the samples and the cartoon characters
- Python 3 with Playwright (`pip install playwright && playwright install chromium`) for screenshots, grading and sprite sheets
- Blender's Python module (`pip install bpy`) for realistic and chibi characters only
- ffmpeg for video

## Licence

Code and documents: [MIT](LICENSE). The car models are CC BY 4.0 and need a credit in your game. Details in [THIRD_PARTY.md](THIRD_PARTY.md).
