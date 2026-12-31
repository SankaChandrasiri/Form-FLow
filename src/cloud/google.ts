// "Continue with Google": Android's own account picker (modules/google-login). It gives an ID token that Firebase checks.
// iPhone is left out for now: Apple then also asks for a second private login, such as Sign in with Apple.
import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';
import { CloudError } from './api';
import { GOOGLE, TEST } from './config';

const native = Platform.OS === 'android' ? requireOptionalNativeModule<{ signIn(webClientId: string): Promise<string> }>('GoogleLogin') : null;
export const googleOn = !!GOOGLE && !!(native || TEST);
export async function googleToken(): Promise<string> {
  // tests only: Google's Auth emulator accepts a plain description instead of a signed token
  if (TEST && !native) return (globalThis as any).fakeGoogle ?? JSON.stringify({ sub: 'g-asha', email: 'asha.google@example.com', email_verified: true });
  try { return await native!.signIn(GOOGLE); } catch (e) { throw new CloudError(String((e as { code?: string }).code ?? 'GOOGLE_FAILED').replace(/^ERR_/, '')); }
}
