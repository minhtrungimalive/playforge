# Genre handbook

Each entry: the loop, starting numbers, common mistakes, what the bot checks. The numbers are where tuning starts, not a rule.

Contents: Platformer · Endless runner · Match-3 · Puzzle · Shooter, survivor · Tower defense · 3D adventure · RPG · Cards · Idle · Quiz · Rhythm · Racing · Sports, physics · Simulation, building · Two players

## Platformer
Run, jump, reach the goal. Base: `platformer.js`.
- 32 px tiles, run 185 px/s, jump force 640, gravity 1900, falling 1.25 times faster than rising. About 3 tiles high and 4 tiles far.
- Required: 0.1 s of coyote time after leaving a ledge, 0.12 s jump buffer, a short hop on early release.
- Mistakes: ledges above jump height, spikes right after a landing, a camera that does not look ahead.
- Bot: search paths on copies of the state; prove every item can be reached.

## Endless runner
Dodge, collect, faster over time. Base: `platformer.js` or the 3D driving sample.
- Speed has a ceiling. Spawn tested segments instead of random scatter.
- Mistake: combinations that cannot be dodged. Bot: at least one lane is always open.

## Match-3
Swap, pop, chain. Base: `match3.js`.
- 7x8 cells, 6 kinds, about 22 moves. Fewer kinds make it far easier.
- A new board has no ready match and always has a legal move. Lock input while pieces fall.
- Bot: one-move lookahead must win clearly more than random play; otherwise the game is only luck.

## Puzzle (push boxes, slide tiles, connect pipes, words)
- One new rule every 3 to 5 levels. Unlimited undo, and restart.
- Generate backwards from a solution so every level can be solved. Bot: BFS, count the shortest solution, order levels by it.

## Shooter, survivor
Move, shoot, grow stronger. Base: `survivor.js`.
- The player is faster than normal enemies and slower than fast ones. New enemies appear off screen.
- Levelling up freezes the world and offers three clearly different choices.
- Mistakes: enemies piling into one blob (push them apart), slow pairwise checks (use a grid).
- Bot: good dodging usually wins; standing still dies before the halfway point.

## Tower defense
Place towers, block a path. A drawn path, 3 towers with different jobs (fast, splash, slow), money from kills.
- Mistake: one tower beats everything. Bot: build only one type; each type must lose somewhere.

## 3D adventure
Explore, collect, avoid enemies, bring things home. Base: the `adventure` sample in `game-3d-web`.
- Run 6 m/s, jump about 1.5 m. Always show the way to the goal, and place a tall landmark that is seen from afar.
- Mistakes: the camera sinks into the ground, players get lost. Bot: finish every goal on many map seeds.

## RPG
Fight, loot, grow. Start with one area, 3 enemies, 5 items, and one quest with a beginning, middle and end.
- Small numbers (20 health, hits of 3 to 5) are easier to balance. A normal enemy dies in 3 to 4 hits.
- Save after every fight. Bot: 200 fights per level, win rate between about 60 and 90%.

## Cards, deck building
- 10 starting cards, 3 energy, draw 5. One line of text per card. Show what the enemy will do next.
- Bot: random play loses, greedy play wins some of the time. Look for cards that are always or never picked.

## Idle
Tap, buy, let it run. Prices grow 1.07 to 1.15 times per level. First purchase within 10 seconds, a new milestone every 1 to 3 minutes.
- Earnings while away have a cap and use the saved time; never go negative when the clock moves back. Bot: always buy the best return, plot progress, find where it stalls.

## Quiz, learning
- 5 to 10 questions a round, an explanation right after each answer, wrong ones come back later. Shuffle the answers.
- Check every question against a source. For children: no ads, no data collection.

## Rhythm
- Take time from `AudioContext.currentTime`, never from frames. Perfect within 45 ms, good within 90 ms. Include a latency calibration screen. Synthesise the music or have the rights to it.

## Racing, driving
Base: the driving sample in `game-3d-web`. The sense of speed comes from a low camera, a wide FOV and dense roadside objects. Add light steering help on phones.

## Sports, physics
- Fixed simulation step, split further for fast objects so they do not pass through walls. For many colliding bodies use a library (Matter.js, Rapier).
- Bot: 1,000 random shots; nothing leaves the field or becomes NaN.

## Simulation, building
- Three resources are enough for a first version. Each has a source and a use. Show why something is short.
- Bot: 30 minutes of game time; no resource stays at 0 or grows forever.

## Two players
- One shared device first. Online play needs a server that owns the rules and is a much larger project: say so before promising it.
- Bot against bot for 500 rounds with sides swapped: both sides win about equally.
