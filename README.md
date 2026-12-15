# Amigo secreto

Secret Santa draw for one organizer. No email, no accounts.

- `index.html`: the whole draw app (one file). Open it in a browser. This is the main way to use it.
- Default names and rules are in `defaults()` in `index.html`.

## Secret mode

The organizer does not see the result. The app sends each person a WhatsApp link.

- The link opens the Mapagino page `https://mapagino.com/amigo-secreto#v=...`.
  Its source is in the `mapagino` repo: `amigo-secreto.html`, `amigo_secreto.js`, `amigo_secreto_style.css`.
- The names are after `#`, so the server never gets them. The page has no links, no analytics,
  `noindex`, and `robots.txt` disallows it.
- The link format is `enc()` in `index.html` and `decodeSecret()` in `mapagino/amigo_secreto.js`.
  If you change one, change the other. `mapagino/tests/amigo_secreto.test.js` checks two links made by `enc()`.
- The "Dirección de la página de links" field defaults to that page. Change it only to test
  (for example `http://localhost:8080/amigo-secreto` with the Mapagino preview).
- An old link that opens `index.html#v=...` goes to the Mapagino page.

### Phone rule

- In secret mode every person needs a WhatsApp number (8 to 15 digits, with country code).
  In test mode, only the people marked "Prueba" need one.
- "Sortear" stays blocked until all those numbers are there. A red message names who has no number.
- After the draw, "Cambiar número" edits a number. The new link uses the new number.
  The number is also saved for the next draw.
- "Enviar" can be tapped again ("Reenviar") to send the link again.

## Android APK (not maintained)

The web app replaces the APK. `amigo-secreto.apk`, `android/` and `build.ps1` are old and
do not have the phone rule or the Mapagino link page.

The signing key (`ks.jks`) is not in this repo. `build.ps1` makes a new one if none exists.
Apps signed with a different key cannot update over an older install.
