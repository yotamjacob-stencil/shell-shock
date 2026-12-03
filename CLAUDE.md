# Shell Shock — working notes

Live at https://shell-shock-lake.vercel.app (Vercel project `yotamjacob-7027/shell-shock`, deploys from `main`).

## Owner's standing rules
- **This repo is the game.** Make every change here. Don't hand over a new standalone HTML file.
- **Push straight to `main`.** No branches, no PRs, no asking first.
- **Check it's healthy after every push** (see below).

## Layout
| Path | What |
|---|---|
| `game/js/*.js`, `game/shell.html` | Game source. Built in file-name order into one page. Main-screen events (awake/dodgy egg, weather, naps, chats, fly-bys, prestige regrow) are in `4d-fun.js` |
| `game/sim/` | Balance simulator: `node game/sim/run.js 100 casual '{}'` (days, strategy, BAL overrides) |
| `game/tests/` | Browser tests (Playwright + Chrome at `/usr/bin/google-chrome`) |
| `src/cloud.js` | Cloud save client, inlined into `index.html` |
| `src/update.js`, `version.json` | Installed apps check `version.json` and reload themselves when a new build is live (no reinstall). `version.json` also holds the version shown in Settings (`v1.N`), bumped by one per pushed build |
| `api/` | Vercel functions: `save`, `load`, `health` (Vercel Blob, private store) |
| `index.html`, `sw.js`, `manifest.webmanifest`, `*.png` | What the site serves (built; committed) |

## Change → ship
1. Edit `game/js/…` (or `src/`, `api/`).
2. `python3 build-app.py` (builds `game/ShellShock.html`, then `index.html` + `version.json`). Commit both.
3. Tests, run from a scratch folder that has a `shots/` subfolder:
   - `python3 game/tests/test12.py 10` → must print `TOTAL PROBLEMS 0` (no clipped text, desktop + phones)
   - `python3 game/tests/test10.py` → `ALL PASS` (menu dots; one-off FAIL from an achievement popping mid-run is flaky, rerun)
   - `test13.py`, `test14.py`, `test4.py` → no errors
   - Cloud saves / self-update, if `src/`/`api/` changed: `PORT=3101 node game/tests/cloud/server.mjs &` then `python3 game/tests/cloud/flow.py 3101` and `python3 game/tests/cloud/update.py 3101`
   - Balance-affecting change: run the simulator and report the pace change (baseline casual: L100 ≈ day 37–41, first prestige ≈ day 22).
4. `git push origin main`.
5. Health: commit status on GitHub (`curl -s https://api.github.com/repos/yotamjacob-stencil/shell-shock/commits/main/status` → Vercel `success`), then fetch https://shell-shock-lake.vercel.app/api/health → `{"ok":true,"blob":"connected"}` and the page itself.

## Design rules the owner cares about
- Slow, anticipatory pacing; unlocks take time. Check the sim after balance changes.
- Everything visible without scrolling; no text cut off (test12).
- Locked things show only "?" and their unlock condition.
- No keyboard-shortcut hints anywhere.
- Monkeys swear only as `#@$%`.
- Cloud saves stay within Vercel Hobby Blob limits (2,000 writes/month): cloud push every 10 min of play, on close at most every 3 min.
