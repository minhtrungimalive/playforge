# Depth: systems that make a game last longer than its first ten minutes

A game that passes the four gates can still be finished, in the player's mind, after one session. Depth is what gives the next session a reason. Read this when the brief says RPG, MMO-like, open world, loot, grind, progression, "like [a long-lived game]", or when the user says the game is "shallow", "nothing to do", "no reason to keep playing".

Everything here is worked out in `assets/systems/`: `loot.js` (drop tables, items, chest, forge), `world.js` (zones, monsters, levels, target and area spells, a hunting bot) and `playtest.mjs` (the checks). Copy them, rename the things and rewrite the numbers for the game at hand. They are pure rules, so they drop into the 2D starter or a 3D game unchanged.

## The loop that creates depth

One sentence, written in the brief before any system is built:

> The player **does X** to **get Y**, which lets them **do a harder X**.

In the example: hunt monsters, get equipment and levels, hunt in a harder zone. Each system below exists to serve one word of that sentence. A system that serves none of them (a crafting tree nobody needs, a currency with nothing to buy) is cut.

Two numbers must move together, and a test holds them together:

| Number | In the example | Rule of thumb |
|---|---|---|
| Player power | level x equipment | grows 6 to 8% a level, and a full set one tier up is worth about as much as 3 levels |
| World difficulty | monster level per zone | grows a little faster than power (25% health a level), so standing still falls behind |

If power outruns difficulty the game becomes a walk; if difficulty outruns power it becomes a wall. Neither shows in a ten-minute play. A bot that plays forty simulated minutes and prints the minute each level was reached shows it in one second.

## Rewards: a table you can read, measured by a machine

- **Every chance is a number in one table at the top of one file** (`DROP` in `loot.js`). Not scattered through the code, not computed from three other numbers.
- **Each line is rolled on its own**, so one kill can give gold and a sword. Players read drops as separate events; make them separate events.
- **Rarity comes in steps of roughly 4 to 5 times**: 4%, 0.8%, 0.2% of what drops. Closer steps feel the same; wider steps make the top tier a rumour.
- **Where it drops decides what drops**: the item's tier follows the zone or the enemy's level, mostly at that tier, a quarter one below, a few percent one above. The "one above" is the reason to stay one more minute.
- **Show the table in the game.** A screen that lists the real rates costs an hour and buys trust.
- **Measure it.** A 0.02% line cannot be checked by playing. `playtest.mjs` kills 400 000 monsters per table and fails when any line is more than four standard deviations from what the table says. This catches the usual mistakes: a luck bonus applied twice, a rare tier rolled before the item exists, `<` where `<=` was meant.

Never sell random rewards for real money without asking the user what the game is for and reminding them to check the law where it ships.

## Items, a chest, and a reason to open it

- An item is **plain data**: slot, tier, rarity, upgrade level, a few bonus lines. Its name, colour, stats and price are functions of that data. Then a save is `JSON.stringify` and a balance change is one function.
- A **fixed-size chest** makes "what do I keep" a decision. Unlimited storage makes loot into a list.
- **Compare against what is worn** on the item's panel (green up, red down). Without this players equip by rarity colour.
- **A sink for every source.** Gold comes in from kills; it must go out (potions, repairs, upgrades). Upgrade stones drop; upgrading consumes them and can fail. A resource that only piles up stops being a reward.
- **Upgrades that can fail** (80% at +1 falling to 12%) give players a story to tell. State the chance on the button. Decide the failure cost on purpose and say it on the screen: the example resets the piece to +0, which is harsh; losing only the stone is gentler.
- **Save on events, not on exit**: picking something up, levelling, entering a zone. Wrap storage in try/catch and keep playing from memory when it is blocked. Put a version number in the save.

## Enemies worth fighting

A roster is roles, not reskins. Give every enemy one thing the player must do differently:

| Role | Example | Asks the player to |
|---|---|---|
| Fodder | sand scorpion: slow, short sight | learn the controls |
| Pack | desert wolf: fast, fragile, friends within 13 m join in | fight where you choose, use the area spells |
| Soldier | raider with a chief at the centre of the camp | pick targets, pull one at a time |
| Heavy | stone guardian: slow, long wind-up, hits hard | step out of reach during the wind-up |
| Boss | scorpion king: every third attack is a marked area that lands 1.3 s later | read the warning and move |

Rules that make them fair and readable:

- **Every attack has a wind-up the player can see** (0.35 to 0.8 s) before damage. The rules emit the start of the swing as an event; the view plays the motion; the damage lands at the end only if the player is still in reach.
- **Big attacks draw their area on the ground first.** Never an unmarked area attack.
- **Sight, pack and leash are three numbers per enemy**: how close before it attacks on its own, how close a hurt friend calls it, how far from home before it gives up. On giving up it walks home, heals to full and cannot be hurt, or players kite everything to a safe corner.
- **A safe place** where health returns and enemies do not follow. It is also where the shop and the chest live.
- **Elites**: a small chance (8%) that a normal enemy spawns larger, tougher and with a better table. It makes every pull a small lottery for almost no work.
- **The dead return** on a timer, and not while the player stands on the spot.
- **Enemies far below the player give little** (a fifth of the experience at five levels under) and stop attacking first. This moves players on without a wall.

## Abilities: some for one, some for many

A kit in which every button does "damage in an area" is one button. Split it:

- **Target abilities** need an enemy chosen first: cheaper, short cooldown, the reliable damage, plus one with control (a slow) and one that sustains (damage that heals).
- **Area abilities** need no target: expensive, long cooldown, worth it only on three or more enemies.
- **A basic attack** that fires by itself at the chosen target, so a player on a phone always does something.

Choosing a target: a tap or click on the enemy (pick the nearest within a finger's width of the tap, measured on screen, not in the world); a key for "nearest"; and when the player casts with nothing chosen, pick the nearest in range for them instead of refusing. Show the target: a ring on the ground, and a frame with its name, level and health. When a spell cannot be cast, say why in one line ("too far", "no target") and charge nothing.

## An open map

- **Zones are data**: a centre, a radius, what lives there, at what levels, how many. Difficulty rises with distance from the start, so the map itself is the difficulty curve and the player sets their own pace.
- **The ground is one function** `height(x,z)` used by the terrain mesh and by everything that stands on it. Flatten it where things are built.
- **Each zone is recognisable from a distance**: its own ground tint, its own landmark (stakes and tents, broken columns, a crown of tall stones). Announce the name and level range on entering.
- **A small map** with the zones as coloured discs and the player as an arrow is enough for a first version.
- Simulate only what is near the player if the world is large; draw only what is near in any case, from a pool.

## Checks to keep (all in `assets/systems/playtest.mjs`)

1. Every line of every drop table, measured, equals the table.
2. The chest refuses when full; wear, remove, sell and upgrade leave the save consistent; the save survives a JSON round trip.
3. **Pace**: a bot hunting for N minutes ends in a level band you chose on purpose. Print the minute of each level.
4. **Danger**: the same bot dies no more than you intend. A bot plays better than a person: zero bot deaths usually means "still fair for people", and the report must say human tuning is needed.
5. **Reward**: the hunt brings home some equipment, and not a chest full.
6. A target ability with no target costs nothing; with a target it hurts only that target.
7. A kited enemy gives up, goes home and heals. The dead return.
8. The boss falls to the equipment the game expects at that point, in a fight that lasts 30 to 90 seconds.
9. Same seed, same result.

## What to tell the user

Which loop you built in one sentence, the drop table as a small table, what the bot measured (level after N minutes, deaths, loot), and that difficulty was tuned by a bot only.
