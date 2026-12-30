# Ready-made programs: sources and changes

24 programs, in `src/data/programs.ts`. Rules for fitting them to a person are in `src/logic/programs.ts`; checks in `tests/programs.test.ts`.
The full research is in the report "Workout routines for FormFlow" (30 December 2026).

**Names.** The app and the store listing use plain names only. A person's name, a film character or a brand in a program title can suggest an endorsement that does not exist. Google Play does not allow celebrity names in store graphics without permission, and UK and US law can treat it as false endorsement. This file is the only place that names the sources. Ask a lawyer before changing that.

**Text and pictures.** Exercises, sets and reps are facts taken from the sources. All wording and all pictures are FormFlow's own.

## Film-role style

| Program | Based on | What FormFlow changed |
|---|---|---|
| Agile hero circuit | Tom Holland's trainer George Ashwell, Esquire UK, [reported by Insider](https://www.yahoo.com/news/tom-holland-followed-5-step-183602648.html): bear crawl 60 s, shoulder taps 20 per arm, thrusters 20, renegade rows 20 per arm, push-ups 20–30, rest 60 s | The source gives no fixed number of rounds and no days. Full = 4 rounds is our limit (another site prints "four sets" without a source). Two days a week. Starter: 2 rounds, half the reps, easier moves |
| Bodyweight ladder | Tom Holland in an interview, [reported by BOXROX](https://www.boxrox.com/tom-holland-reveals-how-he-got-jacked-for-spider-man-and-the-odyssey/); rest from [Men's Health](https://www.aol.com/tom-holland-got-fit-spider-134000448.html) | Full is as reported: up to round 10 and back, 1,500 reps. Standard stops at round 5 (375 reps), Starter at round 3 (135 reps) with easier moves. Days are ours |
| Broad shoulders split | Push day: Chris Hemsworth's trainer Luke Zocchi, [The Independent, 2025](https://www.aol.com/news/chris-hemsworth-trainer-reveals-exact-121941023.html) | Cable raises and flies became dumbbell ones; no drop sets; light warm-up trio left out. **Pull and leg days are FormFlow's own** |
| Power hero strength | Brie Larson's trainer Jason Walsh, [Men's Health, republished](https://www.pulse.com.gh/lifestyle/mens-health/try-brie-larsons-brutal-captain-marvel-workout/z8l4qlk) | A free adaptation: only the hip thrust, single-leg hinge, push-up and chin-up work remain. Landmine, band and medicine-ball moves replaced or left out. Rests, days and other moves are ours |
| Martial artist strength | Bruce Lee, from John Little's book, [summarised by Art of Manliness](https://www.artofmanliness.com/strength/fitness/bruce-lee-workout/) | Good mornings → Romanian deadlift, because [accounts of his 1970 back injury](https://www.blackbeltmag.com/post/bruce-lee-s-celebration-of-life) describe that lift. Clean and press split in two; barbell pullover → dumbbell; frog kicks → hanging knee raise; stick twists left out |
| 35-minute supersets | Arnold Schwarzenegger's newsletter, [reported by T3](https://www.t3.com/active/workouts/arnold-schwarzenegger-s-full-body-superset-workout-delivers-big-gains-in-little-time) | Hamstring walkouts → marching bridge; "most reps you can" push-ups → 12. Days are ours |

Not used: Hugh Jackman and Michael B. Jordan (no exercise list found). Not researched: Cavill, Evans, Gadot, Zendaya, Momoa.

## Classics, short, focus and gentle

| Program | Based on | What FormFlow changed |
|---|---|---|
| Strength 5×5 | [StrongLifts](https://stronglifts.com/stronglifts-5x5/workout-program/) | The weekly schedule is fixed at A, B, A, so the user is told to swap A and B every second week |
| First barbell plan, 3×5 | Starting Strength phase 1, from [secondary pages](https://liftvault.com/programs/strength/starting-strength-spreadsheet/) | Same |
| Push, pull, legs, 6 days | A Reddit community plan, [copy on Liftosaur](https://www.liftosaur.com/programs/metallicadpappl) | Fixed reps in place of ranges and "as many as possible"; lying leg curl for seated |
| Push, pull, legs, 3 days | Three days of the plan above | |
| Bodyweight basics | r/bodyweightfitness Recommended Routine, [wiki copy](https://redditbwf.github.io/wiki/recommended_routine.html) | One step of each ladder; dead bug for the band press; single-leg bridge for the hinge |
| 7-minute circuit | Klika and Jordan, ACSM's Health & Fitness Journal 2013;17(3):8–13, from [secondary pages](https://www.topendsports.com/fitness/programs/7min-workout.htm) | Split squat for the chair step-up; shoulder taps for the push-up with rotation; reverse lunges 15 s a side |
| 20/10 intervals | Timing from [Tabata 1996](https://pubmed.ncbi.nlm.nih.gov/8897392/) | Bodyweight moves in place of all-out cycling, so the study's results are **not** promised |
| 5-10-15 rounds | CrossFit's [Cindy](https://www.crossfit.com/cindy) | A fixed number of rounds, no race against the clock |
| Strong and steady | NHS [strength](https://www.nhs.uk/live-well/exercise/strength-exercises) and [balance](https://www.nhs.uk/live-well/exercise/balance-exercises/) exercises | Several standing moves are missing in the library, so close ones are used. Tree pose is harder than a one-leg stand: the text says to keep the toes down and a hand on the wall. Better: add sit-to-stand, one-leg stand, heel-to-toe walk and standing leg lifts |
| Full body 3 days, Upper and lower 4 days, One body part a day, 10-minute core, Glutes and legs, Push-up builder, Get moving, Daily stretch, Morning sun flow | FormFlow's own layouts, using [ACSM 2026](https://acsm.org/resistance-training-guidelines-update-2026/) for frequency and sets | Morning sun flow only resembles a sun salutation; some poses are missing |

## Safety choices (FormFlow's own; a coach and a clinician should check them)
- Starter, Standard and Full. Nobody begins on Full. Everyone except advanced users begins the hard programs on Starter.
- The hard programs ask about health first, warn about dark urine, severe pain and swelling, and are hidden for people under 18. The answers are not stored.
- Circuits use lighter first weights, because the sets are long.
- Exercises that do not fit the person's equipment, level or sore areas are swapped, and the screen lists every change.
