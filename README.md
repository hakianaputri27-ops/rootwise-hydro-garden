# Grow School

An offline-first hydroponics learning app. Lessons, calculators, garden records, and settings are stored on the device.

## Run locally

Install Node.js and npm, then run:

```sh
npm install
npm run dev
```

## Prepare the Android Studio project

Install Android Studio and let it install any Android SDK components requested when the project opens. From the project folder, run:

```sh
npm install
npm run android:sync
npm run android:open
```

`android:sync` builds the statically rendered app and copies it into the Capacitor Android project. In Android Studio, wait for Gradle sync to finish; use **Build > Build APK(s)** for a local installable APK, or **Build > Generate Signed Bundle / APK** for a release build.

Run `npm run android:sync` again after changing the app before building in Android Studio. Garden records and learning progress remain on the device; use the in-app backup controls to move them between installations.
