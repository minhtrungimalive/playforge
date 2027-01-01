# The first minute

Most people who leave a game leave in its first minute, and nearly always because they did not know what to do or nothing happened when they tried. Read this for any game at level 2 (Playable) or above.

## Teach by asking for one action and waiting

A screen of instructions before play is read by almost no one. Instead:

1. **The player is playing within five seconds** of pressing Play. No story, no settings, no sign-in.
2. **Ask for one action in a few words, and wait until they have done it.** Not a timer: the prompt stays until the action happens. Then the next one.
3. **Ask when the situation arises**, not before: "Pick up the glowing mote" appears when the first mote is on the ground, with an arrow over it.
4. **Confirm.** A word, a sound and a flash when they get it right. The first success should come within ten seconds.
5. **Three to five steps, no more**: move, the main action, the goal, the first reward. Everything else is learned by playing, or by a one-line hint the first time it matters.
6. **Once.** Someone who has done it is never asked again; a "how to play" entry in the pause menu is enough for the rest.

The first minute must also be **safe**: nothing can kill the player before step 2 is done, and the first enemy is alone.

## The module

`assets/starter/src/teach.js` does the waiting, and the Runner draws the prompt and remembers who has finished. A game only lists its steps:

```js
teach:[ {say:'Hold and drag to run', until:(S,ev,I)=>(S.walked=(S.walked||0)+Math.hypot(I.x,I.y))>40, praise:'Good!'},
        {say:'Pick up the glowing mote', when:S=>S.o.length>0, at:S=>S.o[0], until:(S,ev)=>ev.some(e=>e.type==='orb')},
        {say:'Choose a power', when:S=>!!S.pick, until:S=>!S.pick} ],
```

- `say`: what to do, as an instruction in the player's words. Name the gesture ("drag", "tap"), not the button's code name. Under 60 characters, so it fits one line on a phone.
- `until`: true when the player has **done** it. Test the result (an event, a changed value), not a key press, so it works for touch and keyboard alike.
- `when`: hold the step back until the situation exists. `at`: a point in the world for the arrow.
- `praise`: one or two words, shown for a moment.

The lesson is pure logic, so it is tested like the rules. Keep these three checks (they are in the starter's `playtest.mjs`):

- A player who does what is asked finishes every step, within about 75 seconds.
- A player who does nothing never gets past step 1. If they do, a step is waiting for time instead of for the action.
- Every prompt fits one line.

In a 3D or non-starter game the same module works: call `lesson.update(S, events, input, dt)` once per rule step and draw the returned text your own way.

## What the first minute should also contain

- The thing that makes this game different from others in its genre, seen at least once.
- One moment of being clearly powerful (a big hit, a chain, a jump that lands) before the first real threat.
- The goal stated in the world, not only in text: a flag in the distance, a bar that fills, a door.
- Sound on the very first action.

## Check with the pictures

Take a screenshot at 0, 5, 15, 30 and 60 seconds of a first play and look at them in a row. In each one: is it obvious where the player is, what they should do next, and that something has already happened?
