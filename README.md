# Shell Shock — The Endless Egg

The game as a mobile-first web app on Vercel, with automatic cloud saves in Vercel Blob.

## Deploy (about 2 minutes)

1. **Import** this repo at [vercel.com/new](https://vercel.com/new) and press **Deploy**. No settings to change.
2. In the new project open **Storage → Create → Blob**, pick **Private**, and connect it to the project
   (this adds `BLOB_STORE_ID` or `BLOB_READ_WRITE_TOKEN` automatically; the code handles either).
3. **Redeploy** once (Deployments → ⋯ → Redeploy) so the functions pick up the token.

That's it. The game also works before step 2; it just saves on the device only.

## How saving works

- The game saves to the device every 15 seconds, as before.
- `src/cloud.js` copies that save to Blob every 10 minutes of play and when the app is closed (at most every 3 minutes). That keeps a small player base inside the free Hobby allowance of 2,000 Blob writes a month.
- Every player gets a code like `KQ7MP-2XH9D-WZ4RT`. **Settings → Cloud code** shows it; **Load code** moves a save to another device.
- The save with the most progress always wins, so an old tab left open can't overwrite newer progress.
- Saves live at `saves/<CODE>.json` in the Blob store. A public store also works (set `BLOB_ACCESS=public` to skip the fallback).

## Files

| Path | What it is |
|---|---|
| `game/` | Game source (`js/`, `shell.html`), balance simulator and tests. See `CLAUDE.md` for the build/test/ship loop |
| `index.html` | The whole game, built by `python3 build-app.py` from `game/` + `src/cloud.js` |
| `api/save.js`, `api/load.js` | Two tiny functions that write/read a save in Blob |
| `sw.js`, `manifest.webmanifest`, `*.png` | Install-to-home-screen and offline play |
| `api/health.js` | `GET /api/health` → `{"ok":true,"blob":"connected"}` when the site and storage work |
| `build-app.py` | Rebuilds `index.html` from `game/` |

## Mobile

Add it to the home screen (Share → Add to Home Screen on iPhone, or the install prompt on Android).
It opens full screen in portrait, works offline, and keeps syncing when back online.
