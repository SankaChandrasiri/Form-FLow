// Ready-made programs. Where each one comes from, and what was changed: docs/PROGRAMS.md.
// Names are plain descriptions on purpose: no celebrity, film or brand names in the app or the store listing.
export type Size = 'starter' | 'standard' | 'full';
export interface PMove { id: string; sets: number; reps?: number; hold?: number; /** reps for each set, when they differ */ list?: number[]; rest?: number }
export interface Circuit { circuit: PMove[]; rounds: number; roundRest: number }
export type Block = PMove | Circuit;
export interface PDay { title: string; blocks: Block[] }
export interface Program {
  id: string; name: string; group: 'classic' | 'film' | 'short' | 'gentle' | 'focus';
  level: 'beginner' | 'intermediate' | 'advanced'; place: 'gym' | 'dumbbells' | 'bar' | 'none';
  /** one line for the list */ line: string;
  about: string; who: string; progress: string;
  days: PDay[]; /** suggested weekdays, 0 = Monday */ week: number[];
  /** rounds of its circuits for each size, and how much of the published reps */
  rounds?: Record<Size, number>; scale?: Record<Size, number>;
  /** highest round of a ladder for each size */
  peak?: Record<Size, number>;
  /** very tiring: shows the warning about dark urine and starts everyone but advanced users on Starter */
  hard?: boolean;
}
const s = (id: string, sets: number, reps: number, rest?: number): PMove => ({ id, sets, reps, rest });
const h = (id: string, sets: number, hold: number, rest?: number): PMove => ({ id, sets, hold, rest });
/** one set of each, then rest, then again */
const c = (rounds: number, roundRest: number, moves: [string, number | string, number?][]): Circuit =>
  ({ rounds, roundRest, circuit: moves.map(([id, n, rest]) => (typeof n === 'string' ? { id, sets: rounds, hold: parseInt(n, 10), rest } : { id, sets: rounds, reps: n, rest })) });
const LOAD = 'When every set reaches its reps with good form, add the smallest weight you have next time.';

const PUSH_A: PDay = { title: 'Push A', blocks: [s('bench_press', 5, 5, 180), s('overhead_press', 3, 10, 120), s('incline_dumbbell_press', 3, 10), s('triceps_pushdown', 3, 10), s('triceps_extension', 3, 10), s('lateral_raise', 6, 15, 60)] };
const PUSH_B: PDay = { title: 'Push B', blocks: [s('overhead_press', 5, 5, 180), s('bench_press', 3, 10, 120), s('incline_dumbbell_press', 3, 10), s('triceps_pushdown', 3, 10), s('triceps_extension', 3, 10), s('lateral_raise', 6, 15, 60)] };
const PULL_A: PDay = { title: 'Pull A', blocks: [s('deadlift', 1, 5, 180), s('lat_pulldown', 3, 10), s('seated_cable_row', 3, 10), s('face_pull', 5, 15, 60), s('hammer_curl', 4, 10, 60), s('biceps_curl', 4, 10, 60)] };
const PULL_B: PDay = { title: 'Pull B', blocks: [s('bent_over_row', 5, 5, 180), s('lat_pulldown', 3, 10), s('seated_cable_row', 3, 10), s('face_pull', 5, 15, 60), s('hammer_curl', 4, 10, 60), s('biceps_curl', 4, 10, 60)] };
const LEGS: PDay = { title: 'Legs', blocks: [s('barbell_squat', 3, 5, 180), s('romanian_deadlift', 3, 10), s('leg_press', 3, 10), s('lying_leg_curl', 3, 10), s('db_calf_raise', 5, 10, 60)] };

const FIVE_A: PDay = { title: 'Workout A', blocks: [s('barbell_squat', 5, 5, 180), s('bench_press', 5, 5, 180), s('bent_over_row', 5, 5, 180)] };
const FIVE_B: PDay = { title: 'Workout B', blocks: [s('barbell_squat', 5, 5, 180), s('overhead_press', 5, 5, 180), s('deadlift', 1, 5, 180)] };
const THREE_A: PDay = { title: 'Workout A', blocks: [s('barbell_squat', 3, 5, 180), s('bench_press', 3, 5, 180), s('deadlift', 1, 5, 180)] };
const THREE_B: PDay = { title: 'Workout B', blocks: [s('barbell_squat', 3, 5, 180), s('overhead_press', 3, 5, 180), s('deadlift', 1, 5, 180)] };

const HERO: PDay = { title: 'Hero circuit', blocks: [c(4, 60, [['bear_crawl', '60'], ['shoulder_taps', 40], ['thruster', 20], ['renegade_row', 20], ['push_up', 20]])] };
const LADDER: PDay = { title: 'Ladder', blocks: [{ rounds: 19, roundRest: 60, circuit: ['pull_up', 'dip', 'push_up', 'sit_up', 'bodyweight_squat'].map((id, i) => ({ id, sets: 19, list: [i + 1] })) }] };
const SUPER: PDay = { title: 'Three supersets', blocks: [
  { rounds: 3, roundRest: 120, circuit: [{ id: 'incline_dumbbell_press', sets: 3, list: [5, 5, 7] }, { id: 'chest_supported_row', sets: 3, list: [5, 5, 7] }] },
  { rounds: 3, roundRest: 120, circuit: [{ id: 'bulgarian_split_squat', sets: 3, list: [6, 8, 10] }, { id: 'marching_bridge', sets: 3, reps: 15 }] },
  { rounds: 3, roundRest: 120, circuit: [{ id: 'incline_curl', sets: 3, list: [6, 8, 10] }, { id: 'push_up', sets: 3, reps: 12 }] }] };
const FIGHTER: PDay = { title: 'Weights and abs', blocks: [s('power_clean', 2, 8, 120), s('overhead_press', 2, 8), s('barbell_squat', 2, 12, 120), s('dumbbell_pullover', 2, 8), s('bench_press', 2, 6, 120), s('romanian_deadlift', 2, 8), s('barbell_curl', 2, 8), s('sit_up', 4, 20, 45), s('side_bend', 4, 15, 45), s('lying_leg_raise', 4, 20, 45), s('hanging_knee_raise', 4, 20, 60)] };
const TIMED: PDay = { title: '12 moves', blocks: [c(2, 60, [['jumping_jack', '30', 10], ['wall_sit', '30', 10], ['push_up', '30', 10], ['crunch', '30', 10], ['split_squat', '30', 10], ['bodyweight_squat', '30', 10], ['bench_dip', '30', 10], ['plank', '30', 10], ['high_knees', '30', 10], ['reverse_lunge', '15', 10], ['shoulder_taps', '30', 10], ['side_plank', '15', 10]])] };
const BASICS: PDay = { title: 'Full body', blocks: [
  c(3, 90, [['pull_up', 5, 90], ['split_squat', 8, 0]]), c(3, 90, [['dip', 5, 90], ['single_leg_bridge', 8, 0]]), c(3, 90, [['inverted_row', 8, 90], ['push_up', 8, 0]]),
  c(3, 60, [['plank', '30', 60], ['dead_bug', 8, 60], ['superman', 10, 0]])] };
const SPRINT: PDay = { title: '20 seconds on, 10 off', blocks: [c(2, 10, [['high_knees', '20', 10], ['bodyweight_squat', '20', 10], ['mountain_climber', '20', 10], ['jump_squat', '20', 10]])] };
const TRIPLE: PDay = { title: '5, 10, 15', blocks: [c(12, 30, [['pull_up', 5], ['push_up', 10], ['bodyweight_squat', 15]])] };
const CORE: PDay = { title: 'Core', blocks: [s('dead_bug', 3, 8, 30), s('bird_dog', 3, 8, 30), h('side_plank', 2, 20, 30), h('plank', 3, 30, 30), s('glute_bridge', 2, 12, 30)] };
const STRETCH: PDay = { title: 'Head to toe', blocks: ['neck_side_stretch', 'chest_doorway_stretch', 'shoulder_stretch', 'hip_flexor_stretch', 'hamstring_stretch', 'quad_stretch', 'calf_stretch', 'figure_four_stretch', 'childs_pose'].map(id => h(id, 1, 30, 5)) };
const SUN: PDay = { title: 'Sun flow', blocks: [c(4, 5, [['mountain_pose', '10'], ['forward_fold', '10'], ['low_lunge', '10'], ['plank', '10'], ['cobra', '10'], ['downward_dog', '30'], ['forward_fold', '10']])] };
const MOVING: PDay = { title: 'First steps', blocks: [h('march_in_place', 1, 120, 60), s('bodyweight_squat', 2, 8, 60), s('incline_push_up', 2, 8, 60), s('glute_bridge', 2, 10, 60), s('bird_dog', 2, 6, 60), s('calf_raise', 2, 10, 60), h('plank', 2, 15, 60)] };
const GENTLE: PDay = { title: 'Strength and balance', blocks: [h('march_in_place', 1, 60, 30), s('bodyweight_squat', 1, 5, 60), s('calf_raise', 1, 5, 60), s('incline_push_up', 3, 5, 60), s('biceps_curl', 3, 5, 60), s('side_leg_raise', 1, 5, 45), s('donkey_kick', 1, 5, 45), h('tree_pose', 3, 10, 30)] };
const PRESSUPS: PDay = { title: 'Push-ups, rows and legs', blocks: [s('push_up', 5, 8, 90), s('one_arm_row', 3, 10), s('bodyweight_squat', 3, 15, 60), h('plank', 2, 30, 45)] };

export const PROGRAMS: Program[] = [
  // ── film-role style ──
  { id: 'hero_circuit', name: 'Agile hero circuit', group: 'film', level: 'intermediate', place: 'dumbbells', hard: true, line: 'Five moves back to back with one pair of dumbbells',
    about: 'A whole-body circuit in the style a personal trainer described for an actor preparing for an acrobatic film role. Crawl, tap, lift, row and push, rest one minute, then repeat.', who: 'People who already do push-ups and dumbbell lifts with good form.',
    progress: 'Finished every round with good form? Add one round next time, up to the next version.', days: [HERO, HERO], week: [0, 3], rounds: { starter: 2, standard: 3, full: 4 }, scale: { starter: .5, standard: .75, full: 1 } },
  { id: 'hero_ladder', name: 'Bodyweight ladder', group: 'film', level: 'advanced', place: 'bar', hard: true, line: 'Pull-ups, dips, push-ups, sit-ups and squats, up and down',
    about: 'Round 1 is 1 pull-up, 2 dips, 3 push-ups, 4 sit-ups and 5 squats. Each round adds the same again until the top round, then you climb back down. An actor described this ladder in an interview about his film training.', who: 'Full is 1,500 repetitions. It is only for very well-trained people. Most people should stay with Starter for weeks.',
    progress: 'Finished the ladder and recovered well within two days? Move to the next version.', days: [LADDER, LADDER], week: [1, 4], peak: { starter: 3, standard: 5, full: 10 } },
  { id: 'shoulder_split', name: 'Broad shoulders split', group: 'film', level: 'intermediate', place: 'gym', line: 'A film-style push day, with pull and leg days to match',
    about: 'The push day follows what a trainer said about an action star\'s session: shoulders first, then chest and triceps, with one-minute rests. FormFlow added the pull and leg days, because those were not published.', who: 'People with some months of gym training.',
    progress: LOAD, week: [0, 2, 4], days: [
      { title: 'Push: shoulders first', blocks: [s('dumbbell_shoulder_press', 4, 10, 60), s('incline_dumbbell_press', 3, 12, 60), s('lateral_raise', 4, 12, 60), s('rear_delt_fly', 3, 15, 60), s('triceps_pushdown', 3, 12, 60)] },
      { title: 'Pull', blocks: [s('lat_pulldown', 4, 10, 90), s('seated_cable_row', 3, 10, 90), s('face_pull', 3, 15, 60), s('biceps_curl', 3, 12, 60), s('hammer_curl', 2, 12, 60)] },
      { title: 'Legs', blocks: [s('barbell_squat', 4, 8, 150), s('romanian_deadlift', 3, 10, 120), s('leg_press', 3, 12, 120), s('lying_leg_curl', 3, 12, 90), s('seated_calf_raise', 3, 15, 60)] }] },
  { id: 'power_hero', name: 'Power hero strength', group: 'film', level: 'intermediate', place: 'gym', line: 'Strong hips, push-ups and a first chin-up',
    about: 'Built around three things a trainer used to prepare an actress for a superhero role: hip strength, push-up strength and chin-ups. The moves that need special equipment were replaced, and FormFlow chose the days.', who: 'People who want to work towards their first full chin-up.',
    progress: 'Reach all reps, then add weight. For chin-ups, move from rows to slow lowering, then to full chin-ups.', week: [0, 3], days: [
      { title: 'Hips and push-ups', blocks: [s('barbell_hip_thrust', 3, 10, 120), s('kettlebell_deadlift', 3, 10, 120), s('push_up', 3, 8, 90), s('scapular_pull_up', 3, 8, 60), s('inverted_row', 3, 8, 90), h('plank', 2, 30, 45)] },
      { title: 'One leg and chin-ups', blocks: [s('single_leg_rdl', 3, 8, 90), s('step_up', 3, 10, 90), s('chin_up', 3, 5, 120), s('db_standing_press', 3, 8, 90), s('db_bent_row', 3, 10, 90), s('dead_bug', 2, 8, 45)] }] },
  { id: 'martial_artist', name: 'Martial artist strength', group: 'film', level: 'advanced', place: 'gym', line: 'Short lifts for the whole body, then a lot of abs',
    about: 'Two quick sets of each lift, then ab work, from the published training notes of a famous martial arts actor. One lift that is said to have hurt his back was replaced with a safer one.', who: 'People who can already lift a barbell from the floor well.',
    progress: LOAD, days: [FIGHTER, FIGHTER, FIGHTER], week: [1, 3, 5] },
  { id: 'superset_35', name: '35-minute supersets', group: 'film', level: 'intermediate', place: 'dumbbells', line: 'Two dumbbells and a bench, three pairs of moves',
    about: 'Pairs of exercises done back to back, with two minutes of rest after each pair. A well-known bodybuilder\'s newsletter shared this plan for busy people.', who: 'People with dumbbells and little time.',
    progress: LOAD, days: [SUPER, SUPER], week: [0, 3] },
  // ── classics ──
  { id: 'full_body_3', name: 'Full body, 3 days', group: 'classic', level: 'beginner', place: 'gym', line: 'The simplest way to start in a gym',
    about: 'Every main muscle in each session, three times a week. FormFlow built it from training guidelines.', who: 'Beginners, and anyone with three days.', progress: LOAD, week: [0, 2, 4], days: [
      { title: 'Full body A', blocks: [s('barbell_squat', 3, 8, 150), s('bench_press', 3, 8, 120), s('seated_cable_row', 3, 10), s('romanian_deadlift', 2, 10, 120), h('plank', 3, 30)] },
      { title: 'Full body B', blocks: [s('deadlift', 2, 5, 180), s('overhead_press', 3, 8, 120), s('lat_pulldown', 3, 10), s('lunge', 3, 10), h('side_plank', 2, 20)] },
      { title: 'Full body C', blocks: [s('leg_press', 3, 10, 120), s('incline_dumbbell_press', 3, 10), s('one_arm_row', 3, 10), s('barbell_hip_thrust', 3, 10), s('lateral_raise', 2, 12), s('dead_bug', 2, 8)] }] },
  { id: 'barbell_3x5', name: 'First barbell plan, 3×5', group: 'classic', level: 'beginner', place: 'gym', line: 'Squat, press and deadlift, three sets of five',
    about: 'A classic start for barbell training: squat every time, change between bench press and overhead press, and finish with one set of deadlifts. It is meant for the first weeks. It has no pulling or core work, so move to a fuller plan afterwards.', who: 'Beginners who can get their lifts checked by someone experienced.', progress: 'All reps done? Add 2.5 kg next time. Every second week, swap A and B so both presses get equal practice.', days: [THREE_A, THREE_B, THREE_A], week: [0, 2, 4] },
  { id: 'strength_5x5', name: 'Strength 5×5', group: 'classic', level: 'beginner', place: 'gym', line: 'Five sets of five on the big lifts',
    about: 'Two workouts with heavy basic lifts, taking turns through the week. A popular way to get strong with few exercises.', who: 'People who know the main barbell lifts.', progress: 'All 25 reps done? Add 2.5 kg next time. If not, repeat the weight. Every second week, swap A and B.', days: [FIVE_A, FIVE_B, FIVE_A], week: [0, 2, 4] },
  { id: 'upper_lower_4', name: 'Upper and lower, 4 days', group: 'classic', level: 'intermediate', place: 'gym', line: 'Two upper-body and two leg days',
    about: 'Each muscle twice a week with enough sets to grow. In one large app\'s records, this was the most used type of split.', who: 'People with four days and some gym experience.', progress: LOAD, week: [0, 1, 3, 4], days: [
      { title: 'Upper body 1', blocks: [s('bench_press', 4, 6, 150), s('bent_over_row', 4, 8, 120), s('overhead_press', 3, 8, 120), s('lat_pulldown', 3, 10), s('biceps_curl', 2, 12, 60), s('triceps_pushdown', 2, 12, 60)] },
      { title: 'Lower body 1', blocks: [s('barbell_squat', 4, 6, 180), s('romanian_deadlift', 3, 8, 120), s('leg_press', 3, 10, 120), s('lying_leg_curl', 3, 10), s('db_calf_raise', 3, 12, 60), h('plank', 3, 40)] },
      { title: 'Upper body 2', blocks: [s('incline_dumbbell_press', 3, 10, 120), s('lat_pulldown', 4, 10), s('seated_cable_row', 3, 10), s('pec_deck', 3, 12), s('lateral_raise', 3, 12, 60), s('face_pull', 2, 15, 60), s('hammer_curl', 2, 12, 60), s('triceps_extension', 2, 12, 60)] },
      { title: 'Lower body 2', blocks: [s('deadlift', 2, 5, 180), s('bulgarian_split_squat', 3, 10, 120), s('leg_extension', 3, 12), s('lying_leg_curl', 3, 10), s('seated_calf_raise', 3, 12, 60), s('cable_crunch', 3, 12, 60)] }] },
  { id: 'ppl_3', name: 'Push, pull, legs, 3 days', group: 'classic', level: 'intermediate', place: 'gym', line: 'One day each for pushing, pulling and legs',
    about: 'Easy to remember, but most muscles are trained only once a week. Two times a week works better, so see the 6-day version or Full body.', who: 'People who like one theme a day.', progress: LOAD, days: [PUSH_A, PULL_B, LEGS], week: [0, 2, 4] },
  { id: 'ppl_6', name: 'Push, pull, legs, 6 days', group: 'classic', level: 'intermediate', place: 'gym', line: 'A lot of training: each muscle twice a week',
    about: 'A popular community plan. Six sessions of 60 to 90 minutes, then one rest day.', who: 'People who know the main lifts and can really train six days.', progress: 'All reps done? Add 2.5 kg to the first lift. Missed three times in a row? Take off 10% and build up again.', days: [PULL_A, PUSH_A, LEGS, PULL_B, PUSH_B, LEGS], week: [0, 1, 2, 3, 4, 5] },
  { id: 'body_part_5', name: 'One body part a day', group: 'classic', level: 'intermediate', place: 'gym', line: 'Chest, back, legs, shoulders, arms',
    about: 'The old bodybuilding split. Each muscle gets a full session, but only once a week, which is less than guidelines advise.', who: 'People who enjoy long sessions for one area.', progress: LOAD, week: [0, 1, 2, 3, 4], days: [
      { title: 'Chest', blocks: [s('bench_press', 4, 8, 150), s('incline_dumbbell_press', 3, 10, 120), s('cable_crossover', 3, 12)] },
      { title: 'Back', blocks: [s('deadlift', 3, 5, 180), s('lat_pulldown', 4, 10), s('seated_cable_row', 3, 10), s('straight_arm_pulldown', 2, 12, 60)] },
      { title: 'Legs', blocks: [s('barbell_squat', 4, 8, 180), s('leg_press', 3, 10, 120), s('lying_leg_curl', 4, 10), s('seated_calf_raise', 4, 12, 60)] },
      { title: 'Shoulders', blocks: [s('overhead_press', 4, 8, 120), s('lateral_raise', 4, 12, 60), s('rear_delt_fly', 3, 12, 60), s('barbell_shrug', 3, 10, 60)] },
      { title: 'Arms and core', blocks: [s('barbell_curl', 3, 10), s('skull_crusher', 3, 10), s('hammer_curl', 3, 10, 60), s('triceps_pushdown', 3, 10, 60), s('hanging_knee_raise', 3, 10, 60)] }] },
  { id: 'bodyweight_basics', name: 'Bodyweight basics', group: 'classic', level: 'beginner', place: 'bar', line: 'Get strong with a pull-up bar and dip bars',
    about: 'Three pairs and a core trio, three days a week. Based on the free routine of a large online bodyweight community.', who: 'People who train at home or in a park.', progress: 'Three clean sets of 8? Go to a harder version of the move and start again at 5.', days: [BASICS, BASICS, BASICS], week: [0, 2, 4], rounds: { starter: 2, standard: 3, full: 3 } },
  // ── short ──
  { id: 'seven_minutes', name: '7-minute circuit', group: 'short', level: 'beginner', place: 'none', line: '12 moves, 30 seconds each, a chair and a wall',
    about: '30 seconds of work, 10 seconds to change. One round takes about 8 minutes. It was published in a sports medicine journal in 2013. It has no pulling exercise, so add rows on another day.', who: 'Busy people. Go slower if you are new.', progress: 'One round feels fine? Do two, then three.', days: [TIMED, TIMED, TIMED], week: [0, 2, 4], rounds: { starter: 1, standard: 2, full: 3 } },
  { id: 'intervals_20_10', name: '20/10 intervals', group: 'short', level: 'intermediate', place: 'none', line: 'Four hard minutes: 20 seconds on, 10 off',
    about: 'Short bursts with very short rests. Research on this timing used all-out cycling, so an easy pace will not give the same result.', who: 'People who already do some cardio.', progress: 'Go a little faster first. Then add a block.', days: [SPRINT, SPRINT], week: [1, 4], rounds: { starter: 1, standard: 2, full: 4 } },
  { id: 'five_ten_fifteen', name: '5-10-15 rounds', group: 'short', level: 'advanced', place: 'bar', hard: true, line: 'Pull-ups, push-ups and squats, round after round',
    about: '5 pull-ups, 10 push-ups and 15 squats make one round. A well-known gym test, with a fixed number of rounds here so you do not have to race.', who: 'People who can do 10 good pull-ups. Starter uses easier moves and fewer reps.', progress: 'Add one round each week.', days: [TRIPLE, TRIPLE], week: [2, 5], rounds: { starter: 5, standard: 8, full: 12 }, scale: { starter: .6, standard: 1, full: 1 } },
  // ── focus ──
  { id: 'core_10', name: '10-minute core', group: 'focus', level: 'beginner', place: 'none', line: 'A steady middle, on a mat', about: 'Five calm exercises that teach your trunk to stay still. Add it to other training.', who: 'Everyone.', progress: 'Add one rep or five seconds each time.', days: [CORE, CORE, CORE], week: [0, 2, 4] },
  { id: 'glutes_3', name: 'Glutes and legs, 3 days', group: 'focus', level: 'beginner', place: 'gym', line: 'Hips first, with some upper body', about: 'Hip thrusts, hinges and lunges through the week. Each day has one upper-body exercise for balance.', who: 'People who want stronger, rounder hips.', progress: LOAD, week: [0, 2, 4], days: [
      { title: 'Glutes A', blocks: [s('barbell_hip_thrust', 4, 10, 120), s('goblet_squat', 3, 10, 120), s('one_arm_row', 3, 10), s('hip_abduction_machine', 3, 15, 60)] },
      { title: 'Glutes B', blocks: [s('romanian_deadlift', 3, 10, 120), s('db_reverse_lunge', 3, 10), s('dumbbell_bench_press', 3, 10), s('cable_kickback', 3, 12, 60)] },
      { title: 'Glutes C', blocks: [s('barbell_glute_bridge', 3, 12, 90), s('step_up', 3, 10), s('lat_pulldown', 3, 10), s('clamshell', 2, 15, 45)] }] },
  { id: 'push_up_builder', name: 'Push-up builder', group: 'focus', level: 'beginner', place: 'dumbbells', line: 'More push-ups in six weeks, with rows for balance', about: 'Five sets of push-ups, plus rows and squats so your body stays balanced.', who: 'Anyone who can do a few push-ups, or knee push-ups.', progress: 'Start at about half of what you can do. Add one rep to every set each week.', days: [PRESSUPS, PRESSUPS, PRESSUPS], week: [0, 2, 4] },
  // ── gentle ──
  { id: 'get_moving', name: 'Get moving', group: 'gentle', level: 'beginner', place: 'none', line: 'For your first weeks, no equipment', about: 'Seven easy moves, three days a week. Add a walk on most days: 10 minutes at first, then 20, then 30.', who: 'People who have not exercised for a long time.', progress: 'If a week felt comfortable, add two reps. If not, repeat the week.', days: [MOVING, MOVING, MOVING], week: [0, 2, 4] },
  { id: 'strong_steady', name: 'Strong and steady', group: 'gentle', level: 'beginner', place: 'dumbbells', line: 'Easy strength and balance, near a chair', about: 'Slow, small moves based on public health advice for strength and balance. Use a stable chair without wheels, and stay near a wall. In tree pose, keep your toes on the floor and one hand on the wall.', who: 'Older adults and careful beginners.', progress: 'From 5 to 8 to 10 reps. Then add a second set.', days: [GENTLE, GENTLE], week: [1, 4] },
  { id: 'daily_stretch', name: 'Daily stretch', group: 'gentle', level: 'beginner', place: 'none', line: 'Nine stretches from neck to calves', about: 'Hold each stretch for 30 seconds. You should feel a mild pull, never pain.', who: 'Everyone, best when warm.', progress: 'Do it on more days, or go round twice.', days: [STRETCH, STRETCH, STRETCH, STRETCH, STRETCH], week: [0, 1, 2, 3, 4] },
  { id: 'sun_flow', name: 'Morning sun flow', group: 'gentle', level: 'beginner', place: 'none', line: 'A simple yoga flow to wake up', about: 'Seven poses that follow each other, inspired by the sun salutation. Breathe slowly and move from one to the next.', who: 'Beginners in yoga. Bend your knees in the folds.', progress: 'Add one round when it feels easy.', days: [SUN, SUN, SUN], week: [0, 2, 4], rounds: { starter: 2, standard: 4, full: 5 } },
];
