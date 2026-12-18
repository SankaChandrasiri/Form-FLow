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

**3D instruction design**
- Animation beats static pictures for motor skills (Höffler & Leutner, 2007 meta-analysis); still key positions help (hence Start/End poses); segmenting helps beginners (Spanjers et al., 2010) — hence the optional "Learn" mode.

**Technique cues (`src/data/exercises.ts`)**
- `verified: true`: barbell squat, deadlift, bench press, overhead press, bent-over row (NSCA-style technique summaries); downward dog (Yoga Journal); hamstring, quad, hip-flexor and cross-body shoulder stretches (Mayo Clinic).
- `verified: false`: drafted from common coaching practice — have a coach review before public release.

**Animations** are original keyframes on a procedural figure (no third-party animation files), so there are no licence limits on shipping them.
