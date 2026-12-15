const test = require("node:test");
const assert = require("node:assert/strict");
const { decodeSecret, tokenFromHash } = require("../ver/ver.js");

// Tokens made by enc() of amigo-secreto/index.html (Math.random fixed to 0.3).
// If this test fails, the two repos no longer use the same link format.
test("decodes links made by the draw app", () => {
  assert.deepEqual(decodeSecret("TQc7KKHAULTv5OL3WRui4tfPB2az"), {
    giver: "José Ñandú",
    receiver: "María",
    test: false,
  });
  assert.deepEqual(decodeSecret("TQw6OmgrFQMRj70"), {
    giver: "Ana",
    receiver: "Beto",
    test: true,
  });
});

test("rejects broken or strange tokens", () => {
  for (const bad of ["", "TQ", "AAAAAAAA", "a+b/c", "x".repeat(601), null, 42]) {
    assert.equal(decodeSecret(bad), null, String(bad));
  }
});

test("reads only the #v= form of the hash", () => {
  assert.equal(tokenFromHash("#v=TQw6OmgrFQMRj70"), "TQw6OmgrFQMRj70");
  assert.equal(tokenFromHash("#x=abc"), "");
  assert.equal(tokenFromHash("#v=abc&x=1"), "");
  assert.equal(tokenFromHash(""), "");
});

// Same XOR format as enc() in amigo-secreto/index.html, with a fixed key.
function enc(text, k = 77) {
  const u = new TextEncoder().encode(text);
  const o = [k, ...u.map((b, i) => b ^ ((k + i * 7) & 255))];
  return Buffer.from(o).toString("base64url");
}

test("strips bidi and control characters, caps name length", () => {
  assert.deepEqual(decodeSecret(enc("Ana\u202e\nBeto\u0007")), {
    giver: "Ana",
    receiver: "Beto",
    test: false,
  });
  assert.equal(decodeSecret(enc("A".repeat(61) + "\nBeto")), null);
  assert.equal(decodeSecret(enc("\u202e\nBeto")), null);
});

// ---------- #p= links (PIN, PBKDF2 + AES-GCM) ----------
const {
  pinTokenFromHash,
  pinFromHash,
  normalizePin,
  pinTokenOk,
  decryptSecret,
} = require("../ver/ver.js");

// Tokens made by encPin() of amigo-secreto/index.html (its real code, run in Node).
// If this test fails, the two repos no longer use the same #p= format.
const PIN_LINK =
  "AQ1UrKdAjND1BXy9XY0a4gBDH5WLXaALx610xIHzZ1d1ceF56xf8_QLpX1MZpERybNFLAg3S8AuS1wMDGKN5PhfFBD0AYh3WUH-7nqT6CpfmwJHxnzlqp7t4VIioB63CYLnCmBuRkKrqr1yNUMWYuXZ_MvqxyV-I70yGTg6Snr7tquDRpvBg4i6SxUWWCJnNOVAuPzKrUJ6VYQMcmppowHCpwu2YiDjL3uHiw18";
const PIN_TEST_LINK =
  "ATpChCaXb21HUk0oSAD3BAKhqhWfjEq9Kxuj0GQB0BH9duiabmrVC7ebd-Pt6n56o7W1u8k63C05KbIr4UAmhykrz553NrNuhrbJWXOf8RTn9FF0zbIXngXlA4UO2wNnmeV_x8ox520QEANUilVH2yYsSxReBB_AMnxDWv6LFLMpPyD47wYN4yp98Hlnx7MvEFCRLm0EZrkcwV9tnx-AF8zJdfOH0e0Et-aY-Kk";
// PIN HJKM23: A gives to B (shortest names), Gino to Sandra, Sandra to Gino.
const PIN_SHORT =
  "AefSw1bzr7AFukwN4lGETAtZ9iSHpTGMdlZtcNB49cadTB9IIJncqNlgD5hJARhadXxRllcAqzDo-DamMU-XPiIlHQBdSupVMToUEPu0lCz9JyrbEBT3l42WKZt25vjghahEZj699sEFCzKHGAD_EqTDvhlXdIH5b0EOV_XG4JQsbx-r8wtax5DU8GXakMs1uNvEICYOSwnCiVKUvijyaaNVfQ12GnLvPI_v2Mc";
const PIN_GINO =
  "AReO14MF3IFM869YXvSF6MW7GtVNrxu9n-Fpi8gL1Qy75KYfzEcEX6NbxdoZeDoLAkbwJHTKFPZPCHN6RYSuzXVZLK61JerWWel1xV_glD3V2OwnbwXV67Bc9ljXQU7AszrOrge6Mh88axqVPmDXhqGWaSsOk8Hu4Byoe41x7YhTWEEFAKCz6qYWSJL-dZBp25CgIglL0REPz9QjEohgajsbKMkcFhHOG1ohu80";
const PIN_SANDRA =
  "AeMnxLr_NqY3aC2H4gkvp4m5c36a-o29X_uOJIVvPBnTmmdvsYG4JcN_WYh_YZB9tUq2CBBSojeqf5MuTzo8D_5gk5XZ-4eGTQrJpzfOtgJgrnvfP6lIvStnkv6nGsDi2K46FSAleTQTkTSTnqwKNXaAHZgdJ7Drc4Jy45YEo4HHS26olHC3wdXw-g3rn3V9RIzKUzSOJwQIjKQA6oDTdS13qsnNH8PEAZPSqv8";

test("PIN links made by the draw app open with the right PIN", async () => {
  assert.deepEqual(await decryptSecret(PIN_LINK, "K7M4QP"), {
    ok: true,
    secret: { giver: "José Ñandú", receiver: "María", test: false },
  });
  assert.deepEqual(await decryptSecret(PIN_TEST_LINK, "zz2-3ab "), {
    ok: true,
    secret: { giver: "Ana", receiver: "Beto", test: true },
  });
});

// Version 2 token (no padding, short) made by encPin() of index.html, PIN K7M4QP.
const PIN_V2 = "ApAodBpIQ1ZSI4CQiHITxhokuZE6271Lez2s4YhiBP4mE3SXkHwv2XrXWAtHdfK44IEOrQpB1yy_v5P4vc9LPWI";

test("version 2 links are short and open with the right PIN", async () => {
  assert.ok(PIN_V2.length < 100);
  assert.equal(pinTokenOk(PIN_V2), true);
  assert.deepEqual(await decryptSecret(PIN_V2, "K7M4QP"), {
    ok: true,
    secret: { giver: "José Ñandú", receiver: "María", test: false },
  });
  assert.deepEqual(await decryptSecret(PIN_V2, "K7M4QR"), { ok: false, error: "pin" });
  assert.equal(pinTokenOk(PIN_V2.slice(0, 60)), false);
  assert.equal(pinTokenOk(PIN_V2.slice(0, 20)), false);
});

test("padding: every link has the same length, short names open too", async () => {
  const lengths = new Set([PIN_LINK, PIN_TEST_LINK, PIN_SHORT, PIN_GINO, PIN_SANDRA].map((t) => t.length));
  assert.equal(lengths.size, 1);
  assert.deepEqual(await decryptSecret(PIN_SHORT, "HJKM23"), {
    ok: true,
    secret: { giver: "A", receiver: "B", test: false },
  });
  assert.equal((await decryptSecret(PIN_GINO, "HJKM23")).secret.receiver, "Sandra");
  assert.equal((await decryptSecret(PIN_SANDRA, "HJKM23")).secret.receiver, "Gino");
});

test("a wrong PIN does not open the link", async () => {
  // A valid PIN shape, so AES-GCM itself refuses it.
  assert.deepEqual(await decryptSecret(PIN_LINK, "K7M4QR"), { ok: false, error: "pin" });
  assert.deepEqual(await decryptSecret(PIN_SHORT, "K7M4QP"), { ok: false, error: "pin" });
  assert.deepEqual(await decryptSecret(PIN_LINK, "123"), { ok: false, error: "pin" });
});

test("a changed PIN link is refused", async () => {
  const bytes = Buffer.from(PIN_LINK, "base64url");
  bytes[40] ^= 1; // one bit of the ciphertext
  assert.deepEqual(await decryptSecret(bytes.toString("base64url"), "K7M4QP"), {
    ok: false,
    error: "pin",
  });
  for (const at of [1, 20]) {
    // one bit of the salt, one bit of the IV
    const b = Buffer.from(PIN_LINK, "base64url");
    b[at] ^= 1;
    assert.deepEqual(await decryptSecret(b.toString("base64url"), "K7M4QP"), { ok: false, error: "pin" });
  }
  const version = Buffer.from(PIN_LINK, "base64url");
  version[0] = 3; // unknown version
  assert.equal(pinTokenOk(version.toString("base64url")), false);
  assert.deepEqual(await decryptSecret(version.toString("base64url"), "K7M4QP"), {
    ok: false,
    error: "link",
  });
  assert.equal(pinTokenOk(PIN_LINK.slice(0, 40)), false);
  assert.equal(pinTokenOk(PIN_LINK), true);
});

test("the PIN token is not readable without the PIN", () => {
  // The names must not be in the link, not even through the old XOR decoder.
  const text = Buffer.from(PIN_LINK, "base64url").toString("latin1");
  assert.ok(!text.includes("Mar"));
  assert.equal(decodeSecret(PIN_LINK), null);
});

test("normalizes what the person types as the PIN", () => {
  assert.equal(normalizePin("k7m 4qp"), "K7M4QP");
  assert.equal(normalizePin("K7M-4QP"), "K7M4QP");
  assert.equal(normalizePin("K7M4Q0"), ""); // 0 is not in the alphabet
  assert.equal(normalizePin("K7M4Q"), "");
  assert.equal(normalizePin(null), "");
});

test("reads only the #p= form for PIN links, #v= stays separate", () => {
  assert.equal(pinTokenFromHash("#p=" + PIN_LINK), PIN_LINK);
  assert.equal(pinTokenFromHash("#v=TQw6OmgrFQMRj70"), "");
  assert.equal(tokenFromHash("#p=" + PIN_LINK), "");
  assert.equal(pinTokenFromHash("#p=abc&x=1"), "");
});

test("reads the PIN that is inside the link (#p=token&k=PIN)", async () => {
  const hash = "#p=" + PIN_LINK + "&k=K7M4QP";
  assert.equal(pinTokenFromHash(hash), PIN_LINK);
  assert.equal(pinFromHash(hash), "K7M4QP");
  assert.equal(pinFromHash(("#p=" + PIN_LINK + "&k=k7m4qp")), "K7M4QP");
  assert.equal(pinFromHash("#p=" + PIN_LINK), ""); // old link: no PIN inside
  assert.equal(pinFromHash("#p=" + PIN_LINK + "&k=K7M4Q0"), ""); // 0 is not in the alphabet
  assert.equal(pinFromHash("#p=" + PIN_LINK + "&k=K7M4Q"), ""); // too short
  assert.equal(pinTokenFromHash("#p=" + PIN_LINK + "&k=K7M4Q"), ""); // bad hash is refused
  assert.equal(tokenFromHash(hash), "");
  // The PIN of the link opens the link.
  assert.equal((await decryptSecret(pinTokenFromHash(hash), pinFromHash(hash))).ok, true);
});

test("takes the PIN out of the whole pasted WhatsApp message", () => {
  // Same text as pinUrl() in amigo-secreto/index.html.
  assert.equal(
    normalizePin("🧪 PRUEBA · 🔑 PIN de tu amigo secreto: U6H79M\nEscríbelo en la página del link."),
    "U6H79M"
  );
  assert.equal(normalizePin("🔑 PIN de tu amigo secreto: k7m4qp"), "K7M4QP");
  assert.equal(normalizePin("Hola PRUEBA"), "");
});
