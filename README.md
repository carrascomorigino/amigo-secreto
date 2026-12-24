# Amigo secreto

Secret Santa draw for one organizer. No accounts. Email only to save the draw for wish lists (optional).

- `index.html`: the page (Mapagino header and footer). `src/`: logic and screen (see "Code map"). `app.css`: the look.
- `shell/`: copy of the Mapagino demo shell (`shell/` in the repo `carrascomorigino.github.io`), plus `logotipo-navidad.png`.
- Default names and rules are in `defaults()` in `src/state.js`. Secret mode and test mode start ON.
- Tests: `node --test tests/app.test.js tests/ver.test.js` (Node 22.12 or newer: the tests `require()` ES modules).

## Code map

The app is plain JavaScript in ES modules (`<script type="module">`). No build step.
`index.html` loads `src/main.js`. Each file says what it does in its first comment.

| Folder / file | What it holds | DOM? |
|---|---|---|
| `src/main.js` | Start: Christmas logo, old-link redirect, first render. | yes |
| `src/config.js` | Fixed addresses (link page, app, API) and localStorage keys. | no |
| `src/state.js` | The app state, `defaults()`, `save()`, `load()`. Replace the whole state only with `setState()`. | localStorage |
| `src/core/` | Pure logic: `draw.js` (draw and why it fails), `phone.js`, `share-link.js` (`#s=`), `people.js`, `xmas.js`. `index.js` collects them for the tests. | no |
| `src/secret/` | `crypto.js` (PIN and encryption), `links.js` (one link per person, WhatsApp URL). | WebCrypto |
| `src/api/cloud.js` | Calls to the wish-list API. | fetch |
| `src/ui/` | Screens and sheets. `render.js` picks the screen. `setup-view.js`, `open-draw-view.js`, `secret-view.js` are the screens. `*-sheet(s).js` are the dialogs. `dom.js` has small helpers. | yes |

Rules:
- Put new pure logic in `src/core/` and test it in `tests/app.test.js`.
- Code in `src/core/` never touches `document`, `window` or `localStorage`.
- Only `src/main.js` starts the app. Other files declare functions and values only.

## Publish on demos.mapagino.com

Copy `index.html`, all of `src/`, `app.css`, `shell/` and `ver/` to `amigo-secreto/` in the repo `carrascomorigino.github.io`.
In the copy of `index.html`, keep the `noindex` line and the comment under the `referrer` line.
The hub page (`index.html` there) has a card for the app under "Otras herramientas".

## Phone with country code

- Each phone has a country list (default Perú, +51) and a field for the local number. "Otro país" takes the full number.
- The app saves the full number (`+51 987654321`). Old saved numbers already have a code: the app finds it in the list.

## Share the setup

- "Compartir configuración" makes a link `index.html#s=<token>`: names, rules, phones (optional), "Prueba" marks and the two modes.
- It never has a draw result, PINs, links or the link-page address (a false address could steal the PINs).
- The app reads the link as untrusted data, asks before it replaces the list, then removes it from the address bar.

## Draw that cannot work

- The app checks the rules with a maximum matching (each giver with one receiver).
- If no draw is possible, it names the group of people with too few receivers, and the rules that cause it.
- Each rule that fixes the problem alone has a "Quitar" button. In test mode it also says to mark one more person.

## Christmas logo

- From 1 to 25 December (both included, by the date of the device), the header shows `logotipo-navidad.png`.

## Secret mode

The organizer does not see the result. The app sends each person 1 WhatsApp message with a link.
The PIN is inside the link: `#p=<token>&k=<PIN>`.

- The link opens the page in this repo: `ver/` (`index.html`, `ver.js`, `ver.css`, `tokens.css`, `fonts/`).
  It is served at `https://demos.mapagino.com/amigo-secreto/ver/#p=<token>&k=<PIN>`.
  `demos.mapagino.com` is GitHub Pages from the repo `carrascomorigino.github.io`: copy `ver/` to its `amigo-secreto/ver/`.
- The page reads the PIN from the link and opens the names by itself. If the PIN is wrong or
  missing (old links), the page asks for it.
- The names are after `#`, so the server never gets them. The page has only links to mapagino.com (header and footer), no analytics,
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
- Link format: `encPin()` in `src/secret/crypto.js` and `decryptSecret()` in `ver/ver.js`.
  If you change one, change the other. `tests/ver.test.js` checks (run `node --test tests/ver.test.js`) links made by `encPin()`.
- Limit: the PIN is in the link, so anyone who has the link opens it. Only the sender and the
  receiver see it. It does not protect against someone who reads that chat or holds the unlocked phone.
  The organizer can also read the PINs in this browser: do not open the saved draw.
- WebCrypto needs a secure page: `https://` or `localhost`. The app uses ES modules, so it does not open from a local file (`file://`): serve the folder. On other pages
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

## Wish lists (API)

The API lives in the PRIVATE repo `amigo-secreto-api` (Cloudflare Worker + Upstash Redis + Resend).
Its plan and threat model are there too. Live: `https://amigo-api.carrascomori-ginoluis.workers.dev`.

- After the draw, "Guardar sorteo" sends names, phones and SHA-256 of each link token to the API.
  Never the token, the PIN or who gives to whom. The first save gives this browser a key (localStorage `amigo-secreto-api`).
  On a new device, the API emails a 6-digit code.
- The `ver/` page shows "Tu lista de deseos" (3 boxes, 80 letters, no links) and, next to the friend's name,
  the friend's wishes. The page finds them by SHA-256(drawId + name), so the server never learns the pairs.
- "Ver quién puso su lista" shows how many wishes each person sent, not the text.
- The API address is in `API_URL` (`src/config.js`, `ver/ver.js`) and in the CSP `connect-src` of `index.html` and `ver/index.html`.
- When the API answers `app_limit` (daily or storage limit), both pages say that the app reached its limit. The secret still opens.
- If the wishes do not load, `ver/` hides the "Tu lista de deseos" form, so empty boxes cannot replace a saved list.
- `normName()` and `hasUrl()` in `ver/ver.js` must match the API. Its tests check this.
- Accepted risk: other demos on `demos.mapagino.com` share localStorage with this app.
