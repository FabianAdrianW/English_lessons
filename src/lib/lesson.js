// Lekcja: bank zdań -> zadania -> kroki. Czyste funkcje bez Reacta, sprawdzane w tests/lesson.test.js.
import { ADDONS } from "../data/addons.js";
import { isAnswerCorrect } from "./answers.js";
import { generateWorksheet, shuffleArray } from "./generator.js";
import { regularPast } from "./verbs.js";

/* ---------- Bank zdań ---------- */

// {forma|podpowiedź} = czas, [słowo] = dodatek, <forma|podpowiedź> = jedno i drugie (np. phrasal verb w Past Simple)
export function parseSentence(raw) {
  const parts = [];
  let last = 0;
  for (const m of raw.matchAll(/\{([^{}|]+)\|([^{}|]+)\}|\[([^[\]]+)\]|<([^<>|]+)\|([^<>|]+)>/g)) {
    if (m.index > last) parts.push(raw.slice(last, m.index));
    if (m[1]) parts.push({ k: "verb", form: m[1], base: m[2] });
    else if (m[3]) parts.push({ k: "add", form: m[3] });
    else parts.push({ k: "both", form: m[4], base: m[5] });
    last = m.index + m[0].length;
  }
  if (last < raw.length) parts.push(raw.slice(last));
  return parts;
}
export const plain = parts => parts.map(p => (typeof p === "string" ? p : p.form)).join("");
const strip = raw => plain(parseSentence(raw)).trim();

const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function parseBank(raw) {
  const [head, ...sections] = raw.trim().split(/^## /m);
  const [structure, level] = head.replace("@", "").split("|").map(x => x.trim());
  const bank = { structure, level, tense: [], words: [] };
  for (const section of sections) {
    const [title, ...lines] = section.trim().split("\n");
    const [addon, label, pl, dose] = title.split("|").map(x => x.trim());
    const word = { id: `${addon}-${slug(label ?? "")}`, addon, label, pl, dose: Number(dose) || 3, rule: "", models: [], sentences: [] };
    const list = addon === "tense" ? bank.tense : word.sentences;
    for (const line of lines.map(l => l.trim()).filter(Boolean)) {
      if (line.startsWith("? ")) word.rule = line.slice(2);
      else if (line.startsWith("! ")) word.models.push(parseSentence(line.slice(2)));
      else if (line.startsWith("& ")) list.at(-1).join = line.slice(2);
      else if (line.startsWith("~ ")) list.at(-1).alts.push(strip(line.slice(2)));
      else {
        const [en, rest = ""] = line.split(" = ");
        const [plText, ...alts] = rest.split(" ~ ");
        const parts = parseSentence(en);
        list.push({ id: `${level}-${addon}-${slug(label ?? "")}-${list.length}`, word: addon === "tense" ? null : word.id, parts, text: plain(parts), pl: plText.trim(), alts: alts.map(strip) });
      }
    }
    if (addon !== "tense") bank.words.push(word);
  }
  return bank;
}

/* ---------- Zadania ---------- */

const isMark = p => typeof p !== "string";
const hasVerb = p => isMark(p) && p.k !== "add";
const single = s => !/[.?!]\s+\S/.test(s.text);

// Kafelki do układania: czas i dodatek w całości, rodzajnik razem z rzeczownikiem, najwyżej 9.
export function chunksOf(parts) {
  let out = [];
  for (const p of parts) {
    if (isMark(p)) out.push(p.form);
    else out.push(...p.split(/\s+/).filter(Boolean));
  }
  out = out.map(x => x.replace(/[.,!?;:]+$/g, "").replace(/^[.,!?;:]+/, "")).filter(Boolean);
  const merged = [];
  for (const w of out) {
    if (/^(a|an|the|my|your|his|her|our|their|its|to|of)$/i.test(merged.at(-1) ?? "")) merged[merged.length - 1] += " " + w;
    else merged.push(w);
  }
  while (merged.length > 9) {
    let at = merged.length - 2, best = Infinity;
    for (let i = 0; i < merged.length - 1; i++) {
      const len = merged[i].length + merged[i + 1].length;
      if (len < best) { best = len; at = i; }
    }
    merged.splice(at, 2, merged[at] + " " + merged[at + 1]);
  }
  return merged;
}

const BE = { was: "were", were: "was", "wasn't": "weren't", "weren't": "wasn't", Was: "Were", Were: "Was" };

// Typowy błąd ucznia w jednym czasowniku: goed, didn't went, Did you saw, we was
export function wrongForm({ form, base }, verbs) {
  if (BE[form]) return BE[form];
  const v1 = base.split("/").at(-1).replace(/\b(not|still|never|always)\b/g, "").trim();
  const [head, ...rest] = v1.split(" ");
  const v = verbs.get(v1) ?? verbs.get(head);
  if (!v || v.v1 === "be") return null;
  const tail = verbs.get(v1) ? "" : rest.length ? " " + rest.join(" ") : "";
  const past = v.v2[0] + tail, now = v.v1 + tail;
  if (past === now) return null;
  if (/did(n't)?\b/i.test(form)) return form.endsWith(now) ? form.slice(0, -now.length) + past : null;
  if (form !== past) return null;
  if (!v.irregular || v1.includes(" ")) return now;
  const goed = regularPast(v.v1, /^[^aeiou]*[aeiou][bdgmnpt]$|get$/.test(v.v1));
  return v.v2.includes(goed) ? now : goed;
}

export function makeTask(s, type, { verbs, options = [] } = {}) {
  const base = { id: `${s.id}:${type}`, sid: s.id, word: s.word, type, pl: s.pl, answer: s.text, accepted: [s.text, ...s.alts] };
  if (type === "gap") {
    if (!s.parts.some(hasVerb)) return null;
    return { ...base, parts: s.parts, gaps: s.parts.filter(hasVerb).map(p => ({ form: p.form, base: p.base })) };
  }
  if (type === "order") {
    if (!single(s)) return null;
    const chunks = chunksOf(s.parts);
    if (chunks.length < 4) return null;
    let mixed = shuffleArray(chunks);
    if (mixed.join(" ") === chunks.join(" ")) mixed = [...mixed.slice(1), mixed[0]];
    return { ...base, chunks: mixed };
  }
  if (type === "join") return s.join ? { ...base, source: s.join } : null;
  if (type === "fix") {
    const i = s.parts.findIndex(p => hasVerb(p) && wrongForm(p, verbs));
    if (i < 0) return null;
    const wrong = plain(s.parts.map((p, k) => (k === i ? { form: wrongForm(p, verbs) } : p)));
    return { ...base, wrong };
  }
  if (type === "choice") {
    const at = s.parts.findLastIndex(p => isMark(p) && p.k !== "verb");
    if (at < 0) return null;
    const right = s.parts[at].form;
    const upper = /^[A-Z]/.test(right) && !/^I\b/.test(right);
    const fit = o => (/^I\b/.test(o) ? o : upper ? o[0].toUpperCase() + o.slice(1) : o[0].toLowerCase() + o.slice(1));
    const wrong = [...new Set(shuffleArray(options).map(fit))].filter(o => o.toLowerCase() !== right.toLowerCase()).slice(0, 2);
    if (!wrong.length) return null;
    return { ...base, parts: s.parts, slot: at, right, options: shuffleArray([right, ...wrong]), accepted: [right] };
  }
  return { ...base, type: "translate" };
}

export function checkTask(task, value) {
  if (task.type === "gap") return task.gaps.every((g, i) => isAnswerCorrect(value?.[i], g.accepted ?? [g.form]));
  if (task.type === "choice") return value === task.right;
  if (task.type === "order") return isAnswerCorrect((value ?? []).map(i => task.chunks[i]).join(" "), task.accepted);
  return isAnswerCorrect(value, task.accepted);
}
export const isFilled = (task, value) =>
  task.type === "gap" ? task.gaps.every((_, i) => value?.[i]?.trim()) : task.type === "order" ? value?.length === task.chunks.length : task.type === "fix" ? Boolean(value?.trim()) && value.trim() !== task.wrong : Boolean(value?.trim?.());

/* ---------- Układanie lekcji ---------- */

const addForm = s => s.parts.findLast(p => isMark(p) && p.k !== "verb")?.form;

// Opcje do zadania z wyborem: przeciwieństwo z tej samej pary albo słowa ćwiczone obok
function optionsFor(s, word, others) {
  if (word?.label.includes(" – ")) {
    const pair = word.label.split(" – ");
    if (pair.includes(addForm(s)?.toLowerCase())) return pair;
  }
  const own = (word?.sentences ?? []).map(addForm).filter(Boolean);
  return new Set(own).size > 2 ? own : others.flatMap(w => w.sentences.map(addForm)).filter(Boolean);
}

const WORD_TYPES = {
  conj: ["gap", "join", "order", "translate", "fix"],
  adj: ["choice", "gap", "order", "translate"],
  default: ["gap", "order", "translate", "fix"]
};

function takeTask(s, types, ctx) {
  for (const t of types) {
    const task = makeTask(s, t, ctx);
    if (task) return task;
  }
  return makeTask(s, "translate", ctx);
}
// Dobiera zdania do rodzajów zadań tak, żeby żaden rodzaj nie przepadł przez zdanie, do którego nie pasuje.
function spreadTasks(sentences, types, ctx) {
  const left = [...sentences], out = [];
  types.slice(0, sentences.length).forEach((type, slot) => {
    const i = left.findIndex(s => makeTask(s, type, ctx));
    if (i >= 0) out[slot] = makeTask(left.splice(i, 1)[0], type, ctx);
  });
  for (let slot = 0; left.length; slot++) if (!out[slot]) out[slot] = takeTask(left.shift(), ["order", "gap"], ctx);
  return out.filter(Boolean);
}
const rotate = (list, n) => list.map((_, i) => list[(i + n) % list.length]);

// Struktura bez banku: osiem zadań z dotychczasowego generatora, bez powtarzania czasownika
export function fromGenerator(structure) {
  const pool = shuffleArray(generateWorksheet(structure, 30));
  const picked = [];
  for (const block of ["block1", "block2", "block3", "block4", "block5", "block1", "block3", "block5"]) {
    const e = pool.find(x => x.block === block && !picked.includes(x));
    if (e) picked.push(e);
  }
  return picked.map((e, i) => {
    const base = { id: `gen-${i}-${slug(e.fullSentence)}`, sid: null, word: null, pl: "", answer: e.fullSentence, accepted: e.accepted };
    if (e.inputType === "choice") return { ...base, type: "choice", parts: [`${e.prefix} `, { k: "verb", form: e.displayAnswer }, ` ${e.suffix}`], slot: 1, right: e.displayAnswer, options: e.options };
    if (e.inputType === "translate") return { ...base, type: "build", pl: e.promptPl };
    return { ...base, type: "gap", parts: [e.prefix ? `${e.prefix} ` : "", { k: "verb", form: e.displayAnswer, base: e.hint.replace(/^\(|\)$/g, "") }, ` ${e.suffix}`], gaps: [{ form: e.displayAnswer, base: e.hint.replace(/^\(|\)$/g, ""), accepted: e.accepted }] };
  });
}

// words: { [addonId]: [word, ...] } w kolejności ćwiczenia, tense: zdania do samego czasu (albo pusta lista)
export function buildLesson({ structure, level, tense, words, reading, verbs }) {
  const used = new Set();
  const fresh = list => shuffleArray(list.filter(s => !used.has(s.id)));
  const take = (list, n) => {
    const got = fresh(list).slice(0, n);
    got.forEach(s => used.add(s.id));
    return got;
  };

  const steps = [];
  let plainTasks;
  if (tense.length) {
    const isQ = s => s.text.endsWith("?"), isNeg = s => /n't\b/.test(s.text) && !isQ(s);
    const chosen = shuffleArray([...take(tense.filter(s => !isQ(s) && !isNeg(s)), 3), ...take(tense.filter(isNeg), 2), ...take(tense.filter(isQ), 3)]);
    const types = ["gap", "order", "gap", "fix", "translate", "gap", "order", "translate"];
    plainTasks = spreadTasks(chosen, types, { verbs });
  } else plainTasks = fromGenerator(structure);
  steps.push({ id: "tense", kind: "tasks", name: "Sam czas", blocks: [{ id: "tense", tasks: plainTasks }] });

  const chosenWords = [];
  for (const { id, name } of ADDONS) {
    const list = words[id];
    if (!list?.length) continue;
    chosenWords.push(...list);
    const types = WORD_TYPES[id] ?? WORD_TYPES.default;
    const blocks = list.map((w, wi) => ({
      id: w.id, word: w.id, tasks: take(w.sentences, w.dose).map((s, i) => takeTask(s, rotate(types, wi + i), { verbs, options: optionsFor(s, w, list) }))
    }));
    if (list.length > 1) {
      const mixed = [];
      for (let round = 0; mixed.length < 4 && round < 4; round++) for (const w of shuffleArray(list)) {
        if (mixed.length >= 4) break;
        const [s] = take(w.sentences, 1);
        if (s) mixed.push(takeTask(s, ["choice", "gap"], { verbs, options: optionsFor(s, w, list.filter(x => x !== w)) }));
      }
      if (mixed.length) blocks.push({ id: `${id}-mix`, tasks: mixed });
    }
    steps.push({ id, kind: "tasks", name, blocks });
  }

  if (chosenWords.length) {
    const pool = [...take(chosenWords.flatMap(w => w.sentences), 8)];
    if (pool.length < 8) pool.push(...take(tense, 8 - pool.length));
    const types = ["translate", "order", "fix", "translate", "gap", "translate", "order", "fix"];
    const all = spreadTasks(shuffleArray(pool), types, { verbs });
    if (all.length) steps.push({ id: "all", kind: "tasks", name: "Wszystko razem", blocks: [{ id: "all", tasks: all }] });
  }
  if (reading) steps.push({ id: "reading", kind: "reading", name: "Czytanka", reading }, { id: "verbs", kind: "verbs", name: "Czasowniki z czytanki", reading });
  steps.push({ id: "summary", kind: "summary", name: "Podsumowanie" });

  // Lekcja nosi własne słowa i zdania, więc działa po odświeżeniu i po zmianie banku.
  return { v: 1, id: Date.now().toString(36), structure, level, steps, words: Object.fromEntries(chosenWords.map(w => [w.id, w])), answers: {}, mistakes: {}, skipped: {}, seen: {} };
}

// Po błędzie: jeszcze jedno zdanie z tym samym słowem, a gdy nowych brak, to samo w innej formie.
export function extraTask(lesson, block, failed, verbs) {
  const word = lesson.words[failed.word];
  if (!word) return null;
  const all = lesson.steps.flatMap(s => s.blocks ?? []).flatMap(b => b.tasks);
  const ids = new Set(all.map(t => t.id)), used = new Set(all.map(t => t.sid));
  const types = WORD_TYPES[word.addon] ?? WORD_TYPES.default;
  const ctx = s => ({ verbs, options: optionsFor(s, word, Object.values(lesson.words).filter(w => w.addon === word.addon && w.id !== word.id)) });
  const s = shuffleArray(word.sentences.filter(x => !used.has(x.id)))[0];
  if (s) return { ...takeTask(s, shuffleArray(types), ctx(s)), extra: true };
  const same = word.sentences.find(x => x.id === failed.sid);
  for (const t of shuffleArray(types)) {
    const task = same && makeTask(same, t, ctx(same));
    if (task && !ids.has(task.id)) return { ...task, extra: true };
  }
  return null;
}

export const stepTasks = step => (step.blocks ?? []).flatMap(b => b.tasks);
export function stepScore(lesson, step) {
  const tasks = stepTasks(step);
  const done = tasks.filter(t => lesson.answers[t.id]?.state);
  return { ok: done.filter(t => lesson.answers[t.id].state === "ok" && !lesson.mistakes[t.id]).length, done: done.length, max: tasks.length };
}
export const blockDone = (lesson, block) => Boolean(lesson.skipped[block.id]) || block.tasks.every(t => lesson.answers[t.id]?.state);
export const stepDone = (lesson, step) =>
  step.kind === "tasks" ? step.blocks.every(b => blockDone(lesson, b)) : Boolean(lesson.seen[step.id]);

export function taskCount(words, perWord = w => w.dose) {
  return words.reduce((n, w) => n + perWord(w), 0) + (words.length > 1 ? 4 : 0);
}
export const plTasks = n => `${n} ${n === 1 ? "zadanie" : n % 10 > 1 && n % 10 < 5 && !(n % 100 > 11 && n % 100 < 15) ? "zadania" : "zadań"}`;

/* ---------- Zdania od Claude ---------- */

// Przyjmujemy tylko słowa z co najmniej 4 zdaniami, na których działają wszystkie zadania.
export function cleanWords(data, { structure, level, addon, labels }) {
  const str = (x, max) => (typeof x === "string" ? x.trim().slice(0, max) : "");
  const list = Array.isArray(data?.words) ? data.words : [];
  return labels.map(label => {
    const w = list.find(x => str(x?.label, 60).toLowerCase() === label.toLowerCase());
    if (!w) return null;
    const id = `${addon}-${slug(label)}`;
    const seen = new Set();
    const sentences = (Array.isArray(w.sentences) ? w.sentences : []).map((x, i) => {
      const parts = parseSentence(str(x?.en, 200));
      const text = plain(parts);
      const good = parts.some(hasVerb) && parts.some(p => isMark(p) && p.k !== "verb") && !/[{}[\]<>|]/.test(text) && str(x?.pl, 250) && !seen.has(text);
      seen.add(text);
      return good ? { id: `c-${structure}-${level}-${id}-${i}`, word: id, parts, text, pl: str(x.pl, 250), alts: (Array.isArray(x.alt) ? x.alt : []).map(a => strip(str(a, 200))).filter(Boolean) } : null;
    }).filter(Boolean);
    if (sentences.length < 4) return null;
    const models = sentences.length > 4 ? [sentences.shift().parts] : [];
    return { id, addon, label, pl: str(w.pl, 60), rule: str(w.rule, 250), dose: 3, models, sentences };
  }).filter(Boolean);
}
