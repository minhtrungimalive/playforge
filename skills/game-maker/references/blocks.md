# Any game from seven blocks

Read this when the genre is not in `genres.md`, is a mix, or the user describes a game without naming a genre. Every game is an answer to the same seven questions. Answer them, and each answer points at code that already exists here.

| Block | The question | Common answers | Already built |
|---|---|---|---|
| **Verb** | What does the player do every second? One main verb, two supporting at most | move, aim, place, match, choose, time a press, draw a path | input in `core.js`: stick, tap, swipe, jump |
| **Space** | Where, and seen from where? | side view, top down, a grid, a lane, a hand of cards, a 3D world | platformer (side, tiles), survivor (top down, free), match-3 (grid); `game-3d-web` for 3D |
| **Time** | Who sets the pace? | real time, turns, a timer, waves, the player's own tempo | the loop in `core.js` steps at 60 Hz; turn games advance on input (match-3) |
| **Opposition** | What pushes back? | enemies, a clock, scarcity, a puzzle's own logic, another player | enemy roles and wind-ups in `depth.md`; waves in survivor |
| **Tension** | What single thing runs out? | health, time, moves, money, space on the board | keep exactly one; two meters split attention |
| **Progress** | What is different after ten minutes? | harder levels, stronger character, more tools, a story, a high score | `levels.md`, `depth.md`, `assets/systems/` |
| **End** | How does a round end, and how long is it? | reach the goal, survive, run out, choose to stop; 1 to 3 minutes on a phone | win and lose states in every sample |

## The procedure

1. Write the seven answers in one line each. If one is empty, that is the design gap: fill it before writing code.
2. For each answer take the nearest existing piece from the last column. Start from the sample whose **Space** and **Time** match: those two are the expensive ones to change. Verbs and opposition are cheap to replace.
3. Write the bot first: it is the seven answers as code. If you cannot say what a bot would do each second, the verb is not defined yet.
4. Grey-box, let the bot play, then draw.

A mix fails when its halves ignore each other. Test: doing well in one half must visibly help in the other (the deck you build decides which towers you can place).

## Three games the handbook does not list

**Fishing.** Verb: time a press, then hold against a pull. Space: side view, one screen. Time: real time, the fish sets the pace. Opposition: the fish's pattern. Tension: line strength. Progress: rarer fish in deeper water, which is a drop table by zone (`loot.js`). End: the catch, or the line snaps. Start from match-3 for the screen flow and write new rules; the bot holds when the pull is weak and releases when it is strong.

**Stealth.** Verb: move unseen. Space: top down with walls. Time: real time with enemy patrol cycles. Opposition: vision cones, drawn on the ground so the rule is visible. Tension: being seen (one meter that fills). Progress: more guards, crossing cones. End: the exit. Start from survivor (top down, stick), replace auto-fire with nothing, give enemies the patrol and the cone. The bot waits for a cone to turn away: a path finder over time.

**A deck builder that defends a lane.** Verb: choose a card. Space: a hand and a lane. Time: turns. Opposition: waves walking the lane. Tension: the base's health. Progress: the deck between fights. End: the last wave. Start from match-3 (turn based, state machine); cards are items in `loot.js` terms, waves come from survivor. The bot plays the card with the best damage for its cost; check that a random-card bot does clearly worse, or the choices do not matter.

## When nothing here fits

Text adventures, rhythm games locked to audio, and anything multiplayer over a network need parts this skill set does not ship (a parser, audio timing, a server). Say so, build the single-device version if one makes sense, and name what is missing.
