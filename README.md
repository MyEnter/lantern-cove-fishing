# Lantern Cove — a one-day fishing tale

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/MyEnter/lantern-cove-fishing/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/MyEnter/lantern-cove-fishing/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200)

An original fishing game built for the [make.fun best fishing game bounty](https://make.fun/c/best-fishing-game-20261213-1200).

Fish a lantern-lit cove from dawn to dusk. Aim and charge your cast to choose
your spot — Sunny Shallows, Kelp Beds, or the Deep Channel — read the bite,
then fight the fish on a tension line: hold to reel, release when it runs,
and never let the line go slack. Eight species feed at different hours in
different water, from Moon Minnows to the one Crown Koi. Sell the creel at
the market stall, upgrade bait and rods, and fill the species log before the
lanterns come on at 19:30.

## Play

Static files, no build step, no network requests:

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `game/index.html`.

- Mouse / arrow keys: aim · hold click or SPACE: charge cast, then reel
- Click / SPACE on the plunge: strike the bite
- B: market stall & catch log · H: help

## Layout

- `game/` — the game (canvas, ES modules under `game/src/`, synthesized sound)
- `main.ts` — hands the entry in (copies `game/` + `screenshots/`, writes the dossier)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — real browser renders of the game
- `shots.json` — the screenshot scenes (`?shot=cover|bite|catch|market`)

MIT licensed; see `LICENSE`.
