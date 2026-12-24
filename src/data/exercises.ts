// Exercise library. Cue sources: see docs/SOURCES.md.
// `verified: false` marks cues drafted from common coaching practice that still need a
// qualified coach's review before public release (the research could not source them).

import { LIBRARY } from './library.generated';
import { MORE } from './more.generated';

export type MuscleId =
  | 'chest' | 'frontDelt' | 'sideDelt' | 'rearDelt' | 'traps' | 'upperBack' | 'lats'
  | 'biceps' | 'triceps' | 'forearms' | 'abs' | 'obliques' | 'lowerBack'
  | 'glutes' | 'hipFlexors' | 'quads' | 'hamstrings' | 'adductors' | 'calves';

export const MUSCLE_NAMES: Record<MuscleId, string> = {
  chest: 'Chest (pectorals)', frontDelt: 'Front shoulders', sideDelt: 'Side shoulders', rearDelt: 'Rear shoulders',
  traps: 'Upper traps', upperBack: 'Upper back (rhomboids, mid-traps)', lats: 'Lats', biceps: 'Biceps',
  triceps: 'Triceps', forearms: 'Forearms', abs: 'Abs', obliques: 'Obliques', lowerBack: 'Lower back (erectors)',
  glutes: 'Glutes', hipFlexors: 'Hip flexors', quads: 'Quadriceps', hamstrings: 'Hamstrings',
  adductors: 'Adductors (inner thigh)', calves: 'Calves',
};

export type Category = 'warmup' | 'gym' | 'calisthenics' | 'yoga' | 'stretch';
/** weighted = kg × reps; reps = bodyweight reps; hold = seconds */
export type Mode = 'weighted' | 'reps' | 'hold';

export interface Exercise {
  id: string;
  name: string;
  category: Category;
  mode: Mode;
  equipment: string;
  primary: MuscleId[];
  secondary: MuscleId[];
  cues: string[];
  mistakes: string[];
  safety?: string;
  /** lower-body lifts progress in bigger steps */
  region?: 'upper' | 'lower' | 'full';
  perSide?: boolean;
  repRange?: [number, number];
  defaultSets: number;
  defaultReps?: number;
  defaultHold?: number;
  /** conservative beginner starting load as a fraction of body weight (app heuristic, not validated) */
  startRatio?: number;
  /** ratio above which an entered load is flagged as unusual (sanity check) */
  maxRatio?: number;
  harder?: string;
  easier?: string;
  verified: boolean;
  level?: 'beginner' | 'intermediate' | 'advanced';
}

const CATEGORY_LABEL_ORDER: Record<Category, 1> = { gym: 1, calisthenics: 1, yoga: 1, stretch: 1, warmup: 1 };
const RANGE_STRENGTH: [number, number] = [8, 12];

const CORE: Exercise[] = [
  // ─────────────── Gym ───────────────
  { id: 'barbell_squat', name: 'Barbell back squat', category: 'gym', mode: 'weighted', equipment: 'Barbell, rack', region: 'lower',
    primary: ['quads', 'glutes'], secondary: ['adductors', 'hamstrings', 'lowerBack', 'abs'],
    cues: ['Feet shoulder-width or a little wider, toes out about 15–30°', 'Brace and keep a neutral spine', 'Descend until the hip crease is at or below the knee', 'Hips and shoulders rise at the same rate'],
    mistakes: ['Knees caving in', 'Heels lifting', 'Lower back rounding at the bottom ("butt wink")', 'Hips shooting up first'],
    safety: 'Use a rack with safety bars set just below your bottom position.', repRange: RANGE_STRENGTH, defaultSets: 3, defaultReps: 10, startRatio: 0.4, maxRatio: 3, verified: true },
  { id: 'deadlift', name: 'Conventional deadlift', category: 'gym', mode: 'weighted', equipment: 'Barbell', region: 'lower',
    primary: ['glutes', 'hamstrings', 'lowerBack'], secondary: ['quads', 'lats', 'traps', 'forearms'],
    cues: ['Feet hip-width, bar over mid-foot', 'Grip just outside the knees; shoulders over or slightly ahead of the bar', 'Push the floor away and keep the bar close', 'Finish with hips and knees locked, no leaning back'],
    mistakes: ['Shoulders behind the bar at the start', 'Bar drifting forward', 'Jerking the bar off the floor', 'Hyperextending the lower back at lockout'],
    repRange: [5, 8], defaultSets: 3, defaultReps: 6, startRatio: 0.5, maxRatio: 3.5, verified: true },
  { id: 'bench_press', name: 'Barbell bench press', category: 'gym', mode: 'weighted', equipment: 'Barbell, bench', region: 'upper',
    primary: ['chest'], secondary: ['frontDelt', 'triceps'],
    cues: ['Shoulder blades pulled back and down', 'Grip slightly wider than shoulders', 'Lower to mid/lower chest with elbows about 45–75°', 'Press up and slightly back; head, upper back, glutes and both feet stay in contact'],
    mistakes: ['Elbows flared to 90°', 'Bouncing the bar off the chest', 'Glutes lifting off the bench'],
    safety: 'Use a spotter or safety arms for heavy sets.', repRange: RANGE_STRENGTH, defaultSets: 3, defaultReps: 10, startRatio: 0.35, maxRatio: 2.5, verified: true },
  { id: 'overhead_press', name: 'Standing overhead press', category: 'gym', mode: 'weighted', equipment: 'Barbell', region: 'upper',
    primary: ['frontDelt', 'sideDelt'], secondary: ['triceps', 'traps', 'abs'],
    cues: ['Feet hip-width, knees soft', 'Grip just outside the shoulders, bar on the collarbones', 'Press up and slightly back as the head moves through', 'Finish with the bar over mid-foot'],
    mistakes: ['Big lower-back arch', 'Pressing the bar around the head', 'Finishing in front of the feet'],
    repRange: RANGE_STRENGTH, defaultSets: 3, defaultReps: 8, startRatio: 0.25, maxRatio: 1.6, verified: true },
  { id: 'bent_over_row', name: 'Bent-over barbell row', category: 'gym', mode: 'weighted', equipment: 'Barbell', region: 'upper',
    primary: ['lats', 'upperBack'], secondary: ['rearDelt', 'biceps', 'lowerBack'],
    cues: ['Hinge until the torso is about 45–75° from vertical, spine neutral', 'Pull to the lower chest / upper belly', 'Drive the elbows past the torso and squeeze the shoulder blades'],
    mistakes: ['Swinging the torso', 'Rounding the lower back', 'Pulling toward the neck'],
    repRange: RANGE_STRENGTH, defaultSets: 3, defaultReps: 10, startRatio: 0.3, maxRatio: 2, verified: true },
  { id: 'biceps_curl', name: 'Dumbbell biceps curl', category: 'gym', mode: 'weighted', equipment: 'Dumbbells', region: 'upper',
    primary: ['biceps'], secondary: ['forearms'],
    cues: ['Elbows pinned at your sides', 'Curl through the full range', 'Lower slowly (about 2 s)'],
    mistakes: ['Swinging the torso', 'Elbows drifting forward'],
    repRange: RANGE_STRENGTH, defaultSets: 3, defaultReps: 10, startRatio: 0.08, maxRatio: 0.5, verified: false },
  { id: 'triceps_extension', name: 'Overhead triceps extension', category: 'gym', mode: 'weighted', equipment: 'Dumbbells', region: 'upper',
    primary: ['triceps'], secondary: ['abs'],
    cues: ['Upper arms stay still beside the head', 'Move only at the elbows', 'Keep the ribs down'],
    mistakes: ['Elbows flaring out', 'Arching the lower back'],
    repRange: RANGE_STRENGTH, defaultSets: 3, defaultReps: 10, startRatio: 0.06, maxRatio: 0.5, verified: false },
  { id: 'lateral_raise', name: 'Dumbbell lateral raise', category: 'gym', mode: 'weighted', equipment: 'Dumbbells', region: 'upper',
    primary: ['sideDelt'], secondary: ['traps', 'frontDelt'],
    cues: ['Slight bend in the elbows', 'Lead with the elbows to about shoulder height', 'Control the way down'],
    mistakes: ['Shrugging', 'Swinging the weights up', 'Going far above shoulder height with heavy weights'],
    repRange: [10, 15], defaultSets: 3, defaultReps: 12, startRatio: 0.04, maxRatio: 0.35, verified: false },
  { id: 'lunge', name: 'Dumbbell split lunge', category: 'gym', mode: 'weighted', equipment: 'Dumbbells (optional)', region: 'lower', perSide: true,
    primary: ['quads', 'glutes'], secondary: ['hamstrings', 'adductors', 'calves'],
    cues: ['Torso upright', 'Front knee tracks over the toes', 'Back knee drops toward the floor', 'Push through the front heel'],
    mistakes: ['Front knee caving in', 'Step too short, heel lifting', 'Torso pitching forward'],
    repRange: RANGE_STRENGTH, defaultSets: 3, defaultReps: 10, startRatio: 0.1, maxRatio: 1.2, verified: false },
  { id: 'leg_press', name: '45° leg press', category: 'gym', mode: 'weighted', equipment: 'Leg press machine', region: 'lower',
    primary: ['quads', 'glutes'], secondary: ['hamstrings', 'adductors'],
    cues: ['Feet flat, about shoulder-width', 'Lower until the knees are about 90°', 'Keep the pelvis on the pad', 'Do not snap the knees straight'],
    mistakes: ['Lower back rounding off the pad', 'Knees caving', 'Hard knee lockout'],
    repRange: RANGE_STRENGTH, defaultSets: 3, defaultReps: 10, startRatio: 0.8, maxRatio: 6, verified: false },
  { id: 'lat_pulldown', name: 'Lat pulldown', category: 'gym', mode: 'weighted', equipment: 'Cable machine', region: 'upper',
    primary: ['lats'], secondary: ['biceps', 'upperBack', 'rearDelt'],
    cues: ['Slight lean back', 'Pull the bar to the upper chest', 'Drive the elbows down and back', 'Control the return'],
    mistakes: ['Pulling behind the neck', 'Using momentum', 'Leaning far back'],
    repRange: RANGE_STRENGTH, defaultSets: 3, defaultReps: 10, startRatio: 0.35, maxRatio: 1.8, verified: false },

  // ─────────────── Calisthenics ───────────────
  { id: 'push_up', name: 'Push-up', category: 'calisthenics', mode: 'reps', equipment: 'No equipment', region: 'upper',
    primary: ['chest', 'triceps'], secondary: ['frontDelt', 'abs'],
    cues: ['Rigid line from head to heels', 'Hands about shoulder-width', 'Elbows about 45°', 'Chest close to the floor each rep'],
    mistakes: ['Hips sagging', 'Elbows flared wide', 'Half reps'],
    defaultSets: 3, defaultReps: 10, repRange: [8, 20], easier: 'Hands on a bench, or knees down', harder: 'Diamond push-up → archer push-up', verified: false },
  { id: 'pull_up', name: 'Pull-up', category: 'calisthenics', mode: 'reps', equipment: 'Pull-up bar', region: 'upper',
    primary: ['lats'], secondary: ['biceps', 'upperBack', 'abs'],
    cues: ['Start from a dead hang with shoulders engaged', 'Pull until the chin clears the bar', 'Lower under control'],
    mistakes: ['Kipping or swinging', 'Half reps'],
    defaultSets: 3, defaultReps: 5, repRange: [3, 12], easier: 'Band-assisted or slow negatives', harder: 'Weighted pull-up', verified: false },
  { id: 'dip', name: 'Parallel-bar dip', category: 'calisthenics', mode: 'reps', equipment: 'Dip bars', region: 'upper',
    primary: ['triceps', 'chest'], secondary: ['frontDelt'],
    cues: ['Lean slightly forward for chest, stay upright for triceps', 'Lower to about 90° at the elbow', 'Keep the shoulders down'],
    mistakes: ['Going too deep', 'Shrugging'],
    safety: 'Skip or limit depth if you have shoulder pain.', defaultSets: 3, defaultReps: 8, repRange: [5, 15], easier: 'Bench dip', harder: 'Weighted dip', verified: false },
  { id: 'plank', name: 'Forearm plank', category: 'calisthenics', mode: 'hold', equipment: 'Mat',
    primary: ['abs'], secondary: ['obliques', 'glutes', 'frontDelt'],
    cues: ['Elbows under the shoulders', 'Straight line head to heels', 'Brace the abs and squeeze the glutes', 'Keep breathing'],
    mistakes: ['Hips sagging or piked', 'Holding the breath'],
    defaultSets: 3, defaultHold: 30, harder: 'Long-lever plank or plank with arm reach', easier: 'Knees-down plank', verified: false },
  { id: 'bodyweight_squat', name: 'Bodyweight squat', category: 'calisthenics', mode: 'reps', equipment: 'No equipment', region: 'lower',
    primary: ['quads', 'glutes'], secondary: ['hamstrings', 'adductors'],
    cues: ['Same pattern as the barbell squat', 'Arms forward for balance', 'Heels stay down'],
    mistakes: ['Knees caving in', 'Heels lifting'],
    defaultSets: 3, defaultReps: 15, repRange: [10, 25], harder: 'Split squat → Bulgarian split squat → pistol progression', verified: false },
  { id: 'burpee', name: 'Burpee', category: 'calisthenics', mode: 'reps', equipment: 'No equipment', region: 'full',
    primary: ['quads', 'chest', 'glutes'], secondary: ['frontDelt', 'abs', 'triceps', 'calves'],
    cues: ['Squat and plant the hands', 'Jump or step back to a plank', 'Optional push-up', 'Return the feet and jump'],
    mistakes: ['Hips sagging in the plank', 'Landing stiff-legged'],
    defaultSets: 3, defaultReps: 8, repRange: [6, 15], easier: 'Step back instead of jumping', verified: false },
  { id: 'mountain_climber', name: 'Mountain climber', category: 'calisthenics', mode: 'hold', equipment: 'No equipment',
    primary: ['abs', 'hipFlexors'], secondary: ['frontDelt', 'quads'],
    cues: ['Hands under the shoulders', 'Hips level', 'Drive the knees to the chest alternately'],
    mistakes: ['Hips bouncing high', 'Shoulders drifting behind the hands'],
    defaultSets: 3, defaultHold: 30, verified: false },
  { id: 'glute_bridge', name: 'Glute bridge', category: 'calisthenics', mode: 'reps', equipment: 'Mat', region: 'lower',
    primary: ['glutes'], secondary: ['hamstrings', 'abs'],
    cues: ['Feet hip-width, close to the glutes', 'Drive through the heels', 'Ribs down; shoulders, hips and knees in line at the top'],
    mistakes: ['Over-arching the lower back', 'Pushing through the toes'],
    defaultSets: 3, defaultReps: 12, repRange: [10, 20], harder: 'Single-leg bridge → hip thrust', verified: false },
  { id: 'hanging_leg_raise', name: 'Hanging leg raise', category: 'calisthenics', mode: 'reps', equipment: 'Pull-up bar',
    primary: ['abs', 'hipFlexors'], secondary: ['obliques', 'forearms'],
    cues: ['Tilt the pelvis back and curl it up', 'No swinging', 'Lower slowly'],
    mistakes: ['Using momentum', 'Lifting only from the hips'],
    defaultSets: 3, defaultReps: 8, repRange: [6, 15], easier: 'Hanging knee raise', harder: 'Toes-to-bar', verified: false },

  // ─────────────── Yoga ───────────────
  { id: 'downward_dog', name: 'Downward-facing dog', category: 'yoga', mode: 'hold', equipment: 'Mat',
    primary: ['hamstrings', 'calves'], secondary: ['frontDelt', 'lats', 'triceps'],
    cues: ['Press the palms firmly; lift the forearms', 'Lengthen the spine; head in line with it', 'Bend the knees on entry and straighten slowly'],
    mistakes: ['Wrists and forearms sagging', 'Shoulders rolling in or dropping below the hands', 'Rounding or over-arching the lower back'],
    safety: 'Consult a professional if you have wrist, shoulder or back conditions.', defaultSets: 2, defaultHold: 30, verified: true },
  { id: 'warrior_2', name: 'Warrior II', category: 'yoga', mode: 'hold', equipment: 'Mat', perSide: true,
    primary: ['quads', 'glutes'], secondary: ['adductors', 'sideDelt'],
    cues: ['Front knee over the ankle, tracking toward the 2nd–3rd toe', 'Back foot turned in slightly', 'Arms level at shoulder height', 'Torso stacked over the pelvis; gaze over the front hand'],
    mistakes: ['Front knee collapsing inward', 'Leaning the torso over the front leg'],
    defaultSets: 2, defaultHold: 30, verified: false },
  { id: 'tree_pose', name: 'Tree pose', category: 'yoga', mode: 'hold', equipment: 'Mat', perSide: true,
    primary: ['glutes'], secondary: ['calves', 'abs', 'adductors'],
    cues: ['Foot on the inner calf or thigh, never on the knee', 'Hips level, standing leg active', 'Use a wall for balance if needed'],
    mistakes: ['Foot pressing on the knee joint', 'Hip hiking'],
    defaultSets: 2, defaultHold: 30, verified: false },
  { id: 'childs_pose', name: "Child's pose", category: 'yoga', mode: 'hold', equipment: 'Mat',
    primary: ['lowerBack'], secondary: ['lats', 'glutes'],
    cues: ['Hips toward the heels', 'Forehead down, arms long', 'Breathe into the back'],
    mistakes: ['Forcing the hips down'],
    safety: 'Take care with knee injuries; a cushion under the hips or chest helps.', defaultSets: 1, defaultHold: 45, verified: false },
  { id: 'cobra', name: 'Cobra', category: 'yoga', mode: 'hold', equipment: 'Mat',
    primary: ['lowerBack'], secondary: ['abs', 'chest'],
    cues: ['Hands under the shoulders, elbows hugged in', 'Lift through the chest; pubic bone and legs stay down', 'Shoulders away from the ears'],
    mistakes: ['Cranking the neck back', 'Pushing up to straight arms and compressing the lower back'],
    defaultSets: 2, defaultHold: 20, verified: false },
  { id: 'cat_cow', name: 'Cat–cow', category: 'yoga', mode: 'reps', equipment: 'Mat',
    primary: ['lowerBack', 'abs'], secondary: ['upperBack'],
    cues: ['Wrists under the shoulders, knees under the hips', 'Inhale into cow, exhale into cat', 'Move segment by segment with the breath'],
    mistakes: ['Moving only the neck', 'Rushing'],
    defaultSets: 1, defaultReps: 10, repRange: [6, 12], verified: false },

  // ─────────────── Stretching ───────────────
  { id: 'hamstring_stretch', name: 'Hamstring stretch (doorway)', category: 'stretch', mode: 'hold', equipment: 'Wall or door frame', perSide: true,
    primary: ['hamstrings'], secondary: ['calves'],
    cues: ['Lie beside a wall or door frame', 'Raise one leg and rest the heel on the wall', 'Gently straighten the knee until you feel tension'],
    mistakes: ['Bouncing', 'Stretching into pain'],
    defaultSets: 2, defaultHold: 30, verified: true },
  { id: 'quad_stretch', name: 'Standing quad stretch', category: 'stretch', mode: 'hold', equipment: 'Wall for support', perSide: true,
    primary: ['quads'], secondary: ['hipFlexors'],
    cues: ['Hold a wall for balance', 'Pull the heel toward the buttock', 'Keep the knees together and the abs braced'],
    mistakes: ['Knee drifting forward or out', 'Arching the back'],
    defaultSets: 2, defaultHold: 30, verified: true },
  { id: 'hip_flexor_stretch', name: 'Kneeling hip flexor stretch', category: 'stretch', mode: 'hold', equipment: 'Mat or towel', perSide: true,
    primary: ['hipFlexors'], secondary: ['quads'],
    cues: ['Kneel on one knee (towel underneath), other foot forward', 'Keep the back straight', 'Shift the weight forward'],
    mistakes: ['Arching the lower back', 'Front knee far past the toes'],
    defaultSets: 2, defaultHold: 30, verified: true },
  { id: 'chest_doorway_stretch', name: 'Chest doorway stretch', category: 'stretch', mode: 'hold', equipment: 'Doorway',
    primary: ['chest'], secondary: ['frontDelt'],
    cues: ['Forearms on the door frame, elbows at or slightly below shoulder height', 'Step through gently until you feel a stretch across the chest'],
    mistakes: ['Arching the lower back', 'Elbows too high'],
    defaultSets: 2, defaultHold: 30, verified: false },
  { id: 'shoulder_stretch', name: 'Cross-body shoulder stretch', category: 'stretch', mode: 'hold', equipment: 'No equipment', perSide: true,
    primary: ['rearDelt'], secondary: ['upperBack'],
    cues: ['Bring one arm across the chest', 'Hold it with the other arm above or below the elbow', 'Keep the shoulders down'],
    mistakes: ['Shrugging', 'Pulling on the elbow joint'],
    defaultSets: 2, defaultHold: 30, verified: true },
];

/** the first 31, then the researched library in library.generated.ts */
const SWINGS = new Set(['arm_circles', 'leg_swings']);
export const EXERCISES: Exercise[] = (Object.keys(CATEGORY_LABEL_ORDER) as Category[]).flatMap(c => [...CORE, ...LIBRARY, ...MORE].map(e => (SWINGS.has(e.id) ? { ...e, category: 'warmup' as const } : e)).filter(e => e.category === c));
const INDEX = new Map(EXERCISES.map(e => [e.id, e]));
export const byId = (id: string) => INDEX.get(id);

export const CATEGORY_LABEL: Record<Category, string> = { warmup: 'Warm-up', gym: 'Gym', calisthenics: 'Calisthenics', yoga: 'Yoga', stretch: 'Stretching' };
