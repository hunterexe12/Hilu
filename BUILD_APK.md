# Building the Android APK — For Hilu Only ♡

This project includes a complete native **Android (Capacitor)** project in the `/android` folder so you can build an installable `.apk` for your Android phone or Android Emulator without losing any features (Google sign-in, encrypted cloud sync across devices, wallpapers, check-ins, calendar, insights, journal, PDF export, and offline caching all stay intact).

> **Note:** Cloud preview containers do not include the Android SDK / Java JDK, so the binary `.apk` must be compiled either in **GitHub Actions** (automatic, no software install needed) or in **Android Studio** on your computer.

---

## Option 1: Automatic APK Download via GitHub Actions (Easiest)

1. Sync/push this project to GitHub.
2. Open your GitHub repository → **Actions** tab → select **Build Android APK** → click **Run workflow**.
3. Wait ~2–3 minutes for the build to finish.
4. Scroll to **Artifacts** and download **`ForHiluOnly-debug-apk`** (`app-debug.apk`).
5. Drag and drop `app-debug.apk` onto your running Android Emulator, or copy it to your Android phone to install!

---

## Option 2: Build Locally in Android Studio (for Emulator Testing)

1. Install **Android Studio** (includes the Android SDK, JDK, and Emulator).
2. In your project folder, run:
   ```bash
   npm install
   npm run build
   npx cap sync android
   npx cap open android
   ```
3. In Android Studio, wait for Gradle sync to finish.
4. Select an Android Emulator device (or connect your phone with USB debugging) and click the green **Run ▶** button.
5. To export a standalone APK file: **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
   - Your APK will be saved at: `android/app/build/outputs/apk/debug/app-debug.apk`

---

## Keeping Google Sign-In Working on Your APK

When signing in with Google from an installed APK on another phone or emulator:
- Add your debug/release **SHA-1 fingerprint** in **Firebase Console → Project Settings → Your apps → Add Android app (`com.forhilu.only`)**.
- All of your cycles, symptoms, check-ins, journal entries, wallpapers, and theme settings live under your Google account in Firestore, so logging in on any new phone restores everything automatically.
