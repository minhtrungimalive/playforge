# Game feel, visuals, difficulty

## Feedback: three things for every action
Something changes on screen, something is heard, and a consequence is visible, all within 0.1 seconds. Scale it by importance:

| Event | Particles | Shake | Freeze | Sound |
|---|---|---|---|---|
| Pick up an item | 10 | none | none | high, short, rising with the streak |
| Defeat an enemy | 10 to 15 | light, 5 px | 0.04 s | low with a short burst of noise |
| Get hurt | 16 | strong, 10 px | 0.09 s | falling pitch |
| Win | 40 or more | none | none | rising chord |

If everything shakes, nothing stands out. Respect the device's reduced-motion setting (`Juice` already does).

## Fairness
- Harmful hitboxes are smaller than the art; pickup boxes are larger.
- About 1 second of invincibility after a hit, and push the player away.
- Warn of a dangerous attack at least 0.4 seconds ahead.
- Respawn at the nearest safe spot; replay in one tap.

## Difficulty
- Losing in the first 30 seconds should be almost impossible. Teach one thing at a time, through situations and not text.
- Raise it in waves: pressure, then a breather. A steady climb is tiring.
- Change one number at a time and rerun 60 bot rounds to see the effect.

## 2D art in code
- Choose 5 to 7 colours before drawing. The background is darker and less saturated; playable things are bright and strong.
- Three background layers moving at different speeds are enough for depth.
- Things at rest still breathe: a few pixels of sine movement.
- Squash and stretch on take-off and landing, keeping the area constant.
- Tell things apart by shape first, colour second.

## Phone controls
- One thumb if possible. Buttons from 72 px, 14 px from the edge, clear of the notch.
- A virtual stick appears where the finger lands.
- Remember an early press for about 0.12 seconds.
- Pause when the app loses focus. Provide a mute button. Sound starts only after the first touch.
