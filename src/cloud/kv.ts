import AsyncStorage from '@react-native-async-storage/async-storage';
import type { KV } from './engine';
export const kv: KV = { get: k => AsyncStorage.getItem(k), set: (k, v) => AsyncStorage.setItem(k, v), del: k => AsyncStorage.removeItem(k) };
