# Read the request, choose the approach

The standard is fixed; what gets built follows each request. Fill in this brief before writing code. Where the user said nothing, choose and mark it as your choice.

```
Original request:
Level (1 trial / 2 playable / 3 polished):
The loop in one sentence:
Players, device, length of one round:
2D or 3D, portrait or landscape, controls:
Art direction in one sentence:
The one thing only this game has:
Built this time (5 items at most):
Later:
```

## Signals in the request → what to do

| The user says or sends | Use | Not needed |
|---|---|---|
| A video or picture of a reference game | `game-from-video` first | Asking about things the video already shows |
| A specific character, "a good-looking character" | `game-character` | Placeholder art |
| "realistic", "like a film", 3D | `game-3d-web` + `game-graphics-12` | All 12 effects when the style is cartoon |
| A short game, puzzle, cards, words | 2D, the starter here | 3D, physics |
| "it's boring", "too hard" about an existing game | Measure with bots, read `feel.md`, change as little as possible | Rewriting from scratch |
| "trailer", "ad clip" | `game-animation` | New gameplay |
| An existing Unity, Godot or Phaser project | Work in it, by its conventions | The starter |
| Only one part (just sound, just the menu) | That part, then grade Gate B again | Everything else |
| For children or a classroom | Large text, no data collection, gentle penalties | Public leaderboards |

If a skill is missing in this session, do that part yourself to the same standard.

## Unusual or mixed genres

1. Break it into **verbs** (jump, stack, guess, build, dodge, trade). One main verb, two supporting ones at most.
2. Take the closest entry in `genres.md` for each verb, join the rules, and keep one source of tension: time, health, resources or number of turns.
3. Grey-box it, let bots play, then draw. Mixed genres usually fail because the halves ignore each other: doing well in one half must help the other.

## Samples are a frame, not the product

Keep only the parts nobody sees: loop, touch, sound, saving, tests. Rules, art, colours, names and sounds are made new from the brief. The fireflies, the fruit market, the lighthouse island and the rainy street are examples; put them in a user's game only if they ask.

To keep two games from looking alike, change at least three of six things: palette, dominant shape, camera angle, time and weather, material (paper cut-out, clay, neon, ink, pixels), rhythm of movement. `art-direction.md` has a table to pick from.
