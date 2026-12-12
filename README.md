# makefun-embertide-atlas

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/mrcode-bear/makefun-embertide-atlas/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/mrcode-bear/makefun-embertide-atlas/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Embertide Atlas** — an original roguelike deckbuilder in the browser. The city
drowned with its atlas open; you are the cartographer sent to finish the map.
Cross 8 drowned districts on a branching map of battles, elites, rooftops,
shops and shrines; build a deck from 28 original cards; read every enemy's
intent before it acts; collect relics; and take the last page back from the
Drowned Queen — who sheds her aegis at half health and fights a second,
meaner tide. The signature **Rising Tide** climbs one step every turn and
surges at 3 for 5 damage to every foe plus a drawn card; Tidecaller,
Undertow and Floodgate let a deck hurry the flood instead of waiting for it.
Energy, hand, draw/discard piles, Block, Poison, Weak, Vulnerable, Strength,
upgrades, gold and permadeath — the full loop, in static files with no
network requests, all art drawn in SVG/CSS and all sound synthesized with
WebAudio.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` directly in a desktop browser — it plays offline.
Mouse: click a card, then its target. Keyboard: `1`–`9` select/play,
`←`/`→` aim, `Enter` confirm, `Space` end turn, `D` deck, `M` mute.

## Layout

- `game/` — the playable game (`index.html`, `src/main.js` engine,
  `src/data.js` cards/foes/relics/events, `src/art.js` SVG art,
  `src/audio.js` synthesized sound, `src/style.css`)
- `main.ts` — Node 22 entry program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — real renders of the game (`?shot=combat|map|boss|reward`)

---

<sub>Entered on [make.fun](https://make.fun/?ref=72g0pjvz&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
