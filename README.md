# THE TURKEY HEIST — Gus Escapes Thanksgiving Dinner

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/jonjet155/turkey-run-game-v4-4/rank.svg)](https://make.fun/c/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/jonjet155/turkey-run-game-v4-4/reward.svg)](https://make.fun/c/turkey-run-game-01)

Gus the turkey has 2:30 before Thanksgiving dinner. Run 1,000 metres from the
barnyard, through the kitchen, into the woods — and don't get caught.

## Play

Open `game/index.html` in a desktop browser. No network, no build step.

- **SPACE / UP** — jump the fence, the oven, the carving knife
- **Hold DOWN** — hide in a haystack (+250, the farmer loses you)
- **ENTER / click** — start &nbsp;•&nbsp; **R** — restart

## The game

- **Feast clock** — DINNER IN 2:30, ticking from the title screen
- **Farmer AI, 3 states** — patrol → suspicious `?` → chase `!`, with a wide
  bright-yellow vision cone and a gap bar (FAR AWAY → CLOSING IN)
- **Stages** — BARNYARD 0–400 m → KITCHEN 400–700 m → WOODS 700–1000 m = ESCAPED
- **Hazards** — oven fire, carving knife, hot pan, fences; corn +100, gravy-boat
  shield, 3 hearts
- **Art** — AI-painted farm / kitchen / woods backgrounds and AI turkey + farmer
  sprites (white keyed out at build time); everything else is code-drawn, with
  WebAudio sounds synthesized in code — no external files at runtime

## Layout

- `main.ts` — Node 22 stdlib-only hand-in program (copies `game/` +
  `screenshots/`, writes `dossier.json`)
- `game/index.html` + `game/src/*.js` — one file per job (config, audio, input,
  world, render, shots, main)
- `game/assets/` — `farm.jpg`, `kitchen.jpg`, `woods.jpg`, `turkey.png`,
  `farmer.png`, bundled Noto fonts
- `screenshots/` — 4 real renders of the game's own code (cover, farm hide,
  kitchen chase, escaped)
