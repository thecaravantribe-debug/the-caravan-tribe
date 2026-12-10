# The Android app

The Android app is the same code as the website, wrapped with [Capacitor](https://capacitorjs.com) (`web/android/`). Change the app once and both update.

## How it gets built

Every push to `main` that touches `web/` runs **Android app** on GitHub (`.github/workflows/android.yml`). It builds the APK and publishes it as a release. The newest one is always at:

`https://github.com/thecaravantribe-debug/the-caravan-tribe/releases/latest/download/caravan-tribe.apk`

The website shows a **Get the Android app** button with this link in the footer when it's opened in a browser on an Android phone.

## Installing on a phone

1. Open the link above in Chrome on the phone.
2. Tap the downloaded file. Android asks to allow installs from Chrome: allow it once.
3. Open **Caravan Tribe** from the home screen.

## Signing (do this once, before sharing the app)

Android only installs an update over an earlier version if both were signed with the same key. A signing key has been created for The Caravan Tribe and saved on the Mac, outside the project, in `Claude/caravan-tribe-signing/`:

- `caravan-tribe-release.jks`: the key itself
- `keystore-base64.txt`: the same key as text, for GitHub
- `password.txt`: its password

**Back these up somewhere safe (a password manager or encrypted drive).** If the key is lost, the app can never be updated on the Play Store under the same listing. Never put these files in the repository.

Then on GitHub: repo → Settings → Secrets and variables → Actions → **Secrets** tab → New repository secret, four times:

| Secret | Value |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | the whole contents of `keystore-base64.txt` |
| `ANDROID_KEYSTORE_PASSWORD` | contents of `password.txt` |
| `ANDROID_KEY_ALIAS` | `caravantribe` |
| `ANDROID_KEY_PASSWORD` | contents of `password.txt` (same password) |

Until these are added, the workflow builds a *test* APK signed with a throwaway key. Each test build needs the previous one uninstalled first.

Once they're added, each build produces a signed `caravan-tribe.apk` and a `caravan-tribe.aab` (the file the Play Store asks for).

## Play Store, later

1. Create a Google Play developer account (one-time fee, paid by the company).
2. Create the app with the package name `com.rawexpeditions.caravantribe`.
3. Upload `caravan-tribe.aab` from the latest release. Use the signing key above as the *upload key* and let Google manage the app signing key.
4. Play needs a privacy policy URL, screenshots, and the data-safety form (the app collects email, name, phone and city to run bookings).

## Working on it on the Mac

Needs Node 24, JDK 21 and a recent Android Studio. From `web/`:

```
npm install
npm run android        # builds, syncs and opens the project in Android Studio
```

Press Run in Android Studio to try it on a connected phone or an emulator.

## What's different inside the app

- The Android back button closes an open sheet, goes back a page, or leaves the app from Home.
- Status bar icons switch between light and dark to match the screen and the theme.
- Taps give a short vibration.
- WhatsApp, email and UPI links open the phone's apps.
- No offline caching layer (the website uses one; the app ships its files inside the APK).
