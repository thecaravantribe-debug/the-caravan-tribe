# iPhone

There are two ways to put The Caravan Tribe on an iPhone.

## 1. Now, free: add the website to the home screen

1. Open https://thecaravantribe-debug.github.io/the-caravan-tribe/ in **Safari**.
2. Tap the **Share** button, then **Add to Home Screen**, then **Add**.

It gets its own icon and opens full screen without the browser bars, like an app. Updates arrive automatically, because it's the live website. iPhone visitors see this tip in the site's footer.

## 2. Later: a real App Store app

The iOS project is ready in `web/ios/`, the same code as the website and the Android app. Unlike Android, Apple doesn't allow installing an app file directly, so a real iPhone app needs:

- **An Apple Developer Program membership** for the company (Raw Expeditions Pvt. Ltd.), US$99 a year. Enrol at developer.apple.com as an organisation; Apple asks for the company's D-U-N-S number (free to request).
- **Xcode** on a Mac (free from the Mac App Store).

Then, from `web/` on the Mac:

```
npm install
npm run build && npx cap sync ios
npx cap open ios        # opens the project in Xcode
```

In Xcode: choose the Raw Expeditions team under *Signing & Capabilities*, then **Product → Archive → Distribute App**. Testers install it through **TestFlight** (up to 10,000 people, no review needed for internal testers); the public gets it once Apple approves the App Store listing.

App Store review needs: a privacy policy URL, screenshots, a support URL, and sign-in that works for the reviewer (give them a test email account that can receive the code).

Once the developer account exists, builds can also run on GitHub's Mac machines, the same way the Android APK is built now.
