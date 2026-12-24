// The login key goes in the phone's protected storage (Android Keystore, iPhone Keychain).
import * as S from 'expo-secure-store';
import type { KV } from './engine';
export const secret: KV = { get: k => S.getItemAsync(k), set: (k, v) => S.setItemAsync(k, v), del: k => S.deleteItemAsync(k) };
