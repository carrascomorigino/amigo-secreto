const test = require("node:test");
const assert = require("node:assert/strict");
const app = require("../src/core/index.js");

const P = (names, rules = []) => {
  const people = names.map((name) => ({ name, no: [] }));
  for (const [a, b, both] of rules) {
    people[a].no.push(b);
    if (both) people[b].no.push(a);
  }
  return people;
};

// ---------- why a draw is impossible ----------

test("2 test people with a rule between them: names both, one fix, no single-rule fix if both ways", () => {
  const one = app.diagnose(P(["Ana", "Beto"], [[0, 1]]));
  assert.deepEqual(one.stuck, [0]);
  assert.deepEqual(one.targets, []);
  assert.equal(one.rules.length, 1);
  assert.equal(one.rules[0].fix, true);

  const both = app.diagnose(P(["Ana", "Beto"], [[0, 1, true]]));
  assert.equal(both.rules.length, 1, "a two-way rule is one pair");
  assert.equal(both.rules[0].both, true);
  assert.equal(both.rules[0].fix, true, "removing the pair fixes it");
});

test("a group with too few receivers is found (Hall witness)", () => {
  // Ana, Beto and Caro may only give to Dani and Eva.
  const ppl = P(["Ana", "Beto", "Caro", "Dani", "Eva"], [
    [0, 1, true], [0, 2, true], [1, 2, true],
  ]);
  const d = app.diagnose(ppl);
  assert.deepEqual(d.stuck, [0, 1, 2]);
  assert.deepEqual(d.targets, [3, 4]);
  assert.equal(d.targets.length, d.stuck.length - 1);
  assert.ok(d.rules.length >= 1);
  for (const r of d.rules) {
    assert.ok(d.stuck.includes(r.g));
    assert.ok(!d.targets.includes(r.j));
    // every fix it claims really fixes the draw
    if (r.fix) {
      const cp = ppl.map((p, i) => ({
        name: p.name,
        no: p.no.filter((x) => !((i === r.g && x === r.j) || (r.both && i === r.j && x === r.g))),
      }));
      assert.ok(app.canDraw(cp));
    }
  }
});

test("a person nobody can give to is found", () => {
  // Everybody except Caro refuses Dani.
  const ppl = P(["Ana", "Beto", "Caro", "Dani"], [[0, 3], [1, 3], [2, 3]]);
  const d = app.diagnose(ppl);
  assert.ok(d, "impossible draw");
  assert.ok(d.rules.some((r) => r.fix));
});

test("possible draws give null and draw() finds a valid result", () => {
  const ppl = P(["Elena", "Luis", "Marta", "Carlos", "Sofia", "Pedro", "Lucia", "Diego"], [
    [0, 6, true], [1, 4, true], [2, 7, true],
  ]);
  assert.equal(app.diagnose(ppl), null);
  for (let k = 0; k < 50; k++) {
    const res = app.draw(ppl);
    assert.ok(res);
    assert.equal(new Set(res).size, ppl.length);
    res.forEach((r, i) => {
      assert.notEqual(r, i);
      assert.ok(!ppl[i].no.includes(r));
    });
  }
  assert.equal(app.draw(P(["Ana", "Beto"], [[0, 1]])), null);
});

test("random rule sets: diagnose and canDraw agree with brute force", () => {
  const perms = (n) => {
    const out = [];
    const rec = (a, used) => {
      if (a.length === n) return out.push(a.slice());
      for (let i = 0; i < n; i++) if (!used[i]) { used[i] = 1; a.push(i); rec(a, used); a.pop(); used[i] = 0; }
    };
    rec([], []);
    return out;
  };
  let seed = 7;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let t = 0; t < 300; t++) {
    const n = 2 + Math.floor(rnd() * 4);
    const ppl = P(Array.from({ length: n }, (_, i) => "P" + i));
    ppl.forEach((p, i) => { for (let j = 0; j < n; j++) if (j !== i && rnd() < 0.35) p.no.push(j); });
    const brute = perms(n).some((pm) => pm.every((r, i) => r !== i && !ppl[i].no.includes(r)));
    assert.equal(app.canDraw(ppl), brute);
    const d = app.diagnose(ppl);
    assert.equal(d === null, brute);
    if (d) assert.equal(d.targets.length, d.stuck.length - 1);
  }
});

// ---------- share link ----------

test("share link round trip keeps names, rules, phones, test marks and modes", () => {
  const st = {
    secret: true,
    test: false,
    base: "https://evil.example/",
    result: [1, 0],
    links: [{ pin: "ABCDEF", token: "x" }],
    people: [
      { name: "José Ñandú", no: [1], phone: "+51 987654321", t: true },
      { name: "María", no: [0] },
      { name: "Luz", no: [] },
    ],
  };
  const token = app.encodeSetup(st, true);
  assert.match(token, /^[A-Za-z0-9_-]+$/);
  const back = app.decodeSetup(token);
  assert.deepEqual(back, {
    secret: true,
    test: false,
    people: [
      { name: "José Ñandú", no: [1], phone: "+51 987654321", t: true },
      { name: "María", no: [0] },
      { name: "Luz", no: [] },
    ],
  });
  const text = Buffer.from(token, "base64url").toString();
  for (const bad of ["evil", "ABCDEF", "result", "links"]) assert.ok(!text.includes(bad), bad);
  assert.equal(app.decodeSetup(app.encodeSetup(st, false)).people[0].phone, undefined);
  assert.deepEqual(app.setupFromHash("#s=" + token), back);
  assert.equal(app.setupFromHash("#p=" + token), null);
});

test("share link is untrusted: bad data is cleaned or refused", () => {
  const enc = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  for (const bad of ["", "!!!", "AAAA", enc({ v: 2, p: [{ n: "A" }] }), enc({ v: 1, p: [] }), enc({ v: 1, p: "x" }),
    enc({ v: 1, p: Array.from({ length: 61 }, (_, i) => ({ n: "P" + i })) })]) {
    assert.equal(app.decodeSetup(bad), null, bad);
  }
  const s = app.decodeSetup(enc({
    v: 1,
    p: [
      { n: "Ana", x: [0, 1, 1, 9, -1, 1.5, "2"], f: "<script>" },
      { n: " ana " },
      { n: "Beto‮", x: [0], t: 1 },
      { n: "X".repeat(61) },
      { n: 42 },
      { n: "constructor" },
    ],
  }));
  assert.deepEqual(s.people, [
    { name: "Ana", no: [] }, // index 1 was the duplicate: dropped, so the rule to it goes too
    { name: "Beto", no: [0], t: true },
    { name: "constructor", no: [] },
  ]);
  assert.equal(s.secret, true);
  assert.equal(s.test, true);
});

// ---------- phone ----------

test("country code: Peru by default, saved numbers keep their own code", () => {
  assert.deepEqual(app.splitPhone(""), { cc: "51", local: "" });
  assert.deepEqual(app.splitPhone("+51 987 654 321"), { cc: "51", local: "987654321" });
  assert.deepEqual(app.splitPhone("595981123456"), { cc: "595", local: "981123456" });
  assert.deepEqual(app.splitPhone("+351912345678"), { cc: "351", local: "912345678" });
  assert.deepEqual(app.splitPhone("+34 612345678"), { cc: "34", local: "612345678" });
  assert.equal(app.splitPhone("+972 501234567").cc, "", "not in the list: Otro");
  assert.deepEqual(app.splitPhone("987654321"), { cc: "51", local: "987654321" }, "old number without code");
  assert.equal(app.joinPhone("51", "51987654321"), "+51 987654321", "code typed twice");
  assert.equal(app.joinPhone("51", "+51 987 654 321"), "+51 987654321");
  assert.equal(app.joinPhone("51", "987 654 321"), "+51 987654321");
  assert.equal(app.joinPhone("54", "011 1234 5678"), "+54 1112345678", "leading 0 removed");
  assert.equal(app.joinPhone("", "972501234567"), "+972501234567");
  assert.equal(app.joinPhone("51", ""), "");
  assert.ok(app.phoneOk(app.joinPhone("51", "987654321")));
  // a number already split and joined again stays the same
  for (const ph of ["+51 987654321", "+595 981123456", "+1 2025550123"]) {
    const sp = app.splitPhone(ph);
    assert.equal(app.joinPhone(sp.cc, sp.local), ph);
  }
});

test("Christmas logo only from 1 to 25 December", () => {
  assert.equal(app.isXmas(new Date(2026, 10, 30)), false);
  assert.equal(app.isXmas(new Date(2026, 11, 1, 0, 0)), true);
  assert.equal(app.isXmas(new Date(2026, 11, 25, 23, 59)), true);
  assert.equal(app.isXmas(new Date(2026, 11, 26)), false);
  assert.equal(app.isXmas(new Date(2027, 0, 1)), false);
});

test("movePerson reorders the list and keeps the rules on the same people", () => {
  const people = P(["A", "B", "C", "D"], [[0, 2], [3, 1]]);
  const before = people.map((p) => ({ n: p.name, no: p.no.map((j) => people[j].name) }));
  assert.equal(app.movePerson(people, 0, 2), true);
  assert.deepEqual(people.map((p) => p.name), ["B", "C", "A", "D"]);
  for (const b of before) {
    const p = people.find((q) => q.name === b.n);
    assert.deepEqual(p.no.map((j) => people[j].name).sort(), b.no.sort());
  }
  assert.equal(app.movePerson(people, 1, 1), false);
  assert.equal(app.movePerson(people, 0, 9), false);
});
