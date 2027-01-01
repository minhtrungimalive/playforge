# Art direction: decide the look before drawing

A game looks assembled from parts when its colours, shapes and type were each chosen on the spot. Decide them once, write them in one place, and take everything from there. In the starter that place is the game's `theme` (`src/theme.js`).

## 1. One sentence

Write the whole direction as a sentence with a place, a time or light, and a material: "A paper-cut forest at dusk where the only warm light is the firefly and the lamp of home." If the sentence would fit another game equally well, it is not a direction yet. Every later choice is tested against it.

## 2. Pick from each column

| Material | Light | Shape language | Type |
|---|---|---|---|
| Paper cut-out, flat with soft shadows | Dusk, one warm source | Round, soft, friendly | `FONTS.round` |
| Sticker, thick dark outline, glossy | Night market, many small bulbs | Chunky, squat | `FONTS.round` |
| Ink and wash, rough edges | Overcast, no shadows | Tall, thin, pointed | `FONTS.serif` |
| Neon line on black | Self-lit, strong glow | Straight lines, sharp corners (`shape:'sharp'`, `radius:4`) | `FONTS.mono` |
| Clay, rounded with a rim light | Noon, short shadows | Lumpy, uneven | `FONTS.slab` |
| Pixel blocks | Flat, two tones per colour | Square, stepped | `FONTS.mono` |

Change at least three columns from the sample you started with, or the result is a recolour.

## 3. The palette has roles

```js
theme: makeTheme({
  sentence:'…',
  sky:['#111a44','#34488a','#6c5a9a'],   // the background, top to bottom
  scene:['#44548f','#2c3a70','#5d4c80'], // large quiet areas: hills, ground, walls
  trim:['#58d68f'],                      // small accents on scenery: a grass edge, flowers
  play:['#ffd866','#ff8a70','#eef3ff'],  // what the player must read in one glance: hero, reward, danger
  ink:'#fff6dc', panel:'#121838', accent:'#ffd866', bad:'#ff8a70', good:'#9af0a8',
  outline:'#0a0e24', light:'#ffe9a0', font:FONTS.round, radius:18 })
```

- **Scenery is quiet, playable things are loud.** Keep `sky` and `scene` close together in value and low in saturation; give `play` the brightest and most saturated colours. Squint at a screenshot: only playable things should remain.
- **Warm against cool** separates faster than light against dark. A warm hero on a cool world, or the reverse.
- **Danger owns one colour** (`bad`) and nothing harmless uses it.
- Need a tint? Use `shade(colour, ±k)` and `mix(a, b, k)`. A new hex code typed into `draw()` is a bug in the direction.
- The same `accent`, `panel` and `ink` colour the menus and buttons, so the interface belongs to the game.

## 4. Let the machine check it

`checkTheme(theme)` runs in `playtest.mjs`, with no browser:

- text on panels has contrast 7 or more, text on the main button 4.5 or more;
- every `play` colour differs from every `sky` and `scene` colour by contrast 2.2 or more, and it names the weakest pair;
- the palette has 20 colours at most; the strongest playable colour is more saturated than the scenery.

A failed line means: move the colour, or admit the thing is small and belongs in `trim`. Do not raise the limits.

## 5. Check by eye

Take a screenshot in play and answer: can you name the direction from the picture alone? Is the hero found in under a second? Does anything use a colour that is not in the theme? Does the title screen look like the same game as the play screen?
