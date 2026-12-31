# Seamless chibi

For cute characters that look rough because they are stacked from spheres and cylinders. Each body region is one signed distance field (SDF): shoulders flow into sleeves and the neck into the body, with no visible joins.

```bash
cp -r scripts/chibi work && cd work
pip install bpy scikit-image scipy pillow --break-system-packages
SIZE=512 SAMPLES=2 OUT=out python3 sculpt.py fox     # draft, under two minutes
OUT=out python3 sculpt.py fox                        # final, 1024 texture
```

**Let the machine check first, look second:**

```bash
python3 sculpt.py check              # every character, no Blender needed
python3 sculpt.py check fox          # or just some
```

It reports places cut off by the sculpting box (`cut off`), stray crumbs and broken numbers. Bake only when there are no warnings. A hole in the back or a clipped tail is usually on the side nobody photographed.

Result: one GLB of about 1 to 1.5 MB with 12 to 16 thousand triangles and these materials: `Body` (baked), `Face` (you draw the face on it) and, if used, `TintMain` and `TintSub`.

## Writing a character

`cast.py` has two examples, `fox()` and `mushroom()`, on the shared parts `Coat`, `hood`, `feet`, `hair`, `prop`. A new character needs its own design; do not copy these two.

1. Split into `Field`s: face, clothes, legs, hair or hood, things worn, things held. Whatever moves differently gets its own field.
2. In a field, `add(shape, colour, bone, blend, stuff=material, col2=, grad=)`. Blend: 0.05 at shoulders, 0.02 by default, 0.003 for crisp trim.
3. Bone weights come from the distance to each shape, so elbows and knees bend softly.
4. Thin cloth, hollow sleeves and hoods: carve with `smax(outer, -inner)`. Visible thickness is what makes it read as cloth.
5. Folds, hair strands and weave: add a small sine (2 to 6 mm) to the distance.

## Wearing it over an existing rig

`wear-on-rig.ts` is a template for games that move characters with `THREE.Group`s instead of clips. The groups act as the bones of a `SkinnedMesh`, so every hand-written animation keeps working. You need the exact joint positions of the old rig, a sculpting pose with arms 0.6 radians out so the armpits stay open, and inverse matrices computed from that pose. If a file fails to load, keep the old body.

## A whole cast

Make characters differ in the **silhouette on the head**, because from above that is all the player sees. Enemies in several colours: set `field.tint = 'main'` or `'sub'`, sculpt in white, let the game colour it, and use one file for all. Bake one character at a time; running them in parallel easily exhausts memory.

A ring under the feet: a glow that fades both ways with a clear centre (`softRing` in `wear-on-rig.ts`). Do not put a grey disc under a character; let the sun cast a real shadow.

## Known traps

- Inverted faces: the shape shows but you see its inside, and the bake smears. Check the signed volume.
- Black spots around the neck: bake rays hit another piece. Bake each piece against its own sculpt.
- A canvas-drawn face appears upside down: glTF flips the V axis.
- Duplicate vertices and zero-area triangles stop mesh reduction: merge vertices first.
- Bleached skin: remove emission from the face material once the face has real form.

Review at two sizes: face close-up, and the exact game camera. At game size only the silhouette and two main colours remain, so those decide first.
