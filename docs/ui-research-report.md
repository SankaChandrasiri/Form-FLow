# Fix mistakes, protect accounts, then publish

**FormFlow does not need a new design. It needs a way to correct mistakes, bigger workout buttons and a stronger login.** The code already has last-time numbers, an automatic rest timer, a weekly goal and a muscle heat map. The biggest gap is correction: a user cannot untick a wrong set or delete a wrong saved workout. The login screen is well built, but it stays hidden until Firebase is connected. It should also ask for a longer password and check the email address. For Google Play, the code already targets the required Android version. What remains is mostly outside the code: a Play account, Firebase, two web pages, a signing key and a closed test. **A new personal account needs at least 12 testers for 14 days in a row**, so plan for at least three to four weeks. Decide the app name before the first upload.

*How to read this report: "Code" means I read it in FormFlow's files on 31 December 2026. I did not run the app on a phone. "My judgement" means no source proves it. "Not verified" means the official page was not read.*

## The workout screen is fast, but mistakes are permanent

Leading apps agree most clearly on set logging. Hevy shows the previous result, fills in earlier values and starts the rest timer when a set is ticked ([Hevy](https://www.hevyapp.com/features/track-workouts/)). Boostcamp also shows last week's sets, reps and weight ([Garage Gym Reviews](https://www.garagegymreviews.com/boostcamp-review)). **FormFlow already does this.** It shows "Last time" for each set, fills in the values, logs with one button, and has −15, +15 and Skip on the rest timer (code).

The weak point is what happens after a wrong tap. I found three connected problems in the code:

- **A ticked set cannot be unticked.** You can change its numbers, but it stays "done".
- **"Finish" at the top right saves at once.** If one set is done, the workout ends with no question and no undo.
- **A saved workout cannot be edited or deleted.** The function exists (`removeLog`), but no screen uses it. The only choice is "Erase all".

This matters because wrong numbers also affect the next weight suggestion, the records and the heat map. Fix this first.

**Next, make the main buttons bigger.** In a study of 16 adults, walking raised touch errors from about 0.23 to 0.30. Larger targets reduced errors, and the authors suggest targets 20 to 40% larger for people who are moving ([Schildbach and Rukzio](https://www.uni-ulm.de/fileadmin/website_uni_ulm/iui.inst.100/institut/Papers/Prof_Rukzio/2010/SchildbachMobileHCI2010.pdf)). The largest size, 9.5 mm, is about 60 dp by my calculation. This is indirect evidence: the study is from 2010, used an old touch screen, and was not in a gym. In FormFlow, "Set done" is 52 high, the plus, minus and rest buttons are 48, and small buttons are 44 (code). I would use **60 to 64 for "Set done", plus, minus and Skip**, and at least 48 for everything else.

### What to change, in order

| Order | Change | FormFlow now (code) | Reason |
|---|---|---|---|
| 1 | Add "Undo" after a tick. Ask before Finish if sets are left. Let users edit or delete a saved workout | Missing | Protects data. My judgement |
| 2 | Enlarge workout buttons to 60–64 | 44 to 52 | Walking study above |
| 3 | Keep the screen on during a workout | No keep-awake code found | My judgement |
| 4 | Show a "Workout in progress" bar on every tab | Only Today has "Continue workout" | A Fitbod user complained about not moving freely during a workout ([App Store](https://apps.apple.com/app/id1041517543)) |
| 5 | Add a swap button in the workout: "Just today" or "All future sessions" | Swap button only in the plan maker | Boostcamp asks this ([Garage Gym Reviews](https://www.garagegymreviews.com/boostcamp-review)) |
| 6 | Add a records list. Put dates on the strength charts | Records appear only after a workout. Charts have no dates | The same Fitbod user could not easily find records |
| 7 | Show rest time in a phone notification | Missing | Hevy has lock-screen controls ([Hevy](https://www.hevyapp.com/features/live-activity/)) |
| 8 | Show plates per side for barbell sets | Missing | Boostcamp has this. Low priority |

Items 1 to 4 are small and belong in the first release. Items 5 to 8 can wait for an update during the closed test. That also helps you, because Google asks what you changed after testing.

Start the notification simply: exercise, set number and time left. Android 16 has a special progress notification for journeys that a user starts ([Android](https://developer.android.com/develop/ui/views/notifications/progress-centric?hl=en)). That page names rides, deliveries and navigation, not workouts. **Whether a workout qualifies is not verified.**

## Keep the calm design and the weekly goal

**The weekly goal is the right choice.** In a review of activity programmes, setting goals was among the most effective additions to self-tracking ([Vetrovsky et al.](https://doi.org/10.1136/bjsports-2021-105198)). In a strength-exercise experiment, about 66% continued when a streak was unbroken, but 58% did when it was broken ([INSEAD](https://knowledge.insead.edu/marketing/consumer-streaks-are-motivating-key-keeping-them-alive)). FormFlow already shows "2 of 3 workouts done this week" and has no daily streak. Keep it.

Do not add points or leaderboards now. Game features gave a moderate gain in activity, but it became small about 14 weeks after the programmes ended ([Mazeas et al.](https://doi.org/10.2196/26779)). None of these studies tested a strength-logging app like yours.

**The free heat map is a real strength.** Boostcamp keeps a similar map for paying users ([Garage Gym Reviews](https://www.garagegymreviews.com/boostcamp-review)). Show it early in your store pictures.

**Colours are mostly good.** I calculated the main text and button colours in all six themes. Every pair I checked is above 5:1, better than the 4.5:1 that Apple lists for normal text ([Apple](https://developer.apple.com/design/human-interface-guidelines/accessibility.md)). One weak place is the thin border around input boxes, at only about 1.3 to 1.6:1. Make it darker on the login screen. Also raise the smallest text: tab labels are 11.5 and field labels are 12.

The how-to slides already have a Skip button on every slide. I found no evidence for an ideal number of slides, so I would not change the six slides before testers comment.

## The login needs a longer password and an email check

**Keep email and password, and keep "Use without an account".** The current screen already has a Show button, password-manager support, a reset link, and an error that does not say which field was wrong (code). The app saves on the phone first and sends changes later. It also moves a guest's workouts into the new account (code).

I recommend five changes:

| Change | Now (code) | Why |
|---|---|---|
| Ask for 15 characters on new accounts, with no symbol rules | 8 characters | NIST asks for 15 when a password is the only protection ([NIST](https://pages.nist.gov/800-63-4/sp800-63b/authenticators)) |
| Refuse common passwords, "formflow" and the user's email name | No check | NIST also asks for a check against common and expected words |
| Send a verification email, but do not block training | Missing | With a mistyped email, password reset cannot work |
| Open "Create account" for guests who come from Profile | Opens "Welcome back" | A guest probably has no account yet. My judgement |
| After a guest's first saved workout, offer an account once | Missing | The user now has something worth saving. My judgement |

**Fifteen characters is US government guidance, not a Google Play rule.** Keeping 8 is allowed, but then it is your own choice to accept less protection for health data. If you choose 15, this text makes it easier: *"At least 15 characters. A few words together work well."* Change the app, `docs/ACCOUNTS.md` and the Firebase password setting together.

**Do not add Google sign-in to this release.** It needs a separate fingerprint for each signing key, including Google Play's own key. A missing one can make login fail in only some builds ([library guide](https://react-native-google-signin.github.io/docs/setting-up/get-config-file)). On iPhone, Apple would also require an equal privacy-friendly login option ([Apple](https://developer.apple.com/app-store/review/guidelines/)). Your own email login avoids both problems.

**The free Firebase plan is enough to start.** It includes 50,000 monthly login users and, each day, 50,000 database reads and 20,000 writes ([Firebase](https://firebase.google.com/pricing?hl=EN)). FormFlow writes one record per exercise. At six exercises per workout, that is about 3,300 workouts a day. **Daily limits on verification and reset emails are not verified.** Check [Firebase's limits page](https://firebase.google.com/docs/auth/limits) before you switch on verification emails.

## Google Play needs 14 days of testing before launch

**The Android version is already right.** Since 31 August 2026, new apps must target Android 16, called API 36 ([Google Play](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en)). FormFlow's installed packages set API 36 (code). No change is needed.

**The testing rule decides your timetable.** It applies to personal accounts made after 13 November 2023. When you apply, at least 12 people must each have been in the closed test for the last 14 days without a break. If someone leaves, their 14 days start again. Google usually answers within seven days, but it can ask for more testing ([Google Play](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en)). Invite 15 to 20 people, so a few can leave safely.

**The account type is not fully clear.** Google requires an organisation account for "health" apps. Its examples are medical and research apps, and it does not mention fitness ([Google Play](https://support.google.com/googleplay/android-developer/answer/13634885?hl=en)). The health form lists "Activity and Fitness" separately from "Medical" ([Google Play](https://support.google.com/googleplay/android-developer/answer/14738291?hl=en)). So a personal account is probably fine. Ask Play support before you pay.

### The steps in order

| Step | What to do | Who |
|---|---|---|
| 1 | Decide the name and the app ID, `lk.formflow.app`. The ID is permanent after the first upload | You |
| 2 | Ask Play support about the account type. Open the account and verify it | You |
| 3 | Create Firebase: email login on, database made, rules published | You, with help |
| 4 | Fill in both web pages and put them online | Help, then you check |
| 5 | Make the signing key. Save it in two private places | You |
| 6 | Add seven GitHub secrets: four for the key, plus `FIREBASE_API_KEY`, `FIREBASE_PROJECT_ID` and `PRIVACY_URL` | You |
| 7 | Build. The summary must say login is **on** and must not say "debug key" | GitHub |
| 8 | Create the app in Play Console. Check that the app ID shows as registered | You |
| 9 | Upload the AAB file to an internal test. Install it from Google Play. Test login, saving and account deletion | You |
| 10 | Finish the store listing and every App content form | You; answers are prepared |
| 11 | Run the closed test for 14 full days. Collect feedback and release one update | You and testers |
| 12 | Apply for production. After approval, promote the tested version | You |

Two details can cost you time. First, the key-making workflow stops if the GitHub repository is public. Your saved notes say it was made public in December, so make it private first or use `make-signing-key.sh`. Second, GitHub deletes the built files after 14 days. In step 12, promote the version that is already in Play Console, not a new file.

### What the forms need

Every app on a closed, open or production track needs the health form. Tick **"Activity and Fitness" only**. "Physical Therapy and Rehabilitation" is in the Medical group ([Google Play](https://support.google.com/googleplay/android-developer/answer/14738291?hl=en)). The description must say that the app is not a medical device and tell users to ask a health professional ([Google Play](https://support.google.com/googleplay/android-developer/answer/16679511?hl=en)). Your description already does this.

An app with accounts must let people delete the account in the app and on a web page. The privacy policy must be a public web page, not a PDF, and must also be linked or shown in the app ([Google Play policy](https://support.google.com/googleplay/android-developer/answer/18977446)). Reviewers need a working demo login ([Google Play](https://support.google.com/googleplay/android-developer/answer/10788890?hl=en)). Make a special test account, and never give them your own.

The pictures are ready. The 8 phone pictures and 6 tablet pictures meet Google's size rules ([Android](https://developer.android.com/google/play/requirements/screenshots-android-cli)). Upload the same 6 to both tablet sections. The icon also fits the 512 × 512 rule ([Google Play](https://support.google.com/googleplay/android-developer/answer/9866151?hl=en-GB)).

## Correct these files before you upload anything

The prepared documents are mostly right. These points need work:

| Place | Problem | Correction |
|---|---|---|
| `play-console-answers.txt`, line 54 | Says "aged 13 and over"; other lines say 16 | Change to 16 |
| Profile, first form and plan maker | The age box accepts 13. In the plan maker it has no lower limit | Use 16 in all three, to match the store answer |
| Privacy policy page | Gives two ages, 13 and 16 | Use one age: 16 |
| Both web pages | Name and email are empty. The policy also needs a date and the database region. The deletion page needs two Firebase values | Fill in every [ ] mark |
| Profile screen | The privacy link shows only when signed in | Show it to everyone |
| Build summary | Does not warn if `PRIVACY_URL` is missing | Add a warning. Without it, the app has no policy link |
| `release-checklist.txt` | Does not list `PRIVACY_URL`, the demo login or the app ID check | Add them |
| `release-checklist.txt`, line 26 | Says "20% first" | Probably not possible for a first release (not verified) |
| `store-listing.txt` | The 24 programs are under "PRIVATE" | Move them to the planning part |
| Store pictures | Made on 24 December, before the programs were added | Compare them with the app now |

**The name is still the biggest business risk.** FORMFLOW is listed as an active US trademark for form-building software ([Trademark Elite](https://www.trademarkelite.com/trademark/trademark-detail/98503953/FORMFLOW)). That does not prove you cannot use it, and it does not prove you can. Ask a trademark professional. Your checklist also has two other open items: a coach should check the exercise instructions, and the BodyParts3D owner should confirm the licence for the 3D body.

## What is still not verified

These points come from general knowledge or were not found. Check each one in Play Console or on the official page.

- **Play account:** the one-time US$25 fee, the ID documents needed, a check on a real Android phone, and Sri Lanka's place on the developer country list.
- **App file:** the rule for 16 KB memory pages, and whether FormFlow's file passes. No built file was available. After upload, look in "App bundle explorer".
- **Forms:** the exact current wording for data safety, content rating, target age and advertising ID. A form added after July 2026 is also possible.
- **Listing:** the current rules for the feature graphic, video and long description.
- **Firebase:** the setup steps in `docs/ACCOUNTS.md` were not compared with today's Firebase screens.
- **Real use:** login, saving and deletion were not tested with a real Firebase project. Button sizes come from code, not from a phone.
- **Other apps:** no app was opened. I found no good source for the screens of Nike Training Club, Apple Fitness or JEFIT.

## Conclusion

FormFlow's next improvement is trust, not decoration. People will forgive a missing plate calculator. They will not easily forgive a wrong workout they cannot remove, or an account they cannot recover.

Two tasks can run together. While Firebase and the Play account are set up, the first four workout changes and the login changes can be drawn as screenshots for your approval. Nothing in the app should change before you approve them. **The decisions I need from you are the final name, 15 or 8 password characters, and your yes to the new screens.**
