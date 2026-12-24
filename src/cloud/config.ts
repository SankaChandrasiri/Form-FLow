// Which Firebase project the app talks to. Both values are filled in at build time (GitHub secrets, or a .env file on a computer).
// They name the project and are not passwords: firebase/firestore.rules is what keeps each person's data private.
// Without them the app has no login and keeps everything on the phone.
export const KEY = (process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '').trim();
export const PROJECT = (process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '').trim();
export const PRIVACY_URL = (process.env.EXPO_PUBLIC_PRIVACY_URL ?? '').trim();
/** only for tests: a stand-in server instead of Google's */
const TEST = (process.env.EXPO_PUBLIC_FIREBASE_TEST_HOST ?? '').trim();
export const cloudOn = !!(KEY && PROJECT);
export const HOSTS = TEST
  ? { auth: TEST + '/identitytoolkit.googleapis.com', token: TEST + '/securetoken.googleapis.com', db: TEST }
  : { auth: 'https://identitytoolkit.googleapis.com', token: 'https://securetoken.googleapis.com', db: 'https://firestore.googleapis.com' };
