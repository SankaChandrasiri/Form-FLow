# FormFlow

Workout planner for **gym, calisthenics, yoga and stretching** on Android and iPhone.

- **2D view**: the same figure drawn in ink from the front, side or back.
- **3D anatomical demos** for 241 exercises: real muscle anatomy, male and female, that you can rotate and zoom, play at 1×, ½× or ¼×, or step through phase by phase ("Learn"), with **Start** and **End** poses. Target muscles glow red (main) and orange (helpers).
- **Muscles worked** on a rendered front/back body: tap a muscle to see it alone. Check-mark technique cues and common mistakes on every exercise.
- **Plan my week**: a week from your place, equipment, goal, days, time, level and sore areas, made on the phone (`src/logic/planner.ts`).
- **Guided warm-up** matched to the day's muscles, and lighter sets before heavy lifts.
- **Manual schedule**: add any exercise to any weekday with your own **weight (kg), sets, reps or hold time, and effort (RPE)**, e.g. *Biceps curl · 50 kg · 3 sets × 10*.
- **Suggestions** for weight, reps and intensity from your own logs (double progression, ACSM 2–10% load steps, RPE adjustment for intermediate/advanced, stretch holds, deloads). Every suggestion says why, and your own numbers always come first.
- **Muscle heat map** for the last 3, 7 or 30 days, and estimated 1-rep-max trend.
- **Six colour themes** (docs/COLOURS.md).
- **Accounts and database** (optional to use): each person signs in with email and password, and their plan and workouts are saved in Cloud Firestore under their own login. Works **offline** and catches up later. Setup: **docs/ACCOUNTS.md**. Without it the app has no login and keeps everything on the phone.
- **24 ready-made programs** (`src/data/programs.ts`): classic gym splits, bodyweight, short circuits, gentle plans and film-role style sessions, each with an easier version and automatic swaps for level, equipment and sore areas. Circuits, ladders and timed moves run by themselves. Sources and changes: **docs/PROGRAMS.md**.
- **Animated how-to slides** after installing (`src/screens/IntroScreen.tsx`), and again from Profile.

Builds work like **Money Book**: GitHub Actions makes the Android APK + AAB and the iPhone build. No Mac is needed.

---

## Step-by-step guide

### Step 1 — Put the code on GitHub
The code lives in a **private** repository, `SankaChandrasiri/formflow`. Every push to `main` starts the Android build automatically.

### Step 2 — Get a test APK on your phone
1. GitHub → **Actions** → **Build Android app**.
2. Open the newest green run. At the bottom, under **Artifacts**, download **FormFlow-apk-N**.
3. Unzip it, copy `FormFlow-N.apk` to the phone and open it. Allow "install unknown apps" if Android asks.

The first builds use a test (debug) key. That is fine for trying the app, but not for Google Play.

### Step 3 — Make the signing key (once, before Google Play)
1. **Actions** → **Make a signing key** → **Run workflow**.
2. When it finishes, download **signing-key** (it is deleted after 1 day). It has `KEY-INFO.txt` and `KEYSTORE_BASE64.txt`.
3. Repository → **Settings → Secrets and variables → Actions → New repository secret**. Add:

   | Secret | What to paste |
   |---|---|
   | `KEYSTORE_BASE64` | everything in `KEYSTORE_BASE64.txt` |
   | `KEYSTORE_PASSWORD` | the 24 letters/numbers after `KEYSTORE_PASSWORD =` in `KEY-INFO.txt` |
   | `KEY_PASSWORD` | the same 24 letters/numbers |
   | `KEY_ALIAS` | `upload` |

4. Keep both files in a safe private place (e.g. a password manager). Google Play needs the same key for every update.
5. **Actions → Build Android app → Run workflow**. The new APK/AAB is now signed with your key.

### Step 4 — Google Play (same as Money Book's closed test)
1. Play Console → **Create app** → name *FormFlow*, free.
2. **Testing → Closed testing (Alpha)** → create a release → upload **FormFlow-N.aab** from the **FormFlow-aab-N** artifact.
3. Fill in the store listing, content rating, data safety (answers in `store/documents/play-console-answers.txt`) and privacy policy, then send it for review.
4. Each later build gets a higher version number automatically (it is the GitHub run number).

### Step 5 — Login and database
Follow **docs/ACCOUNTS.md** (about 15 minutes, free), then build again.

### Step 6 — iPhone (TestFlight)
1. App Store Connect → **Apps → +** → New app. Bundle ID: **`lk.formflow.app`** (register it first in developer.apple.com → Identifiers if it is not offered).
2. App Store Connect → **Users and Access → Integrations → App Store Connect API** → create a key with **Admin** access. Download the `.p8` file (only possible once).
3. Add 4 repository secrets:

   | Secret | Where it is |
   |---|---|
   | `APPLE_TEAM_ID` | developer.apple.com → Membership → Team ID |
   | `ASC_KEY_ID` | the key's ID on the API page |
   | `ASC_ISSUER_ID` | "Issuer ID" at the top of the API page |
   | `ASC_KEY_P8` | open the `.p8` file in Notepad and paste all of it |

4. **Actions → Build iPhone app → Run workflow**. Without the secrets it only checks that the app builds. With them, it uploads to **TestFlight** (it shows up after 10–30 minutes).

If a build fails, open the run, click **Summary**, and copy the box under "The Android build failed".

---

## For developers

```bash
npm ci
npm start                  # Expo dev server (also rebuilds the 3D player)
npm run build:player       # bundles three.js + engine into src/anim/playerHtml.generated.ts (offline)
npm test                   # suggestion-engine tests
npm run typecheck
python3 scripts/check_player.py   # headless IK reach audit + key-pose screenshots (needs Playwright + Chrome)
```

| Path | What it is |
|---|---|
| `src/anim/flat.ts` | the 2D illustrated figure: hand-drawn body parts (side + front art) placed by projecting the rig, plus 2D props |
| `src/anim/figure.ts` | the 3D figure: real muscle meshes posed on the graphics chip, muscle bulge, hands |
| `src/anim/figure/*.json` | packed male and female meshes, built by `tools/figure` (see `docs/FIGURE.md`) |
| `src/anim/engine.ts` | three.js player: keyframes, two-bone IK, props, camera, muscle highlighting |
| `src/anim/motions.ts` | keyframes for every exercise (add new exercises here) |
| `src/data/exercises.ts` | exercise library: muscles, cues, mistakes, rep ranges, starting-load heuristics |
| `src/logic/suggest.ts` | weight / reps / hold suggestion rules (with sources) |
| `src/cloud/` | accounts: Firebase calls (`api.ts`), offline-first syncing (`engine.ts`) |
| `firebase/firestore.rules` | who may read what in the database |
| `src/components/MuscleMap.tsx` | front/back "Muscles worked" map |
| `plugins/withReleaseSigning.js` | signs Android release builds from the GitHub secrets |
| `.github/workflows/` | Android, iPhone and signing-key workflows |
| `docs/` | research report and sources |

**Add an exercise:** add an entry to `src/data/exercises.ts` and a motion with the same `id` to `src/anim/motions.ts`, then run `npm run build:player` and `python3 scripts/check_player.py <id>`. The check reports any pose a limb can't reach.

**Content note:** cues marked `verified: false` follow standard coaching practice but could not be matched to a published source during research. Have a qualified coach review them before public release. The suggestions are general training guidance, not medical advice.

## Web page version

`npm run build:player && npx expo export --platform web --output-dir .tmp/web && python3 scripts/web_artifact.py` makes `.tmp/artifact/`, the files behind the private claude.ai page. `scripts/artifact_test.py` clicks through it. On that page data is saved to each viewer's private space (`src/storage.web.ts`); in the phone app it goes to the person's account, or stays on the phone without one (`src/storage.ts`, `src/cloud/`).

To test accounts on a computer: `npx firebase-tools emulators:start --only auth --project demo-formflow`, then `node scripts/cloud_server.mjs`, then `CLOUD_TEST=http://127.0.0.1:8099 node .tmp/t/cloud.test.js` after `npm test`. `scripts/cloud_ui_test.py` clicks through the screens.

Still pictures (muscle charts and exercise poses in `assets/figures/`) are drawn from the 3D figure by `python3 scripts/figure_images.py`; run it after changing the figure, a pose or an exercise's muscles.
