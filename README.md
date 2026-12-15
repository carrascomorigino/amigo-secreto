# Amigo secreto

Secret Santa draw for one organizer. Works offline. No email, no accounts.

- `index.html`: the whole web app (one file).
- `amigo-secreto.apk`: Android build (WebView wrapper, about 17 KB).
- `android/`: APK sources.
- `build.ps1`: builds and signs the APK (needs Android SDK build-tools 35 and a JDK).

Default names and rules are in `defaults()` in `index.html`.

The signing key (`ks.jks`) is not in this repo. `build.ps1` makes a new one if none exists.
Apps signed with a different key cannot update over an older install.
