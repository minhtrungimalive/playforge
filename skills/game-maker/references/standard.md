# The shared standard for every game

Content differs from game to game, but every delivered game passes the same gates. Choose a **level** first, then meet every line of that level and the ones below it.

| Level | When | Must pass |
|---|---|---|
| **1. Trial** | "just try it", "would this idea work" | Gate A. Plain shapes are fine; say clearly it is a trial |
| **2. Playable** | The default | Gates A, B, C |
| **3. Polished** | "polished", "release", "publish", "for a client", "professional" | Gates A, B, C, D |

## Gate A. The rules work (graded by bots)
- [ ] The loop fits in one sentence; there is winning, losing or a score to beat.
- [ ] Playing well clearly beats playing at random. A thinking bot wins far more than a random or idle one.
- [ ] No single strategy beats everything. Try bots that use one move, one unit or one corner only.
- [ ] No hopeless rounds: every level can be finished, every item reached, a legal move always exists.
- [ ] 60 rounds with no NaN and no dead ends; the same seed gives the same result.

## Gate B. It runs (graded by `scripts/audit.py`)
- [ ] No errors on load, random tapping, rotation, blocked storage or no network.
- [ ] Four screen sizes, 360x640, 390x844, 844x390, 1280x720: buttons from 44 px, nothing overflows or overlaps. Text from 14 px.
- [ ] Start, pause, replay and mute exist. The game pauses itself when the app loses focus.
- [ ] If the game has shaders: checked against "Bugs that only appear on real devices" in `game-graphics-12`, and the user was asked for a screenshot from their own device. A headless browser cannot replace this step.
- [ ] Main actions have sound. Playable by touch and by keyboard or mouse.

## Gate C. It feels right (graded by eye, on screenshots and in play)
Open the pictures `audit.py` took and answer each question honestly:
- [ ] Within one second, is it clear who you are, where to go and what is dangerous?
- [ ] Does every main action have a visual change, a sound and a visible consequence?
- [ ] Do the first 30 seconds bring something interesting, with losing almost impossible?
- [ ] Do text, score and buttons stay off the play area and stay readable on every background?
- [ ] After losing, do you want to press replay? Can you see how close you were, or a record just beaten?

## Gate D. Polish
- [ ] **Character of its own**: one art direction that fits in a sentence and belongs to this game. With the name covered it cannot be mistaken for the sample.
- [ ] A palette chosen up front and used consistently for characters, scene, buttons and text. In the 2D starter: one `theme`, and `checkTheme` passes (`art-direction.md`).
- [ ] The main subject has detail and moves even at rest. Characters: up close there is a face, hair, hands and folds in the cloth; limbs are not stiff; they stand out from the background even in shade.
- [ ] Light **and** depth: at least three background layers or a light pass, contact shadows under things, one consistent outline or highlight (`art-2d.md`).
- [ ] Difficulty comes in waves; at least three new things appear over a round or between levels.
- [ ] Sounds made for this game, with ambience or music, not harsh when repeated.
- [ ] The opening, winning and losing screens are designed, not plain text boxes: a logo, one main button, stars or progress, in the game's own colours (`ui.md`).
- [ ] Holds 60 FPS on a mid-range device or lowers its own quality. If not measured on a real device, say so.
- [ ] Models, fonts and music have valid sources, written down.

## How to grade
1. Run the bots, then `audit.py`. Fix every FAIL before going on.
2. Open every picture and grade Gates C and D like a picky person seeing the game for the first time. Write down the **three weakest points**, fix them, shoot again. Level 3 needs at least two such rounds.
3. On delivery, state the level reached and the lines that failed or could not be checked. Do not call it polished while a line is open.

If a line does not fit the genre (a word game needs no shadows, a music game cannot be muted), drop it and give the reason in one line.
