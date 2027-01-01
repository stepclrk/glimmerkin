# The Android app

Glimmerkin on Google Play: the whole game inside an Android app, package `io.flokr.glimmerkin`. It never talks to
glimmerkin.flokr.io or any other server; it has no INTERNET permission at all. Section 5 of
`GLIMMERKIN_MASTER_SPEC.md` ("The Google Play app") has the design.

## What is here

| Path | What it is |
| --- | --- |
| `app/src/main/java/io/flokr/glimmerkin/MainActivity.java` | The one screen: a WebView serving the game from the app, and the bridge (`window.GlimmerkinApp`) for the save copy, pictures and notes |
| `app/src/main/java/io/flokr/glimmerkin/Notes.java` | Notes from the nest as Android notifications, with the same rules as the website's service worker |
| `app/src/main/assets/fonts/` | Mystery Quest and Nunito, so the game never fetches them. SIL Open Font License 1.1 (`OFL.txt`), files from Fontsource |
| `app/src/main/res/` | Colours, the notes icon, and the backup rules (only `save.json` is backed up) |
| `page.sh` | Builds the game and copies it into `app/src/main/assets/index.html` with the typefaces swapped for the app's own. Ignored by git |
| `icons.mjs` | Draws the launcher icons from `server/src/install.ts`, the same code as the web icons. The `.png` files are ignored by git |
| `device-test.sh` | Installs the debug app on an emulator or phone and runs `test/android.mjs` against it |

Third-party code: none in the app itself. The build uses the Android Gradle plugin and the Gradle wrapper
(`gradle/wrapper/`, checked in CI to be Gradle's own), and CI's emulator job uses
[reactivecircus/android-emulator-runner](https://github.com/ReactiveCircus/android-emulator-runner) (Apache 2.0).
The two typefaces are the only files taken from elsewhere.

The game's side of the bridge is `src/app.js`. A change to the game needs nothing here: the next build picks it up.

## Building

Nobody needs Android tools on their own computer. GitHub Actions does the builds:

- **Every pull request** builds a debug app and an unsigned release bundle, runs Android lint, checks the package
  name, the target API level (36) and that the only permissions are the two for notes, then installs the debug app
  on an Android 15 emulator and plays it (the "Android app on a phone" job). The debug app is kept on the run's
  page for 7 days, so it can be put on a phone by hand.
- **A release** is built by hand: Actions, "Android release", "Run workflow", on `main`, with a version name such as
  `1.0.0`. It signs the bundle with the upload key and keeps `app-release.aab` on the run's page for 14 days. The
  version code is the run number, so it goes up with every release, as Google Play requires.

To build on a computer with the Android SDK and Java 17:

```sh
sh android/page.sh
(cd server && npm ci && npm run build) && node android/icons.mjs
cd android && ./gradlew assembleDebug        # app/build/outputs/apk/debug/app-debug.apk
```

## The upload key

Google Play signs the app people install with its own key (Play App Signing). You sign each upload with an
**upload key**, which proves the upload came from you. It is made once, and it is yours:

- It never goes in this repository (`.gitignore` refuses `*.p12`, `*.jks` and `*.keystore` here) and never on
  the game's server.
- It lives in two places: the repository's GitHub Actions secrets, which the release workflow reads, and your
  password manager, as the backup.
- If it is lost or leaks, Google Play support can reset it. That is why it is the upload key that sits in
  GitHub, not the key that signs the app on people's phones.

If you made one for the earlier Play work (November 2026), keep using it: nothing about it changes. Otherwise make
it on a Mac or Linux computer (on Windows, in Git Bash), in an empty folder:

```sh
openssl req -x509 -newkey rsa:4096 -sha256 -days 10000 -nodes -subj "/CN=Glimmerkin upload key" \
  -keyout key.pem -out cert.pem
openssl pkcs12 -export -name upload -inkey key.pem -in cert.pem -out glimmerkin-upload.p12
# It asks for a password twice. Make a long one and keep it in your password manager.
base64 < glimmerkin-upload.p12 | tr -d '\n' > glimmerkin-upload.base64.txt
rm key.pem cert.pem
```

Then, in the repository on GitHub, Settings, Secrets and variables, Actions, add two repository secrets:

| Name | Value |
| --- | --- |
| `UPLOAD_KEYSTORE_BASE64` | The contents of `glimmerkin-upload.base64.txt` |
| `UPLOAD_KEYSTORE_PASSWORD` | The password |

Put `glimmerkin-upload.p12` and its password in your password manager, then delete the two files from the folder.

## Google Play

- **Data safety:** no data collected, no data shared. The app has no INTERNET permission, and the save stays on the
  phone (and in the player's own Android backup).
- **Target audience** includes children, so the Families policy applies; the app has no adverts, no links out and
  no accounts.
- **Before production**, Google asks a new personal developer account for a closed test with at least 12 testers
  for 14 days. Give testers the app through the closed testing track.
- The app is paid, a one-off price, with no adverts and nothing to buy inside it.
