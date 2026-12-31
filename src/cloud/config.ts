import file from '../../firebase/project.json';
// Which Firebase project the app talks to. Both values are filled in at build time (GitHub secrets, or a .env file on a computer).
// They name the project and are not passwords: firebase/firestore.rules is what keeps each person's data private.
// Without them the app has no login and keeps everything on the phone.
/** GitHub secret or .env first, then firebase/project.json */
const or = (a: string | undefined, b: string) => (a?.trim() ? a : b);
export const KEY = or(process.env.EXPO_PUBLIC_FIREBASE_API_KEY, file.apiKey).trim();
export const PROJECT = or(process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID, file.projectId).trim();
export const PRIVACY_URL = or(process.env.EXPO_PUBLIC_PRIVACY_URL, file.privacyUrl).trim();
/** only for tests: a stand-in server instead of Google's */
export const TEST = (process.env.EXPO_PUBLIC_FIREBASE_TEST_HOST ?? '').trim();
/** the "Web client ID" of the Google login in Firebase; without it the Google button is not shown */
export const GOOGLE = or(process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID, file.googleClientId).trim();
export const cloudOn = !!(KEY && PROJECT);
export const HOSTS = TEST
  ? { auth: TEST + '/identitytoolkit.googleapis.com', token: TEST + '/securetoken.googleapis.com', db: TEST }
  : { auth: 'https://identitytoolkit.googleapis.com', token: 'https://securetoken.googleapis.com', db: 'https://firestore.googleapis.com' };
