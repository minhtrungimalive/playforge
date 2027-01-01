# Interface: screens, bar, buttons

The interface is the first and the last thing a player sees. The starter builds it from a few parts in `src/ui.js`, styled in `index.html`; all of its colours come from the game's theme, so it never looks borrowed.

## The screens every game has

| Screen | What is on it | In the starter |
|---|---|---|
| Title | The name as a logo, one line of how to play, the best score, one large Play button. **The game plays itself behind it**, which explains the game faster than text | `title(g)`; needs the game's `bot` |
| Play | A bar of chips at the top left, pause and sound at the top right, touch controls at the bottom | `hud(S)` returns rows of chips |
| Pause | Resume first, then start over | `pause()` |
| Result | Up to three stars, the score counting up, a new-record ribbon, and after a loss how far the player got | `stars(S)` and `progress(S)` on the game |
| Game list | One card per game with a picture of it in play | Hidden when there is one game |

## Rules

- **One main button per screen**, in the accent colour, always first. Everything else is quieter.
- **Buttons look pressable and react.** A solid face on a darker edge; it sinks when pressed; it makes a short sound. Draw attention with a ring round the button, not by moving the button.
- **Touch targets** are 48 px or more, with gaps; nothing sits under the notch or the home bar (`env(safe-area-inset-*)`).
- **Chips, not loose text.** Text drawn straight on the play area fails on some background sooner or later. A chip has its own backing. A chip gives a small bump when its value changes; pass `quiet:true` for values that change all the time, such as a clock.
- **Icons with numbers.** A heart and a number read faster than a word, and need no translation.
- **Text** is 14 px or more, 17 px for anything read during play.
- **Screens arrive, they do not appear.** Parts rise in one after another; a short cover hides the change of scene. All motion stops when the device asks for reduced motion.
- **After a loss, show how close it was** and put "Play again" under the thumb. After a win, the next level is the main button.
- **Pause and animations stop** when the app loses focus.

## The bar during play

```js
hud:S=>[ [{hearts:S.hp,max:3}, {icon:'spark',text:`${S.got}/${S.total}`}],      // row 1
         [{icon:'clock',text:`${secondsLeft}s`,quiet:true}] ],                   // row 2
```

Icons available: `heart star spark clock moves trophy`. Keep it to four chips; a fifth usually belongs on the pause screen.

Things that belong to the play area itself (a board's goals, a power-choice card) are drawn on the canvas with the theme's `panel`, `ink`, `accent` and `font`, so they match.

## Check by eye

Open the pictures from `audit.py` and from the title and result screens at 360x640 and 844x390:

- Is there exactly one obvious thing to press?
- Is every text readable on its background?
- Does the title screen look like the game that follows?
- Do buttons and chips stay off the action? Do the touch controls hide anything the player must see?
