# Neon Kick — Street Soccer

[![Make.fun competition](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/izuen/soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/izuen/soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A complete 5-a-side street soccer game that plays offline in a desktop browser from static files. Built for the make.fun bounty [Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600).

## Play it

Open `game/index.html` in a desktop browser, or serve the folder with any static server:

```sh
python3 -m http.server --directory game 8080
```

Then open http://localhost:8080 — no build step, no network requests, no downloads.

Add `?scene=play`, `?scene=goal` or `?scene=end` to the URL to jump straight to a moment of the match (the screenshots in `screenshots/` were taken this way, from the real game).

## The game

**Ember Foxes vs Azure Sharks**, under the floodlights: two minutes, five players a side, first to the most goals. The pitch is walled, so the ball never goes out — street rules.

- **Move** with WASD or the arrow keys. You always drive the Ember Fox closest to the ball.
- **Shoot** with SPACE — aim is automatic toward the Sharks' goal, power scales with distance.
- **Pass** with X, or click anywhere on the pitch to pass toward that spot.
- **Sprint** with SHIFT — it drains stamina, and a tired Fox runs at walking pace until it recovers.
- **Goalkeepers** shuffle the line and dive at shots; defenders press and tackle; forwards hunt space.
- **The crowd** leaps when a goal goes in, with confetti, a horn, and a GOAL! banner naming the scorer.
- **The match can end**: the clock runs down to full time, then the result screen offers a rematch with R.

All sound is synthesized live with WebAudio (kick thump, whistle, crowd roar, goal horn) — no audio files are shipped.

## Layout

| File | Job |
| --- | --- |
| `game/index.html` | The page: a full-window canvas and the script tags |
| `game/game.js` | Bootstrap, scaling, main loop, `?scene=` moments |
| `game/src/config.js` | Tuning numbers, teams, formation, crowd palette |
| `game/src/audio.js` | Synthesized sound effects (WebAudio, no files) |
| `game/src/input.js` | Keyboard and mouse input |
| `game/src/ball.js` | Ball physics: friction, walls, posts, goal mouth |
| `game/src/players.js` | Players: control, stamina, AI, goalkeeping, tackling |
| `game/src/pitch.js` | The pitch, the neon goals, the crowd, confetti |
| `game/src/match.js` | Match state: menu, play, goal, full time, score, clock |
| `game/src/render.js` | Scoreboard, clock, banners, menu, full-time screen |
| `main.ts` | The entry program: copies the game and writes `dossier.json` |
| `vendor/makefun-game.ts` | The kit's dossier library, unchanged |

## Entry

`main.ts` (Node 22, standard library only) hands the game in: it copies `game/` and `screenshots/` to `/output` (`MAKEFUN_OUTPUT_DIR` outside the grader) and writes `/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
