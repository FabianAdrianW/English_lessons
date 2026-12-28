import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { ADDONS, EXAMPLES, FITS, TENSES } from "../src/data/addons.js";
import { GRAMMAR_STRUCTURES } from "../src/data/grammar.js";
import { parseReadings } from "../src/lib/content.js";
import { buildLesson, checkTask, chunksOf, cleanWords, extraTask, fromGenerator, isFilled, makeTask, parseBank, parseSentence, plain, stepTasks } from "../src/lib/lesson.js";
import { baseVerb, verbIndex, verbsFromReading } from "../src/lib/verbs.js";

const file = p => readFileSync(new URL(p, import.meta.url), "utf8");
const banks = readdirSync(new URL("../src/data/lessons/", import.meta.url)).map(f => parseBank(file(`../src/data/lessons/${f}`)));
const verbs = verbIndex(file("../src/data/verbs-extra.txt"));
const readings = parseReadings(file("../src/data/readings.txt"));
const everySentence = banks.flatMap(b => [...b.tense, ...b.words.flatMap(w => w.sentences)]);

// Wzorcowa odpowiedź w postaci, którą wpisuje ekran
const model = t => {
  if (t.type === "gap") return t.gaps.map(g => g.form);
  if (t.type === "choice") return t.right;
  if (t.type !== "order") return t.answer;
  const left = t.chunks.map((c, i) => [c, i]);
  const want = t.answer.replace(/[.,!?;:]/g, "").replace(/\s+/g, " ").trim();
  const go = (text, rest, path) => {
    if (!rest.length) return path;
    for (const [c, i] of rest) if (text === c || text.startsWith(c + " ")) {
      const r = go(text.slice(c.length).trim(), rest.filter(x => x[1] !== i), [...path, i]);
      if (r) return r;
    }
    return null;
  };
  return go(want, left, []);
};

test("bank Past Simple ma A1, A2 i B1, a w każdym wszystkie dodatki", () => {
  assert.deepEqual(banks.map(b => `${b.structure} ${b.level}`).sort(), ["past_simple A1", "past_simple A2", "past_simple B1"]);
  for (const b of banks) {
    for (const a of ADDONS) assert.ok(b.words.filter(w => w.addon === a.id).length >= 3, `${b.level} ${a.id}`);
    assert.ok(b.tense.length >= 20, b.level);
    for (const w of b.words) {
      assert.ok(w.pl && w.models.length && w.dose >= 2, w.id);
      assert.ok(w.sentences.length >= Math.max(5, w.dose), `${b.level} ${w.id}: ${w.sentences.length}`);
    }
  }
});

test("zdania: czyste znaczniki, tłumaczenie, bez powtórek", () => {
  const seen = new Set();
  for (const s of everySentence) {
    assert.ok(!/[{}[\]<>|=~&]/.test(s.text + s.alts.join("")), s.text);
    assert.ok(!/\s\s|\s[.,?!]/.test(s.text), s.text);
    assert.match(s.text, /^[A-Z].*[.?!]$/, s.text);
    assert.match(s.pl, /[.?!]$/, s.text);
    assert.ok(!seen.has(s.text), `powtórka: ${s.text}`);
    seen.add(s.text);
  }
  for (const b of banks) for (const w of b.words) for (const s of w.sentences) assert.ok(s.parts.some(p => p.k === "add" || p.k === "both"), `${w.id}: ${s.text}`);
  for (const b of banks) for (const m of b.words.flatMap(w => w.models)) assert.ok(!seen.has(plain(m)), `przykład jest też zadaniem: ${plain(m)}`);
});

test("zdania nie są z jednego szablonu", () => {
  for (const b of banks) {
    const all = [...b.tense, ...b.words.flatMap(w => w.sentences)];
    const count = re => all.filter(s => re.test(s.text)).length;
    assert.ok(count(/\byesterday\b/i) / all.length < 0.03, `${b.level}: za dużo yesterday`);
    const ends = {};
    for (const s of all) { const e = s.text.split(" ").slice(-2).join(" "); ends[e] = (ends[e] ?? 0) + 1; }
    assert.ok(Math.max(...Object.values(ends)) <= 4, JSON.stringify(Object.entries(ends).filter(e => e[1] > 4)));
  }
});

test("każde zadanie z każdego zdania przyjmuje wzorcową odpowiedź", () => {
  const counts = {};
  for (const b of banks) for (const s of [...b.tense, ...b.words.flatMap(w => w.sentences)]) for (const type of ["gap", "order", "translate", "join", "fix"]) {
    const t = makeTask(s, type, { verbs });
    if (!t) continue;
    counts[type] = (counts[type] ?? 0) + 1;
    const answer = model(t);
    assert.ok(answer, `${type}: ${s.text} ${t.chunks}`);
    assert.ok(isFilled(t, answer) && checkTask(t, answer), `${type}: ${s.text}`);
    if (type === "fix") assert.ok(!checkTask(t, t.wrong), `błąd nie jest błędem: ${t.wrong}`);
    if (type === "order") assert.ok(t.chunks.length <= 9);
  }
  assert.ok(counts.fix > 300 && counts.join > 50, JSON.stringify(counts));
});

test("typowe błędy w zadaniach „popraw”", () => {
  const wrong = raw => makeTask({ id: "x", parts: parseSentence(raw), text: "x", alts: [], pl: "" }, "fix", { verbs })?.wrong;
  assert.equal(wrong("She {went|go} home."), "She goed home.");
  assert.equal(wrong("I {didn't see|not see} it."), "I didn't saw it.");
  assert.equal(wrong("{Did you see|you / see} it?"), "Did you saw it?");
  assert.equal(wrong("We {were|be} late."), "We was late.");
  assert.equal(wrong("We <got up|get up> late."), "We get up late.");
  assert.equal(wrong("It {hurt|hurt}."), undefined);
});

test("lekcje: różne zdania i rodzaje zadań, przy każdym doborze dodatków", () => {
  for (const b of banks) for (let n = 0; n < 60; n++) {
    const addons = [...ADDONS].sort(() => Math.random() - 0.5).slice(0, n % 4);
    const words = Object.fromEntries(addons.map(a => [a.id, b.words.filter(w => w.addon === a.id)]));
    const lesson = buildLesson({ structure: b.structure, level: b.level, tense: b.tense, words, reading: "r", verbs });
    const tasks = lesson.steps.flatMap(stepTasks);
    assert.equal(new Set(tasks.map(t => t.sid)).size, tasks.length, "zdanie powtarza się w lekcji");
    assert.equal(lesson.steps[0].blocks[0].tasks.length, 8);
    assert.equal(lesson.steps.length, 4 + addons.length + (addons.length ? 1 : 0));
    for (const step of lesson.steps.filter(s => s.blocks)) assert.ok(new Set(stepTasks(step).map(t => t.type)).size >= 3, `${step.id}: ${stepTasks(step).map(t => t.type)}`);
    for (const t of tasks.filter(x => x.type === "choice")) {
      assert.ok(t.options.length >= 2 && new Set(t.options).size === t.options.length && t.options.includes(t.right), JSON.stringify(t.options));
      assert.ok(checkTask(t, t.right));
    }
    assert.deepEqual(JSON.parse(JSON.stringify(lesson)), lesson, "lekcja musi się zapisywać");
  }
});

test("jedno słowo: blok bez mieszanki, po błędzie dodatkowe zdanie", () => {
  const b = banks.find(x => x.level === "A1");
  const but = b.words.find(w => w.label === "but");
  const lesson = buildLesson({ structure: b.structure, level: "A1", tense: b.tense, words: { conj: [but] }, reading: "r", verbs });
  const step = lesson.steps.find(s => s.id === "conj");
  assert.equal(step.blocks.length, 1);
  assert.equal(step.blocks[0].tasks.length, but.dose);
  const extra = extraTask(lesson, step.blocks[0], step.blocks[0].tasks[0], verbs);
  assert.ok(extra.extra && !step.blocks[0].tasks.some(t => t.id === extra.id));
});

test("struktury bez banku dostają zadania z generatora", () => {
  for (const g of GRAMMAR_STRUCTURES) for (let i = 0; i < 10; i++) {
    const tasks = fromGenerator(g.id);
    assert.equal(tasks.length, 8, g.id);
    for (const t of tasks) assert.ok(checkTask(t, t.type === "gap" ? t.gaps.map(x => x.form) : t.type === "choice" ? t.right : t.accepted[0]), `${g.id} ${t.answer}`);
  }
});

test("katalog dodatków zgadza się ze strukturami", () => {
  assert.deepEqual(TENSES.map(t => t.id).sort(), GRAMMAR_STRUCTURES.map(g => g.id).sort());
  for (const t of TENSES) assert.ok(FITS[t.id].length === 2 && parseSentence(EXAMPLES[t.id]).some(p => p.k === "add"), t.id);
});

test("czasowniki z każdej czytanki mają formy i zdanie", () => {
  const skip = new Set(["be born", "born", "can", "must", "should", "lip-read"]);
  for (const r of readings) {
    const list = verbsFromReading(r, verbs);
    for (const m of r.paragraphs.join(" ").matchAll(/\{[^{}|]+\|([^{}|]+)(?:\|c)?\}/g)) {
      const b = baseVerb(m[1]);
      assert.ok(verbs.has(b) || skip.has(b), `${r.title}: brak "${b}" (${m[0]})`);
    }
    if (r.structure !== "have_got") assert.ok(list.length >= 5, `${r.title}: ${list.length}`);
    for (const v of list) {
      const text = r.paragraphs.join(" ").replace(/\{([^{}|]+)\|[^{}]*\}/g, "$1");
      assert.ok(text.includes(v.before + v.slot + v.after), `${r.title}: ${v.before}[${v.slot}]${v.after}`);
      assert.ok(v.v2.length && v.v3.length && v.pl, v.v1);
    }
  }
});

test("zdania od Claude: przyjmujemy tylko kompletne", () => {
  const good = i => ({ en: `Tom {works|work} here, [but] he {hates|hate} room ${i}.`, pl: "Tłumaczenie.", alt: [] });
  const opts = { structure: "present_simple", level: "A1", addon: "conj", labels: ["but", "so"] };
  const out = cleanWords({ words: [{ label: "but", pl: "ale", rule: "x", sentences: [1, 2, 3, 4, 5].map(good) }, { label: "so", pl: "więc", sentences: [good(1), { en: "zepsute {x", pl: "a" }] }] }, opts);
  assert.equal(out.length, 1);
  assert.equal(out[0].sentences.length, 4);
  assert.deepEqual(cleanWords(null, opts), []);
});

test("kafelki", () => {
  assert.deepEqual(chunksOf(parseSentence("The dog {hid|hide} under the bed [when] it {rained|rain}.")), ["The dog", "hid", "under", "the bed", "when", "it", "rained"]);
});
