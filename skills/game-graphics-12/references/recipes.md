# Recipes for the 12 techniques

Contents: [Changed APIs](#api) · [1-3 Surfaces](#s) · [4 AO](#ao) · [5-6 Sky and shadows](#sky) · [7 Reflection](#mir) · [8 Leaves](#sss) · [9 Particles](#fx) · [10 Sun rays](#ray) · [11 Blur](#blur) · [12 Colour](#grade) · [Real-device bugs](#gpu) · [Other engines](#other)

The Three.js recipes were run on version 0.188 with `WebGLRenderer`.

<a id="api"></a>
## Three.js APIs that changed (check `node_modules/three`, do not trust memory)

- `PCFSoftShadowMap` was removed in r186. Use `PCFShadowMap` with `light.shadow.radius`.
- In 0.188, `examples/jsm/postprocessing/` no longer has SSAO, SAO or GTAO. Ready-made AO exists only in `examples/jsm/tsl/display/` for `WebGPURenderer`. With `WebGLRenderer` you write the AO pass yourself.
- `HDRLoader.js` loads `.hdr` files.
- `renderer.shadowMap.autoUpdate=false`, then `needsUpdate=true` once per frame: avoids drawing shadows twice when there is a reflection.
- Tone mapping is not applied when rendering to a render target. Do it in the last pass, together with the sRGB conversion.

`WebGPURenderer` has many nodes ready (GTAO, god rays, motion blur) but uses TSL and ignores `onBeforeCompile`. Choose one path at the start and do not mix them.

<a id="s"></a>
## 1-3. Surfaces

- Make one tiling noise texture: R large patches, G medium, B fine grain, A cracks. Cracks = `max(0, 1 - |fbm - 0.5| * 34)`. Working code: `noise.js` and `road.js` in the `game-3d-web` starter.
- Sample in **world coordinates** and blend two scales that do not divide each other (7 m and 23 m) to hide the tiling.
- Normals come from height by finite differences. Flat ground: `wN = normalize(vec3(nm.x, 1, nm.y))`, then multiply by `viewMatrix`; no tangents needed.
- Gravel: a 512 Worley texture covering 0.9 m, each stone about 9 mm with its own brightness and height. This is what makes a road read as asphalt up close. Fade the stone normal with distance to avoid speckle.
- Signs of use: tyre tracks polished in each lane, darker patches with tar edges, oil in the middle of the lane, paint worn on stone tops.
- Asphalt albedo 0.03 to 0.115 (linear), roughness about 0.9 when dry. Too bright is the most common reason a road looks fake.

<a id="wet"></a>
### Wet road: three layers, not one gloss

The typical mistake: one even glossy sheet with smooth curved edges that mirrors clearly from every angle. It looks like plastic. Separate it:

| Layer | Colour | Roughness | Reflection |
|---|---|---|---|
| Dry | original | 0.9 | none |
| Damp film (most of the road) | times 0.42 | 0.42 to 0.58 | **blurred vertically**: 8 samples over 30% of the mirror height, mip 2.6 |
| Puddle | times another 0.6, slightly murky | 0.045 | clear, very light ripples |

- Puddle edges: compare water level with the height of each stone, so water fills the gaps first and the tops last. The ragged edge is the deciding detail.
- Puddle positions: low spots (61 m noise), wheel ruts, the gutter.
- Correct water Fresnel: `0.02 + 0.98 * (1 - cos)^5`, using the flat water surface. Adding a base reflection to make it "shinier" is exactly what creates the plastic look.
- Cars passing: two tracks press the film thin, foam in puddles, a very light V wave (0.02).
- Guard `exp()`: use `max(x, 0.)`, because the road ahead of the car gives a large positive exponent that overflows to infinity and then NaN.

- Walls: dirt from `noise` stretched vertically for water stains, darker towards the base, 28% less saturation.

<a id="ao"></a>
## 4. Ambient occlusion

- Half resolution, 14 hemisphere samples, radius 1.1 m, 4x4 blur.
- Normals rebuilt from depth: on each axis pick the side with the smaller depth step, which avoids black outlines.
- **Read depth with `texelFetch` and integer coordinates**, `ivec2(gl_FragCoord.xy)*2`, clamped to the frame. Do not use `floor(uv*size)`: at half resolution, pixel centres fall exactly on the border between two source pixels. Real GPUs round each column differently, two reads hit the same pixel, the normal becomes zero and then NaN, and **dark vertical stripes** run down the screen. Headless Chromium rounds differently and hides the bug.
- Guard before normalising: if the normal is almost zero, return 1 (no occlusion). Skip samples outside the frame.
- Fade with distance so it does not fight the fog.

<a id="sky"></a>
## 5-6. HDR sky and soft shadows

- With an `.hdr` file, load it with `HDRLoader`. Without one, draw the sky in a shader with values above 1, then `PMREMGenerator.fromScene` for `scene.environment`. Leave the sun disc out of the bake or shiny objects get white speckles.
- The sun in the sky and the `DirectionalLight` must point the same way. Put the sun low, ahead and slightly to the side: long shadows, sun rays and glowing leaves all at once.
- Shiny objects (cars) must mirror their surroundings, not only the sky: `PMREMGenerator.fromScene(scene, 0, 0.2, 600, { position })` at the car, with the car and sun disc hidden.
- With the sky on, lower `HemisphereLight` to almost 0 (from 2.2 to 0.22); otherwise the scene goes pale and shadows vanish.
- Fog colour must match the horizon.
- Shadows: 2048 map, `radius` 3.5, `bias` -0.0004, `normalBias` 0.05. The shadow frame follows the player but snaps to texels so it does not shimmer.

<a id="mir"></a>
## 7. Planar reflection

- Mirror the camera through y = 0: flip position, view direction and up vector. Render to a half-resolution target with the road and particles hidden.
- In the road shader: project world position with the mirror camera matrix, shift UV by the normal, multiply by Fresnel, and **replace** (do not add to) `indirectSpecular` using the puddle mask.
- Costs about one more scene render. The sample goes from 193 to 315 draw calls. Turn on mipmaps for the mirror image to do the vertical blur.

<a id="sss"></a>
## 8. Subsurface scattering for leaves

The cheap version, not real scattering: `pow(saturate(dot(-viewDir, sunDir)), 3)` times a yellowish leaf colour, added to diffuse and reduced in shade. Leaves are alpha-tested cards; take normals from the sphere of the crown or the tree looks like shredded paper. Skin, wax and milk need other methods (`MeshPhysicalMaterial.transmission` or screen-space SSS).

<a id="fx"></a>
## 9. Particles

A fixed pool of 1600 that overwrites the oldest. Two kinds: small fast **drops**, and large, very faint (about 4%) **mist** that slows down in the air. A damp road only gives mist; puddles throw a sheet. Limit drop size near the camera or it looks like snow. The CPU function "is this a puddle" uses the same noise data and threshold as the shader. Gravity 9.8, life about 0.7 s, thrown sideways and with part of the car's velocity.

<a id="ray"></a>
## 10. Volumetric light

Screen-space version: from each pixel take 36 steps towards the sun, add only where depth is sky, decay 0.95 per step, cap the brightness of each sample. Add at 0.2. Fade to 0 when the sun is behind the camera. Rays only appear when the sun is near the frame; for rays from outside, ray-march through the shadow map. Too much makes the whole image milky.

<a id="blur"></a>
## 11. Motion blur

- Rebuild world position from depth, project it with the previous frame's matrix, and take the difference as velocity. 9 samples, at most 4.5% of the screen.
- Multiply by `(1/60)/dt` so the blur does not depend on FPS.
- Exclude a box around the player's car, or it blurs with the road.
- Reset the previous matrix on replay, scene change and resize.
- Test shots must draw two frames with movement between them, or velocity is 0.

<a id="grade"></a>
## 12. Colour grade

Order: glow (only parts brighter than 1.4, added at 16%) → exposure 1.2 → ACES mixed with 20% of the ungraded image so shadows keep detail → saturation 1.12 → slightly blue shadows, orange highlights → vignette → sRGB → film grain 0.02. Colour added to shadows is only about 0.006 (linear); 0.02 already turns shadows navy. Grain also prevents banding in the sky.

<a id="gpu"></a>
## Bugs that only appear on real devices

A correct picture in a headless browser does not mean a correct picture for the user: Apple, Adreno and Mali GPUs round and treat NaN differently. Review the code before delivery:

- `normalize`, division, `pow`, `log`, `sqrt` with values that can be 0 or negative: add `max(x, 1e-4)`.
- Reading depth or per-pixel data: use `texelFetch`, do not compare rounded UVs.
- `highp` for world coordinates, time and depth. Declare the depth `sampler2D` as `highp`.
- Time passed to `sin` or noise: take the remainder so it does not keep growing.
- Try even and odd sizes, and pixel ratios 1, 1.75, 2 and 3.
- If the user sends a picture with stripes, squares or flicker: turn effects off one by one in the "Effects" panel to find it. Dark stripes or grids are usually AO, bands on the ground usually shadows, flashing white dots usually NaN spread by the glow.

<a id="other"></a>
## Other engines

Menu names change between versions: check the documentation for the project's version before giving step-by-step instructions.

| Technique | Unity | Unreal | Godot 4 |
|---|---|---|---|
| Noise | Shader Graph noise | Material Noise | FastNoiseLite, NoiseTexture2D |
| Normal, roughness | Lit shader | Material inputs | StandardMaterial3D |
| AO | SSAO (URP), GTAO (HDRP) | Lumen, SSAO | SSAO in Environment |
| Sky | HDRI Sky (HDRP), skybox | HDRI Backdrop, Sky Atmosphere | PanoramaSky |
| Soft shadows | Soft Shadows | Virtual Shadow Maps | Directional shadow, blur |
| Reflection | Planar Reflection Probe (HDRP) | Planar Reflection, Lumen | SSR, ReflectionProbe |
| Light through leaves | Translucent (HDRP) | Two Sided Foliage | Backlight |
| Particles | VFX Graph, Particle System | Niagara | GPUParticles3D |
| Sun rays | Volumetric Fog (HDRP) | Volumetric Fog, Light Shafts | Volumetric Fog |
| Blur, colour | Volume Post-processing | Post Process Volume | Colour: Environment Adjustments; blur: write a CompositorEffect |
