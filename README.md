# emberfall-spire

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/mumumu363/emberfall-spire/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/mumumu363/emberfall-spire/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Emberfall Spire** — an original, complete roguelike deckbuilder in plain HTML5/JavaScript (no build step, no network, no image files: every sprite is drawn with canvas shapes). You are the lantern keeper climbing a flooded, sunken spire. Each run is a branching map of nine floors of rooms — battles, elites, rest sites, a tide-witch shop, events and treasure — ending at the Lantern Leviathan boss. In battle your hand of cards fans across the bottom of the screen beside the energy orb, draw pile and discard pile, and every enemy telegraphs its next move in an intent bubble (attack, defend, grow, hex) so each turn is a planning puzzle: spend 3 energy, draw 5 cards, stack Block, Burn, Vulnerable and Weak. Winning rooms grows your deck from the 10-card starter toward a build of your choosing from 20 cards, elites and treasure grant relics, and rest sites heal you or upgrade a card into its + version. HP carries between rooms; death ends the run, and felling the Leviathan wins it.

## Play

- Mouse: click a reachable room on the map; in battle click a card, then click its target enemy; END TURN hands over to the enemies
- Keys: 1-9 play hand cards, SPACE ends the turn, D views your deck, ESC cancels targeting
- Screenshot scenes: `?shot=cover`, `?shot=map`, `?shot=reward`, `?shot=boss` (add `&seed=<n>` for a fixed run)

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

## Source layout

- `game/src/cards.js` — the 20-card pool, starter deck, rewards and prices
- `game/src/enemies.js` — enemy kinds, encounters and intent rolling
- `game/src/map.js` — the branching nine-floor room map
- `game/src/world.js` — run state and every rule: battles, rewards, rest, shop, events
- `game/src/art.js` — canvas artwork: spire, keeper, enemies, card glyphs
- `game/src/render.js` — screens and layout (hand, energy, piles, intents, map)
- `game/src/input.js` — mouse/keyboard mapped onto the renderer's rectangles
- `game/src/shots.js` — staged screenshot scenes

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
