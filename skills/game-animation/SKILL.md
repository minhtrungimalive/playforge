---
name: game-animation
description: Makes 3D animations, short films, trailers and ad clips from a Three.js game scene and exports MP4 video (portrait for TikTok and Reels, landscape for YouTube), covering shot lists, camera paths, cutting rhythm and frame-by-frame rendering. Use when someone wants an animation, a film from a game, a game trailer, a video export, a cinematic or a moving camera in a 3D scene. Not for editing existing video.
---

# 3D animation from a game scene

Same scene and light as the game, with two differences: the camera follows a script instead of a player, and every frame is computed from its number and written to a file. A slow machine still produces smooth video.

## Preparation

You need a Three.js scene with a `window.__game.filmFrame(i, fps)` function. If the `game-3d-web` skill is present, copy its `assets/starter/`: it already has `src/film.js` and `scripts/render_video.py`. For another scene, add the function to this contract:

- `filmFrame(i, fps)`: builds and draws frame `i`, returns `false` when the film ends. It depends only on `i`, `fps` and a random seed, never on the clock or `Math.random`.
- `filmLength` (seconds) and `SHOTS` (an array of shots, each with `dur`).

## Workflow

1. **A one-sentence script**, then 3 to 6 shots. One idea per shot: what it shows, how it feels. Ask about length and orientation if unclear; the default is portrait 720x1280, 10 to 15 seconds, 30 fps.
2. **Write `SHOTS`** in `src/film.js` and build.
3. **Storyboard first**, no film yet:
   ```bash
   python scripts/render_video.py dist/index.html x --size 540x960 --board board.png
   ```
   Open the board and go through the checklist below. Fixing things here is far faster than after the export.
4. **Export**:
   ```bash
   python scripts/render_video.py dist/index.html film.mp4 --size 720x1280 --fps 30
   ```
   Shots can run in parallel with `--from` and `--to` and be joined with ffmpeg, as long as each shot sets its own `z` and does not depend on the previous one. Music: `--audio`, only files the user has the rights to.
5. **Review the result**: extract about 12 frames from the MP4 itself. The storyboard has only a few frames per shot and misses brief faults, such as the camera passing through a car.

## What a shot contains

```js
{ dur:3, speed:14, z:-390, x:1.75, behind:4, keep:4.6,
  cam:(t,S)=>({ pos:[S.x+mix(-3.4,2.6,t/3), .85, S.z-7], look:[S.x,.75,S.z-.6], fov:44 }) }
```

`speed` in m/s, `z` the starting point, `behind` the number of street segments behind (4 when the camera looks back), `keep` the width that must stay clear of traffic, `text` on-screen text, `steer(t)` to change lanes.

## Camera language

| You want | Do |
|---|---|
| Fast, powerful | Camera at 0.4 to 0.7 m, close to the road, FOV 45 to 55 |
| Beautiful, premium | FOV 30 to 40, further back, a slow slide around the subject |
| Show the setting | Rise slowly from behind the car |
| Detail | Close on a wheel, a lamp, a puddle, 1.5 to 2.5 seconds |
| Real life | Light hand shake of 1 to 2 cm from a sum of sines |

- One camera move per shot. Ease in and out, unless you cut mid-move.
- Change shot size clearly at a cut (wide, close, medium). Two similar shots cut together look like a jump.
- Against the sun gives rim light and rays; with the sun gives paint colour. Alternate them.
- For wheel or water close-ups choose a `z` with a puddle; find one with `__game.puddleAt(x, z)`.

## Checklist

- The main subject is not cut off by accident, especially in portrait.
- The camera does not pass through trees, posts or cars, and never shows where the street ends.
- Movement direction stays consistent between shots.
- Spray and sun rays do not hide the subject.
- No text in the bottom 15% or at the right edge for TikTok and Reels.
- Model credits appear if the licence is CC BY.

## Shared standard

The number of shots, the rhythm and the angles follow the script; every film passes the checklist above.

## Handover

Send the MP4, say whether it has sound, and how to change a shot. Never add copyrighted music on your own.
