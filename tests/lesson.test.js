import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { ADDONS, EXAMPLES, FITS, FREE, TENSES } from "../src/data/addons.js";
import { TOPICS } from "../src/data/topics.js";
import { GRAMMAR_STRUCTURES } from "../src/data/grammar.js";
import { parseReadings } from "../src/lib/content.js";
import { addonWords, blockTasks, buildLesson, checkTask, chunksOf, cleanWords, fromGenerator, isFilled, kindOf, makeTask, parseBank, parseSentence, plain, redraw, sectionState, stepTasks, tenseSentences, timeWords, transform, verbsLesson } from "../src/lib/lesson.js";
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

const full = banks.filter(b => b.tense.length); // banki ze wszystkimi dodatkami
const allOf = b => [...b.tense, ...b.words.flatMap(w => w.sentences)];

test("Past Simple ma wszystkie dodatki, a każdy z 8 czasów określenia czasu na każdym swoim poziomie", () => {
  assert.deepEqual(full.map(b => `${b.structure} ${b.level}`).sort(), ["past_simple A1", "past_simple A2", "past_simple B1"]);
  const LEVELS = ["A1", "A2", "B1", "B2"];
  for (const id of ["present_simple", "present_continuous", "past_simple", "past_continuous", "present_perfect", "past_perfect", "future_simple", "going_to", "ps_vs_pc", "past_s_vs_c", "mix"]) {
    for (const level of LEVELS.slice(LEVELS.indexOf(TENSES.find(t => t.id === id).from))) {
      const list = timeWords(banks, id, level);
      assert.ok(list.length >= 3, `${id} ${level}: ${list.length}`);
      assert.equal(new Set(list.map(w => w.id)).size, list.length, `${id} ${level}`);
      if (!/vs|mix/.test(id)) assert.ok(tenseSentences(banks, id, level).length >= 35, `${id} ${level}`);
    }
  }
});

test("każdy z 8 czasów ma modalne, if, stronę bierną i have got tam, gdzie język na to pozwala", () => {
  const labels = (id, addon) => ["A1", "A2", "B1", "B2"].flatMap(l => addonWords(banks, id, l, addon).map(w => w.label));
  for (const id of ["present_simple", "present_continuous", "past_simple", "past_continuous", "present_perfect", "past_perfect", "future_simple", "going_to"]) {
    assert.ok(new Set(labels(id, "modal")).size >= 2, id);
    const cons = labels(id, "cons");
    assert.ok(cons.some(x => /made/.test(x)), `${id}: strona bierna`);
    if (id !== "past_continuous") assert.ok(cons.includes("if"), `${id}: if`);
    for (const a of FREE) for (const l of ["A1", "A2", "B1", "B2"]) assert.ok(addonWords(banks, id, l, a).length >= 2, `${id} ${l} ${a}`);
  }
  for (const id of ["present_simple", "present_continuous", "going_to"]) assert.ok(labels(id, "cons").includes("have got"), id);
  assert.deepEqual(addonWords(banks, "passive", "A2", "cons"), []);
  assert.deepEqual(addonWords(banks, "should", "A2", "modal"), []);
});

test("zwroty do rozmowy mają kwestię rozmówcy, a zadanie ją pokazuje", () => {
  const talk = banks.filter(b => b.structure === "any").flatMap(b => b.words.filter(w => w.addon === "talk"));
  const all = talk.flatMap(w => w.sentences);
  assert.ok(talk.length >= 12 && all.filter(s => s.ctx).length / all.length > 0.9);
  const s = all.find(x => x.ctx);
  assert.equal(makeTask(s, "translate", { verbs }).ctx, s.ctx);
  assert.ok(!s.text.includes(s.ctx));
});

test("każde słowo w banku ma zasadę, przykład i co najmniej 12 zdań", () => {
  for (const b of banks) {
    if (full.includes(b)) {
      for (const a of ADDONS.filter(x => !["cons", "talk", "build"].includes(x.id))) assert.ok(b.words.filter(w => w.addon === a.id).length >= 3, `${b.level} ${a.id}`);
      assert.ok(b.tense.length >= 40, b.level);
    }
    for (const w of b.words) {
      assert.ok(w.pl && w.rule !== undefined && w.models.length, w.id);
      assert.ok(w.sentences.length >= 12, `${b.level} ${w.id}: ${w.sentences.length}`);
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
  for (const b of full) {
    const all = allOf(b).filter(s => !/^time-/.test(s.word ?? "")); // określenia czasu muszą się powtarzać, bo o nie chodzi
    const count = re => all.filter(s => re.test(s.text)).length;
    assert.ok(count(/\byesterday\b/i) / all.length < 0.03, `${b.level}: za dużo yesterday`);
    const ends = {};
    for (const s of all) { const e = s.text.split(" ").slice(-2).join(" "); ends[e] = (ends[e] ?? 0) + 1; }
    assert.ok(Math.max(...Object.values(ends)) / all.length < 0.015, JSON.stringify(Object.entries(ends).filter(e => e[1] > 4)));
  }
});

test("każde zadanie z każdego zdania przyjmuje wzorcową odpowiedź", () => {
  const counts = {};
  for (const b of banks) for (const s of [...b.tense, ...b.words.flatMap(w => w.sentences)]) for (const type of ["gap", "order", "translate", "join", "fix", "neg", "que"]) {
    const t = makeTask(s, type, { verbs });
    if (!t) continue;
    counts[type] = (counts[type] ?? 0) + 1;
    const answer = model(t);
    assert.ok(answer, `${type}: ${s.text} ${t.chunks}`);
    assert.ok(isFilled(t, answer) && checkTask(t, answer), `${type}: ${s.text}`);
    if (type === "fix") assert.ok(!checkTask(t, t.wrong), `błąd nie jest błędem: ${t.wrong}`);
    if (type === "order") assert.ok(t.chunks.length <= 9);
  }
  assert.ok(counts.fix > 1000 && counts.join > 50 && counts.neg > 400 && counts.que > 400, JSON.stringify(counts));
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

// Biblia: każdy temat to pełna lista. Wyjątki wynikają z języka: never, rarely, hardly ever, just i already nie mają przeczeń, any i yet nie mają twierdzeń.
const NO_NEG = ["adv-never", "adv-hardly-ever", "time-never", "time-rarely", "time-just", "time-already"], NO_POS = ["adv-any", "time-yet"];
// Tymi zwrotami nie zaczyna się pytań
const NO_QUE = ["talk-unfortunately", "talk-i-guess", "talk-to-be-honest", "talk-you-know", "build-the-thing-is", "build-if-you-ask-me", "build-another-thing-is", "build-in-short"];

test("każdy temat ma pełną listę: twierdzenia, przeczenia, pytania, pułapki i tłumaczenia po 5", () => {
  for (const b of banks) {
    const st = b.structure === "any" ? "present_simple" : b.structure;
    const words = Object.fromEntries(ADDONS.map(a => [a.id, b.words.filter(w => w.addon === a.id)]));
    for (const size of [15, 25]) {
      const lesson = buildLesson({ structure: st, level: b.level, size, tense: tenseSentences(banks, st, b.level), words, reading: readings.find(x => x.structure === st), verbs, banks });
      const lists = lesson.steps.flatMap(s => s.blocks ?? []).filter(x => x.word || x.id === "tense");
      assert.equal(lists.length, b.words.length + 1);
      for (const x of lists) {
        const want = ["pos", "neg", "que", "trap", "pl"].slice(0, size / 5).filter(k => !(k === "neg" && NO_NEG.includes(x.word)) && !(k === "pos" && NO_POS.includes(x.word)) && !(k === "que" && NO_QUE.includes(x.word)));
        assert.deepEqual(x.sections.map(s => s.id), want, `${b.level} ${x.id}`);
        for (const s of x.sections) {
          assert.equal(s.tasks.length, 5, `${b.level} ${x.id} ${s.id}: ${s.tasks.map(t => t.type)}`);
          assert.equal(new Set(s.tasks.map(t => t.sid)).size, 5, "zdanie powtarza się w dziale");
        }
        const byId = new Map([...tenseSentences(banks, st, b.level), ...allOf(b)].map(s => [s.id, s]));
        for (const k of ["pos", "neg", "que"]) for (const t of x.sections.find(s => s.id === k)?.tasks ?? []) assert.ok(t.type === k || kindOf(byId.get(t.sid)) === k, `${k}: ${t.answer}`);
      }
      const all = lesson.steps.flatMap(stepTasks);
      assert.equal(new Set(all.map(t => t.id)).size, all.length, "id zadań muszą być różne");
      for (const t of all.filter(x => x.type === "choice")) assert.ok(t.options.length >= 2 && new Set(t.options).size === t.options.length && t.options.includes(t.right), JSON.stringify(t));
      assert.deepEqual(JSON.parse(JSON.stringify(lesson)), lesson, "lekcja musi się zapisywać");
      assert.ok(JSON.stringify(lesson).length < 1_500_000);
    }
  }
});

test("losowanie: nowe zdania, a błędne wracają", () => {
  const b = full.find(x => x.level === "A2");
  const word = b.words.find(w => w.label === "when");
  let lesson = buildLesson({ structure: b.structure, level: "A2", tense: b.tense, words: { conj: [word] }, siblings: { conj: b.words.filter(w => w.addon === "conj") }, verbs });
  assert.ok(!lesson.steps.some(s => s.blocks?.some(x => x.id === "conj-mix")), "przy jednym słowie nie ma mieszania");
  const get = () => lesson.steps[1].blocks[0];
  const failed = get().sections[0].tasks[0];
  lesson = { ...lesson, answers: { [failed.id]: { v: ["x"], state: "bad", slip: true } } };
  const before = get().sections.map(s => s.tasks.map(t => t.id)), sids = get().sections[0].tasks.map(t => t.sid);
  lesson = redraw(lesson, "conj", get().id, ["pos"], verbs);
  assert.ok(get().sections[0].tasks.some(t => t.sid === failed.sid), "zdanie z błędem wraca");
  assert.ok(get().sections[0].tasks.filter(t => !sids.includes(t.sid)).length >= 2, "reszta jest nowa");
  assert.deepEqual(get().sections.slice(1).map(s => s.tasks.map(t => t.id)), before.slice(1), "inne działy bez zmian");
  assert.deepEqual(lesson.answers, {});
  const seen = new Set();
  for (let i = 0; i < 6; i++) {
    lesson = redraw(lesson, "conj", get().id, null, verbs);
    blockTasks(get()).forEach(t => seen.add(t.answer));
  }
  assert.ok(seen.size >= 25, `różnych odpowiedzi: ${seen.size}`);
});

test("dział opanowany: najwyżej jeden błąd na pięć zadań", () => {
  const b = full[0];
  const lesson = buildLesson({ structure: b.structure, level: b.level, tense: b.tense, verbs });
  const block = lesson.steps[0].blocks[0], section = block.sections[0];
  const with_ = slips => ({ ...lesson, answers: Object.fromEntries(section.tasks.map((t, i) => [t.id, i < slips ? { state: "bad", slip: true } : { state: "ok" }])) });
  assert.equal(sectionState(lesson, block, section).mastered, false);
  assert.equal(sectionState(with_(0), block, section).passed, true);
  assert.equal(sectionState(with_(1), block, section).passed, true);
  assert.equal(sectionState(with_(2), block, section).passed, false);
});

test("zamiana twierdzenia na przeczenie i pytanie", () => {
  const s = raw => ({ parts: parseSentence(raw), text: plain(parseSentence(raw)), word: null });
  const both = raw => [transform(s(raw), "neg", verbs), transform(s(raw), "que", verbs)];
  assert.deepEqual(both("The dog {hid|hide} under the bed [when] the storm {started|start}."), ["The dog didn't hide under the bed when the storm started.", "Did the dog hide under the bed when the storm started?"]);
  assert.deepEqual(both("Mum [always] {knew|know} the answer."), ["Mum didn't always know the answer.", "Did Mum always know the answer?"]);
  assert.deepEqual(both("The film {was|be} long."), ["The film wasn't long.", "Was the film long?"]);
  assert.deepEqual(both("We <got up|get up> at five."), ["We didn't get up at five.", "Did we get up at five?"]);
  for (const odd of ["Nobody {came|come}.", "I {opened|open} the box, [but] it {was|be} empty.", "She {found|find} some money.", "[When] it {rained|rain}, we {left|leave}."]) assert.deepEqual(both(odd), [null, null], odd);
});

test("struktury bez banku zachowują pięć działów arkusza", () => {
  for (const g of GRAMMAR_STRUCTURES) for (let i = 0; i < 5; i++) {
    const sections = fromGenerator(g.id);
    assert.deepEqual(sections.map(x => x.tasks.length), [5, 5, 5, 5, 5], g.id);
    assert.equal(fromGenerator(g.id, 15).length, 3);
    for (const t of sections.flatMap(x => x.tasks)) assert.ok(checkTask(t, t.type === "gap" ? t.gaps.map(x => x.form) : t.type === "choice" ? t.right : t.accepted[0]), `${g.id} ${t.answer}`);
    let lesson = buildLesson({ structure: g.id, level: "A2", verbs });
    const old = stepTasks(lesson.steps[0]).map(t => t.answer);
    lesson = redraw(lesson, "tense", "tense", null, verbs);
    assert.ok(stepTasks(lesson.steps[0]).filter(t => !old.includes(t.answer)).length >= 10, g.id);
  }
});

test("katalog dodatków zgadza się ze strukturami", () => {
  assert.deepEqual(TENSES.map(t => t.id).sort(), GRAMMAR_STRUCTURES.map(g => g.id).sort());
  for (const t of TENSES) assert.ok(FITS[t.id].length === 2 && parseSentence(EXAMPLES[t.id]).some(p => p.k === "add"), t.id);
});

test("zamiana i typowe błędy w pozostałych czasach", () => {
  const s = (raw, st) => ({ parts: parseSentence(raw), text: plain(parseSentence(raw)), word: null, st, alts: [], pl: "x", id: "x" });
  const all = (raw, st) => [transform(s(raw, st), "neg", verbs), transform(s(raw, st), "que", verbs), makeTask(s(raw, st), "fix", { verbs })?.wrong];
  assert.deepEqual(all("My sister {washes|wash} her hair [every day].", "present_simple"), ["My sister doesn't wash her hair every day.", "Does my sister wash her hair every day?", "My sister wash her hair every day."]);
  assert.deepEqual(all("They {are eating|eat} soup [now].", "present_continuous"), ["They aren't eating soup now.", "Are they eating soup now?", "They are eat soup now."]);
  assert.deepEqual(all("She {has broken|break} it.", "present_perfect"), ["She hasn't broken it.", "Has she broken it?", "She has broke it."]);
  assert.deepEqual(all("The train {has|have} [just] {left|leave}.", "present_perfect"), [null, "Has the train just left?", "The train have just left."]);
  assert.deepEqual(all("It {will rain|rain} [tomorrow].", "future_simple"), ["It won't rain tomorrow.", "Will it rain tomorrow?", "It will rains tomorrow."]);
  assert.deepEqual(all("We {are going to swim|swim}.", "going_to"), ["We aren't going to swim.", "Are we going to swim?", "We are going swim."]);
  assert.deepEqual(all("It's the best film I {have|have} [ever] {seen|see}.", "present_perfect").slice(0, 2), [null, null]);
});

test("modalne: przeczenia, pytania i typowe błędy", () => {
  const s = (raw, st = "present_simple", word = "modal-x") => ({ parts: parseSentence(raw), text: plain(parseSentence(raw)), word, st, own: st, alts: [], pl: "x", id: "x" });
  const all = x => ["neg", "que", "fix"].map(k => { const t = makeTask(x, k, { verbs }); return t && (t.wrong ?? t.answer); });
  assert.deepEqual(all(s("She [can] ride a horse.")), ["She can't ride a horse.", "Can she ride a horse?", "She can to ride a horse."]);
  assert.deepEqual(all(s("He [has to] get up at five.")), ["He doesn't have to get up at five.", "Does he have to get up at five?", "He have to get up at five."]);
  assert.deepEqual(all(s("We [can] go out because the sun {is shining|shine}.", "present_continuous")).slice(0, 2), ["We can't go out.", "Can we go out?"]);
  assert.deepEqual(all(s("She <has had to cancel|have to + cancel> the trip.", "present_perfect")), ["She hasn't had to cancel the trip.", "Has she had to cancel the trip?", "She has must cancel the trip."]);
  assert.deepEqual(all(s("The shop <will be sold|sell (passive)>.", "future_simple", "cons-x")), ["The shop won't be sold.", "Will the shop be sold?", "The shop will be sell."]);
  assert.deepEqual(all(s("She <has got|have got> green eyes.", "present_simple", "cons-have-got")), ["She hasn't got green eyes.", "Has she got green eyes?", "She have got green eyes."]);
  assert.deepEqual(all(s("We {will stay|stay} at home [if] it {rains|rain}.", "future_simple", "cons-if")).slice(0, 2), ["We won't stay at home if it rains.", "Will we stay at home if it rains?"]);
  assert.deepEqual(all(s("The dog {barks|bark} [and] {runs|run} in circles.", "present_simple", "conj-and")).slice(0, 2), [null, null]);
});

test("lekcja kończy się mówieniem", () => {
  for (const t of TENSES) assert.ok(TOPICS[t.id].length >= 5, t.id);
  const lesson = buildLesson({ structure: "going_to", level: "A1", tense: tenseSentences(banks, "going_to", "A1"), verbs });
  assert.deepEqual(lesson.steps.slice(-2).map(x => x.id), ["speak", "summary"]);
});

test("czasowniki z czytanki to pełna lista", () => {
  for (const r of readings) {
    const lesson = verbsLesson(r, verbs, banks), by = Object.fromEntries(lesson.steps[0].blocks[0].sections.map(x => [x.id, x.tasks]));
    for (const k of ["neg", "que", "trap", "pl"]) assert.equal(by[k]?.length, 5, `${r.title}: ${k}`);
    if (r.structure !== "have_got") assert.ok(by.forms.length === 10 && by.mean.length === 10, r.title);
    const tasks = blockTasks(lesson.steps[0].blocks[0]);
    assert.equal(new Set(tasks.map(t => t.id)).size, tasks.length);
    assert.deepEqual(JSON.parse(JSON.stringify(lesson)), lesson);
    for (const t of tasks) {
      const answer = t.type === "forms" ? t.forms.map(f => f[0]) : model(t);
      assert.ok(isFilled(t, answer) && checkTask(t, answer), `${r.title}: ${t.answer}`);
      if (["translate", "order"].includes(t.type)) assert.ok(t.pl, t.answer);
    }
  }
  const be = { type: "forms", forms: [["was", "were"], ["been"]] };
  assert.ok(checkTask(be, ["was/were", "been"]) && checkTask(be, ["were, was", "been"]) && !checkTask(be, ["was, went", "been"]));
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
  const good = i => ({ en: i % 3 ? `Tom {works|work} here, [but] he {hates|hate} room ${i}.` : `Tom {doesn't work|not work} here, [but] I {know|know} room ${i}.`, pl: "Tłumaczenie.", alt: [] });
  const opts = { structure: "present_simple", level: "A1", addon: "conj", labels: ["but", "so"] };
  const out = cleanWords({ words: [{ label: "but", pl: "ale", rule: "x", sentences: [1, 2, 3, 4, 5, 6, 7, 8, 9].map(good) }, { label: "so", pl: "więc", sentences: [good(1), { en: "zepsute {x", pl: "a" }] }] }, opts);
  assert.equal(out.length, 1);
  assert.equal(out[0].models.length, 1);
  assert.equal(out[0].sentences.length, 8);
  assert.deepEqual(cleanWords(null, opts), []);
});

test("kafelki", () => {
  assert.deepEqual(chunksOf(parseSentence("The dog {hid|hide} under the bed [when] it {rained|rain}.")), ["The dog", "hid", "under", "the bed", "when", "it", "rained"]);
});
