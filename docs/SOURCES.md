# Sources behind the app's content

The full research report is in `research-report.md`. Key sources used directly in the code:

**Suggestion engine (`src/logic/suggest.ts`)**
- 1RM estimation: Epley and Brzycki formulas, used only for sets of ≤10 reps (Reynolds et al., 2006, *J Strength Cond Res*).
- %1RM by reps table: NSCA.
- RPE / reps-in-reserve scale and beginners' poor RPE accuracy: Helms, Cronin, Storey & Zourdos (2016); RPE-based load adjustment: Helms et al. (2018).
- Load increases of 2–10% once 1–2 extra reps are possible; novice 8–12 RM, 2–3 days/week: ACSM position stand (2009).
- 2–3 sets per exercise, ≥10 weekly sets per muscle for growth, failure not required: ACSM position stand (Phillips et al., 2026).
- Weekly volume dose–response: Schoenfeld et al. (2017).
- Older adults (lighter starts, 10–15 reps): NSCA position statement (2019).
- Stretching: hold 10–30 s (30–60 s for older adults), ≥2–3 days/week, to tension not pain: ACSM; Mayo Clinic stretching guide.
- **App heuristics (not from studies):** starting loads as a fraction of body weight, −10% after two sessions below the rep range, −10% after a 2-week break, calisthenics "harder variation" thresholds, yoga hold increments.

**Plan maker and warm-ups (`src/logic/planner.ts`)**
- Train every major muscle group at least twice a week; around 10 weekly sets per muscle for growth; heavier loads for 2 to 3 sets for strength; bodyweight and home training work: ACSM Position Stand (2026), https://acsm.org/resistance-training-guideline/
- Warm-up: raise, activate, mobilise, then lighter sets of the first lift. A 2021 review found mixed results for general plus specific warm-ups, with some studies favouring the specific part (https://doaj.org/article/25ec6f05b30f409c83052eb328c0d9f7).
- **App choices (not from studies):** which exercises are left out for sore areas, age or level (`src/data/tags.ts`), the scoring, the session time estimate, lighter first weights for women, helping muscles counted as half a set, and the exact warm-up moves and seconds.
- The 70 exercises in `src/data/more.txt` are `verified: false`: a coach should review them.

**3D instruction design**
- Animation beats static pictures for motor skills (Höffler & Leutner, 2007 meta-analysis); still key positions help (hence Start/End poses); segmenting helps beginners (Spanjers et al., 2010) — hence the optional "Learn" mode.

**Technique cues (`src/data/exercises.ts`)**
- `verified: true`: barbell squat, deadlift, bench press, overhead press, bent-over row (NSCA-style technique summaries); downward dog (Yoga Journal); hamstring, quad, hip-flexor and cross-body shoulder stretches (Mayo Clinic).
- `verified: false`: drafted from common coaching practice — have a coach review before public release.

**3D figure:** BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International (https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html, page updated 2025-02-27). Modified.
**Before release:** the meshes match the publisher's own release 3.0 files on 8 checked parts. Ask the publisher to confirm that CC BY 4.0 also covers release 3.0. The credit line in Profile must stay.
**Movement and proportions:** see `musculoskeletal-models.md`. Squat angles follow measured lifters (PMC8217455) and NASA's OpenSim squat study; shoulder-blade motion follows Braman et al. 2009; female proportions follow PMC3011859, CDC shoulder widths and PMC11365543.
The keyframes themselves are original work.
