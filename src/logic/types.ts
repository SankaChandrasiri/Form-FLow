export type Level = 'beginner' | 'intermediate' | 'advanced';

export interface Profile {
  name: string;
  bodyweightKg: number;
  level: Level;
  age: number | null;
  /** which 3D figure demonstrates the exercises */
  figure?: 'male' | 'female';
  /** colour theme (src/theme.ts) */
  theme?: string;
  /** optional; only makes first upper- and lower-body weights lighter for women */
  sex?: 'female' | 'male';
  /** answers given to the plan maker */
  prefs?: Prefs;
}

export interface Prefs {
  place: 'gym' | 'home' | 'outdoor' | 'anywhere';
  gear: string[];
  goal: 'muscle' | 'strength' | 'fitness' | 'weight' | 'mobility';
  /** weekdays, 0 = Monday */
  days: number[];
  minutes: number;
  /** kinds of training the person likes */
  styles: string[];
  /** body areas to train more */
  focus: string[];
  /** sore areas to go easy on */
  sore: string[];
  /** no jumping, for a flat with neighbours below */
  quiet?: boolean;
  /** heaviest dumbbell or kettlebell available */
  maxKg?: number;
}

/** One exercise on one weekday of the weekly schedule (day: 0 = Monday … 6 = Sunday). */
export interface PlanItem {
  id: string;
  exerciseId: string;
  day: number;
  sets: number;
  reps?: number;
  holdSec?: number;
  weightKg?: number;
  /** target effort, RPE 1–10 */
  targetRpe?: number;
  notes?: string;
  /** reps for each set, when they differ (ladders) */
  repsList?: number[];
  /** seconds of rest after a set; inside a circuit: before the next exercise */
  rest?: number;
  /** items next to each other with the same value are one circuit: one set of each, then the next round */
  circuit?: string;
  /** seconds of rest after each round of a circuit */
  roundRest?: number;
  /** the ready-made program it came from (src/data/programs.ts) */
  program?: string;
}

export interface SetLog {
  weightKg?: number;
  reps?: number;
  holdSec?: number;
  /** effort the user felt, RPE 1–10 (10 = no reps left) */
  rpe?: number;
  done: boolean;
}

export interface ExerciseLog {
  id: string;
  exerciseId: string;
  /** YYYY-MM-DD */
  date: string;
  sets: SetLog[];
  /** a ladder or a timed set: not used to set the next goal */
  special?: 'ladder' | 'timed';
  /** the planned exercise, when it was swapped for this workout */
  planned?: string;
  target?: { reps?: number; holdSec?: number; weightKg?: number };
}

export type Action = 'start' | 'increase' | 'hold' | 'decrease' | 'deload' | 'harder';

export interface Suggestion {
  sets: number;
  reps?: number;
  holdSec?: number;
  weightKg?: number;
  targetRpe?: number;
  action: Action;
  /** one-line, plain-language reason shown to the user */
  reason: string;
  e1rm?: number;
  warning?: string;
}
