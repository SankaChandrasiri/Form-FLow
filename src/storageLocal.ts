import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT, type State } from './logic/sync';
import type { Handlers, Where } from './storageTypes';

const KEY = 'formflow:v1';
export async function loadLocal(h: Handlers, where: Where) {
  let s: State = DEFAULT;
  try { const raw = await AsyncStorage.getItem(KEY); if (raw) s = { ...DEFAULT, ...JSON.parse(raw) }; } catch { /* missing or corrupt: start fresh */ }
  h.onState(s, where);
}
export const saveLocal = (s: State, h: Handlers) =>
  AsyncStorage.setItem(KEY, JSON.stringify(s)).then(() => h.onSaved(true), () => h.onSaved(false));
