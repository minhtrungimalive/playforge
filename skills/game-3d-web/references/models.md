# Using real 3D models

Cars, people and everyday objects are what eyes inspect most. Hand-stacked boxes are fine for testing gameplay; the main subject in frame needs a real model.

## 1. Find

| Source | Licence | Notes |
|---|---|---|
| Khronos glTF Sample Assets (GitHub) | Differs per model, read `LICENSE.md` in its folder | High quality, downloads from `raw.githubusercontent.com` |
| Poly Haven | CC0 | Materials, HDRIs, objects |
| Kenney, Quaternius | Usually CC0, check each pack's page | Low-poly, many cars and houses |
| Polyfork (on npm: `pengcut-models-1` to `-10`) | CC BY 4.0 | Low-poly cars, mopeds, town houses |
| Sketchfab | Filter by licence | Needs a login to download |

The environment may block download sites. If so, use sources on GitHub or npm, or ask the user to download and attach the file. Do not look for a way around the block.

## 2. Check the licence before use

- CC0: free to use. CC BY: allowed with author, source, licence and "modified" stated. NC: not for anything sold. ND: may not be changed. No licence given: do not use.
- A model licence does not cover **trademarks**. Remove logos and avoid real manufacturers' car shapes if the game will be released. Car Concept states that its licence excludes the logos, so the starter has the logo textures removed.
- Record it in `CREDITS.md`, in the in-game "Credits" button, and at the end of any exported film.

## 3. Preview

```bash
node preview_models.mjs sheet.png a.glb b.glb c.glb --view back    # back | side | front
```

Run it in a folder that has `three` and `esbuild` (copy the script there). The sheet shows shape, size in metres and triangle count. Choose by eye and check scale: a car is 4 to 5 m long, a moped about 1.8 m.

## 4. Slim down

```bash
npm i -D @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions meshoptimizer
node prep_model.mjs hero.json
```

Sample config: `assets/starter/assets-src/hero.json`, for [CarConcept.glb](https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/CarConcept/glTF-Binary/CarConcept.glb). Result: 11.2 MB and 213 thousand triangles become about 0.55 MB and 36 thousand.

- `drop`: remove what is never seen (interior behind dark glass, wipers, underside).
- `roles`: merge the original materials by role (`paint`, `glass`, `tail`...). The game assigns a new material per role, so recolouring a car is one line.
- `wheel`: keep one wheel centred at the origin and reuse it for all four.
- `flat: true`: for small background objects that need heavy reduction. Models with flat normals have split vertices and cannot be reduced without it.

Rough phone budget: main subject 30 to 50 thousand triangles, traffic cars under 4 thousand, objects repeated dozens of times under 500.

## 5. Wire into the game

- Check which way the car faces: the starter's convention is front at -z, and `models.js` rotates models that face +z.
- Car paint: `MeshPhysicalMaterial`, metalness 0.55, roughness 0.34, clearcoat 1. Glass: almost black, roughness 0.03, opaque (cheap, no sorting bugs).
- A car looks good because of **what it reflects**. `sky.bakeStreet()` captures the actual street as the car's `envMap`. With only an empty sky, a car looks like plastic.
- Fast wheels need a blurred disc over the rim (`spinDisc`), because screen motion blur does not know the wheel is turning.
