# Amigo secreto

Secret Santa draw for one organizer. No email, no accounts.

- `index.html`: the whole draw app (one file). Open it in a browser. This is the main way to use it.
- Default names and rules are in `defaults()` in `index.html`.

## Secret mode

The organizer does not see the result. The app sends each person 1 WhatsApp message with a link.
The PIN is inside the link: `#p=<token>&k=<PIN>`.

- The link opens the page in this repo: `ver/` (`index.html`, `ver.js`, `ver.css`, `tokens.css`, `fonts/`).
  It is served at `https://demos.mapagino.com/amigo-secreto/ver/#p=<token>&k=<PIN>`.
  `demos.mapagino.com` is GitHub Pages from the repo `carrascomorigino.github.io`: copy `ver/` to its `amigo-secreto/ver/`.
- The page reads the PIN from the link and opens the names by itself. If the PIN is wrong or
  missing (old links), the page asks for it.
- The names are after `#`, so the server never gets them. The page has no links, no analytics,
  `noindex`, and `robots.txt` disallows it.

### PIN links

- The PIN really encrypts the names (WebCrypto: PBKDF2-SHA256, 600000 rounds, then AES-GCM 256).
  Without the PIN, a guess of all PINs costs hours of a strong graphics card for each link.
  That stops a casual look, not a determined attacker. Old `#v=` links were only XOR (anyone could read them).
- Links are short (about 130 characters). The token has no padding (version 2). Links of version 1
  (padded to 128 bytes, about 290 characters) still open. Names can have 60 letters at most.
- The link page address must start with `https://` (`http://localhost` is allowed for tests).
- The PIN has 6 characters from `ABCDEFGHJKMNPQRSTUVWXYZ23456789` (no 0, O, 1, I, L).
- The app makes the PIN and link of each person once, when you tap "Sortear". It saves them in
  this browser (localStorage). "Reenviar" sends the same link and PIN.
- Link format: `encPin()` in `index.html` and `decryptSecret()` in `ver/ver.js`.
  If you change one, change the other. `tests/ver.test.js` checks (run `node --test tests/ver.test.js`) links made by `encPin()`.
- Limit: the PIN is in the link, so anyone who has the link opens it. Only the sender and the
  receiver see it. It does not protect against someone who reads that chat or holds the unlocked phone.
  The organizer can also read the PINs in this browser: do not open the saved draw.
- WebCrypto needs a secure page: `https://`, `localhost` or a local file. On other pages
  "Sortear" stays blocked in secret mode and a red message says why.

### Old links

- Links already sent use `#v=`. The `ver/` page still opens them, without a PIN.
- Links on `https://mapagino.com/amigo-secreto` no longer open: that page left the Mapagino site.
- The app no longer makes `#v=` links. For a draw saved before this change, the app makes PIN links
  for the same result, so nobody gets two different names.
- An old link that opens `index.html#v=...` or `#p=...` goes to the `ver/` page.

### Test it locally

- The "Dirección de la página de links" field defaults to `https://demos.mapagino.com/amigo-secreto/ver/`. Change it only to test,
  for example `http://localhost:8090/ver/` when you serve this folder.
- Serve this folder on localhost (for example `python -m http.server 8090`), so WebCrypto works.

### Phone rule

- In secret mode every person needs a WhatsApp number (8 to 15 digits, with country code).
  In test mode, only the people marked "Prueba" need one.
- "Sortear" stays blocked until all those numbers are there. A red message names who has no number.
- After the draw, "Cambiar número" edits a number. The new link uses the new number.
  The number is also saved for the next draw.
- "Enviar" can be tapped again ("Reenviar") to send the link again.

## Android APK (not maintained)

The web app replaces the APK. `amigo-secreto.apk`, `android/` and `build.ps1` are old and
do not have the phone rule or the `ver/` link page.

The signing key (`ks.jks`) is not in this repo. `build.ps1` makes a new one if none exists.
Apps signed with a different key cannot update over an older install.
