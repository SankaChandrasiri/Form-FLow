# Login and database

Each person can create an account with an email address and password, or with Google (Android). Their profile, plan and workouts are saved in **Cloud Firestore** (Google Firebase) under their own login. The app is ready for this; it needs a Firebase project that belongs to you.

## Set it up (about 15 minutes, free, no payment card)

1. Open **console.firebase.google.com** with the Google account you use for your apps → **Create a Firebase project** → name it `FormFlow`. Turn Google Analytics **off** (the privacy policy says the app has none).
2. **Authentication** → **Get started** → **Sign-in method** → **Email/Password** → switch on the first option → **Save**.
3. Still in Authentication → **Settings**: set the password policy to at least 10 characters (the app asks for 10 and refuses common passwords), and check that **Email enumeration protection** is on.
4. **Firestore Database** → **Create database** → Standard edition → location **asia-south1 (Mumbai)**, or another close to your users. The location cannot be changed later. Choose **production mode**.
5. Firestore → **Rules** → delete what is there, paste everything in `firebase/firestore.rules` → **Publish**. This step keeps people out of each other's data. Do not skip it, and never use "test mode".
6. Gear icon → **Project settings** → **Your apps** → the web icon `</>` → nickname `FormFlow` → **Register app**. From the code it shows, copy `apiKey` and `projectId`. (The web type is right for the phone app too: it uses Firebase's web addresses.)
7. GitHub → the repository → **Settings → Secrets and variables → Actions → New repository secret**. Add:

   | Secret | What to paste |
   |---|---|
   | `FIREBASE_API_KEY` | the `apiKey` value, without quotes |
   | `FIREBASE_PROJECT_ID` | the `projectId` value, without quotes |
   | `PRIVACY_URL` | the address of your privacy policy page, once it is online |

8. **Actions → Build Android app → Run workflow**. The summary should say **Login and database: on**.
9. Install the APK. Create an account, log a set, sign out, sign in again, and check that the set is there. Then make a second account and check that it starts empty.

**Simpler way:** instead of GitHub secrets, put the values in `firebase/project.json` (`apiKey`, `projectId`, `privacyUrl`). A secret with the same name wins over the file. GitHub may show a key alert for this file in a public repository; for a Firebase web key that is expected.

A new account gets an email with a link to confirm the address. People can train before they open it; Profile shows a reminder and can send it again.

The `apiKey` is not a password. It ends up inside every copy of the app and only says which project to talk to. The rules in step 5 protect the data.

## Google login (Android)
1. Firebase → **Authentication → Sign-in method → Add new provider → Google** → switch on, choose a support email → **Save**. Open Google there again → **Web SDK configuration** → copy the **Web client ID** (it ends in `.apps.googleusercontent.com`).
2. Project settings → **Your apps → Add app → Android** → package name `lk.formflow.app` → **Register app**. The `google-services.json` file is not needed.
3. In that Android app press **Add fingerprint** and add the SHA-1 of every key that signs the app:
   - the one in the GitHub build summary (your upload key, or the debug key while no signing key is set), for the APK you install yourself
   - **Google Play's own key**: after the first upload, Play Console shows it on the app signing page. Without it, Google login fails for everyone who installs from Google Play.
4. Put the Web client ID in the GitHub secret `GOOGLE_CLIENT_ID`, or in `googleClientId` in `firebase/project.json`. Build again; the summary says **Google login: on**.
5. Project settings → **Public-facing name**: `FormFlow`. People see this name in Google's window.

The Google button is hidden while step 4 is empty, and on iPhone. Google's window opens on the phone itself; the app never sees the Google password. If an address already has a confirmed FormFlow password, Firebase may ask that person to use the password.

## See the data
Firebase Console → Authentication lists the accounts; Firestore → `users` → an account's ID → `items` has the records: `profile`, `plan-…`, `log-…`. You can open everyone's records there, and they include health information, so give nobody else access to the project and look only when a user asks for help.

To delete someone who writes to you: first delete the `users/<their ID>` document **with its subcollection** in Firestore, then the account in Authentication.

## Limits of the free plan
Firestore's free quota is 1 GB in total, and 50,000 reads and 20,000 writes a day. Opening the app reads only what changed since last time, and ticking off a workout writes one record per exercise. When a day's quota is used up, phones keep working and send their changes later.

## How it works
- Changes are saved on the phone first, then sent. Without internet they wait and are sent later.
- Each plan item and each logged exercise is its own record, so two phones do not overwrite each other. If both change the same record, the last one wins.
- Someone who starts without an account and signs in later keeps their workouts. Their schedule is added only if the account has none.
- Signing out removes the account's data from the phone. The login key is kept in Android Keystore or the iPhone Keychain; the password is never stored.
- Deleting the account removes the records, then the login.
- On the claude.ai page there is no email login: each viewer's data is already private to their own Claude account.

Not included yet: Google login on iPhone. Apple's App Store rules then also ask for a privacy-friendly alternative such as Sign in with Apple.
