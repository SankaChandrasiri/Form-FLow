// Finding exercises: every word must match the name, a muscle, the equipment or the category.
import { CATEGORY_LABEL, MUSCLE_NAMES, type Category, type Exercise, type MuscleId } from '../data/exercises';

export type Equip = 'none' | 'dumbbell' | 'barbell' | 'kettlebell' | 'machine' | 'bar';
export const EQUIP_LABEL: Record<Equip, string> = { none: 'No equipment', dumbbell: 'Dumbbells', barbell: 'Barbell', kettlebell: 'Kettlebell', machine: 'Cables & machines', bar: 'Bars & boxes' };
export const LEVEL_LABEL = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };

export function equipOf(e: Exercise): Equip {
  const s = e.equipment.toLowerCase();
  if (/barbell/.test(s)) return 'barbell';
  if (/kettlebell/.test(s) && !/dumbbell/.test(s)) return 'kettlebell';
  if (/dumbbell/.test(s)) return 'dumbbell';
  if (/cable|machine|leg press/.test(s)) return 'machine';
  if (/bar\b|bars|box|bench|parallette|rack|anchor|partner/.test(s)) return 'bar';
  return 'none';
}
export interface Query { q?: string; cat?: Category | 'all'; equip?: Equip | ''; muscles?: MuscleId[] }
const plain = (s: string) => s.toLowerCase().replace(/[-–]/g, ' ').replace(/[^a-z0-9 ]/g, '');
export function search(all: Exercise[], { q = '', cat = 'all', equip = '', muscles }: Query): Exercise[] {
  const words = plain(q).split(/\s+/).filter(Boolean);
  return all.filter(e => (cat === 'all' || e.category === cat) && (!equip || equipOf(e) === equip) && (!muscles || e.primary.some(m => muscles.includes(m))) &&
    (() => { const t = plain([e.name, e.equipment, CATEGORY_LABEL[e.category], ...e.primary.map(m => MUSCLE_NAMES[m])].join(' ')), u = t.replace(/ /g, ''); return words.every(w => t.includes(w) || u.includes(w)); })());
}
