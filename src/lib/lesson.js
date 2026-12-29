// Lekcja: bank zdań -> zadania -> kroki. Czyste funkcje bez Reacta, sprawdzane w tests/lesson.test.js.
import { ADDONS } from "../data/addons.js";
import { isAnswerCorrect } from "./answers.js";
import { generateWorksheet, getBlockMeta, shuffleArray } from "./generator.js";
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
    const [addon, label, pl] = title.split("|").map(x => x.trim());
    const word = { id: `${addon}-${slug(label ?? "")}`, addon, label, pl, rule: "", models: [], sentences: [] };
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

/* Rodzaj zdania liczymy po czasie, a nie po całym tekście: „Can I have a pen? I forgot mine.” to twierdzenie. */
export function kindOf(s) {
  const marks = s.parts.some(hasVerb) ? hasVerb : isMark;
  let pos = 0, neg = false, que = false;
  for (const p of s.parts) {
    const text = typeof p === "string" ? p : p.form;
    pos += text.length;
    if (isMark(p) && p.k === "add" && /n't\b/.test(p.form)) neg = true;
    if (!marks(p)) continue;
    if (/n't\b|\bnot\b/.test(p.form)) neg = true;
    if (/^[^.!?]*\?/.test(s.text.slice(pos))) que = true;
  }
  return que ? "que" : neg ? "neg" : "pos";
}

const NAMES = /^(I|Mum|Dad|Grandma|Grandpa|Tom|Tomek|Ola|Kuba|Maja|Zosia|Ania|Anna|Piotr|Marek|Mr|Mrs)\b/;
const LINK = /\b(because|when|before|after|until|while|as soon as)\b/;

// Past Simple: z twierdzenia robi przeczenie ("neg") albo pytanie ("que"). Gdy wyszłoby nienaturalnie, zwraca null.
export function transform(s, to, verbs) {
  if (kindOf(s) !== "pos" || !single(s) || /^(modal|func)-/.test(s.word ?? "")) return null;
  const i = s.parts.findIndex(hasVerb);
  if (i < 0) return null;
  const verb = s.parts[i];
  let subject = plain(s.parts.slice(0, i)).trim();
  const always = / always$/.test(subject) ? "always " : "";
  subject = subject.replace(/ always$/, "");
  const rest = plain(s.parts.slice(i + 1)).replace(/[.!]$/, "");
  const second = s.parts.findIndex((p, k) => k > i && hasVerb(p));
  const between = second > 0 ? plain(s.parts.slice(i + 1, second)) : rest;
  if (!subject || /,|\b(never|finally|nearly|even|hardly|still|just|only|easily|quickly|and|or)\b/i.test(subject)) return null;
  if (/^(when|after|before|while|although|as soon|if|in|on|at|during|unless|to|who|what|which|whose|how|nobody|somebody|half|all|both|most|some|many|a few|there)\b/i.test(subject) && !(/^there$/i.test(subject) && verb.base === "be")) return null;
  if (/,|\b(but|so|although|however|that|who|which|or|unless|could|would|wouldn't)\b/.test(rest)) return null;
  if (second > 0 && (!LINK.test(between) || /\band\b/.test(between))) return null;
  if (/\b(some\w*|a few|never|nobody|nothing|no|already|hardly|at all|even|both)\b/i.test(rest)) return null;
  if (to === "neg" && /^(every|each)/i.test(subject)) return null;
  if (to === "neg" && /\b(until|a lot of|once|twice|ago)\b/.test(rest)) return null;
  if (to === "que" && /^I$/.test(subject)) return null;
  const low = NAMES.test(subject) ? subject : subject[0].toLowerCase() + subject.slice(1);
  if (verb.base === "be") {
    if (!/^(was|were)$/.test(verb.form)) return null;
    return to === "neg" ? `${subject} ${verb.form}n't${rest}.` : `${verb.form === "was" ? "Was" : "Were"} ${low}${rest}?`;
  }
  if (/[/]|\bnot\b/.test(verb.base) || /^(could|can)\b/.test(verb.base)) return null;
  const known = verbs.get(verb.base) ?? verbs.get(verb.base.split(" ")[0]);
  if (!known) return null;
  return to === "neg" ? `${subject} didn't ${always}${verb.base}${rest}.` : `Did ${low} ${always}${verb.base}${rest}?`;
}

export function makeTask(s, type, { verbs, options = [] } = {}) {
  if (type === "neg" || type === "que") {
    const answer = transform(s, type, verbs);
    return answer && { id: `${s.id}:${type}`, sid: s.id, word: s.word, type, pl: "", source: s.text, answer, accepted: [answer] };
  }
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

/* ---------- Listy zadań (docs/BIBLE.md) ---------- */

export const SIZES = [15, 25];
export const PER_SECTION = 5;
const MIX = 10;

export const SECTIONS = {
  pos: { title: "Twierdzenia (+)", short: "twierdzenia" },
  neg: { title: "Przeczenia (−)", short: "przeczenia" },
  que: { title: "Pytania (?)", short: "pytania" },
  trap: { title: "Pułapki", short: "pułapki" },
  pl: { title: "Z polskiego na angielski", short: "z polskiego" },
  mix: { title: "Które słowo pasuje?", short: "wybór słowa" },
  all: { title: "Wszystko razem", short: "całość" },
  review: { title: "Zdania z błędami", short: "powtórka" }
};
const kindsFor = size => (size === 15 ? ["pos", "neg", "que"] : ["pos", "neg", "que", "trap", "pl"]);

const addForm = s => s.parts.findLast(p => isMark(p) && p.k !== "verb")?.form;

// Opcje do wyboru: przeciwieństwo z tej samej pary, inne formy tego słowa albo słowa z tego samego dodatku
function optionsFor(s, word) {
  if (!word) return [];
  if (word.label.includes(" – ")) {
    const pair = word.label.split(" – ");
    if (pair.includes(addForm(s)?.toLowerCase())) return pair;
  }
  const own = [...new Set(word.sentences.map(addForm).filter(Boolean).map(x => x.toLowerCase()))];
  return own.length > 2 ? own : word.forms ?? [];
}

const TYPES = {
  pos: ["gap", "order", "gap", "order", "gap"],
  neg: ["neg", "gap", "neg", "order", "gap"],
  que: ["que", "gap", "que", "order", "gap"],
  trap: ["choice", "fix", "choice", "fix", "fix"],
  pl: ["translate", "join", "translate", "translate", "join"],
  mix: ["choice"],
  all: ["translate", "fix", "order", "neg", "translate", "gap", "que", "translate", "order", "fix"]
};
// Czym zastąpić rodzaj zadania, do którego zabrakło zdania
const BACKUP = { pos: ["gap", "order", "translate"], neg: ["gap", "order", "neg", "translate", "fix"], que: ["gap", "order", "que", "translate", "fix"], trap: ["fix", "choice"], pl: ["translate"], mix: ["choice", "gap"], all: ["translate", "gap", "order"] };

// Losuje jedną sekcję. Pierwszeństwo: zdania z błędem, potem najrzadziej pokazywane, na końcu te, które przed chwilą tu były.
function drawSection(kind, pool, n, { verbs, words, count, failed, used, last, made, tag }) {
  const rank = new Map(pool.map(s => [s.id, (failed.has(s.id) ? -1000 : 0) + (used.has(s.id) ? 100 : 0) + (last.has(s.id) ? 200 : 0) + (count[s.id] ?? 0) + Math.random() * 0.9]));
  const ordered = [...pool].sort((a, b) => rank.get(a.id) - rank.get(b.id));
  const taken = new Set(), tasks = [];
  const fits = (s, type) => {
    if (type === "neg" || type === "que") return kind === "all" || type === kind;
    if (["pos", "neg", "que"].includes(kind)) return kindOf(s) === kind;
    return true;
  };
  const pull = type => {
    for (const s of ordered) {
      if (taken.has(s.id) || !fits(s, type)) continue;
      const task = makeTask(s, type, { verbs, options: optionsFor(s, words[s.word]) });
      if (!task || task.type !== type || made.has(task.id)) continue; // to samo zadanie nie trafi do dwóch działów
      taken.add(s.id);
      made.add(task.id);
      return { ...task, id: `${task.id}:${tag}` };
    }
    return null;
  };
  for (let i = 0; i < n; i++) {
    const type = TYPES[kind][i % TYPES[kind].length];
    const task = pull(type) ?? BACKUP[kind].reduce((got, t) => got ?? pull(t), null);
    if (task) tasks.push(task);
  }
  tasks.forEach(t => used.add(t.sid));
  return shuffleArray(tasks);
}

const flatWords = lesson => Object.values(lesson.words);
function poolOf(lesson, block) {
  if (block.word) return lesson.words[block.word].sentences;
  if (block.id === "tense") return lesson.tense;
  if (block.id === "all") return [...flatWords(lesson).flatMap(w => w.sentences), ...lesson.tense];
  return flatWords(lesson).filter(w => `${w.addon}-mix` === block.id).flatMap(w => w.sentences);
}

// Struktura bez banku zdań: pięć działów dotychczasowego arkusza, po pięć zadań
export function fromGenerator(structure, size = 25, round = 0) {
  const meta = getBlockMeta(structure);
  const pool = generateWorksheet(structure, 25);
  return ["block1", "block2", "block3", "block4", "block5"].slice(0, size / 5).map(id => ({
    id,
    title: meta[id].title.replace(/^\d+\.\s*/, ""),
    sub: meta[id].subtitle,
    tasks: pool.filter(e => e.block === id).map((e, i) => {
      const base = { id: `gen-${id}-${i}:${round}`, sid: null, word: null, pl: "", answer: e.fullSentence, accepted: e.accepted };
      const hint = e.hint?.replace(/^\(|\)$/g, "");
      if (e.inputType === "choice") return { ...base, type: "choice", parts: [`${e.prefix} `, { k: "verb", form: e.displayAnswer }, ` ${e.suffix}`], slot: 1, right: e.displayAnswer, options: e.options };
      if (e.inputType === "translate") return { ...base, type: "build", pl: e.promptPl };
      return { ...base, type: "gap", parts: [e.prefix ? `${e.prefix} ` : "", { k: "verb", form: e.displayAnswer, base: hint }, ` ${e.suffix}`], gaps: [{ form: e.displayAnswer, base: hint, accepted: e.accepted }] };
    })
  }));
}

export const blockTasks = block => block.sections.flatMap(s => s.tasks);
export const stepTasks = step => (step.blocks ?? []).flatMap(blockTasks);
export const canDraw = block => block.id !== "review" && !block.id.startsWith("review-");

// Losuje całą listę albo wybrane sekcje. Odpowiedzi z wymienionych zadań znikają, opanowane sekcje zostają opanowane.
export function redraw(lesson, stepId, blockId, only, verbs) {
  const step = lesson.steps.find(s => s.id === stepId), block = step.blocks.find(b => b.id === blockId);
  const round = (block.round ?? 0) + 1;
  const change = s => !only || only.includes(s.id);
  const failed = new Set(blockTasks(block).filter(t => lesson.answers[t.id]?.slip).map(t => t.sid).filter(Boolean));
  const answers = { ...lesson.answers }, count = { ...lesson.count };
  let sections;
  if (block.id === "tense" && !lesson.tense.length) {
    const fresh = fromGenerator(lesson.structure, lesson.size, round);
    sections = block.sections.map((s, i) => (change(s) ? fresh[i] : s));
  } else {
    const used = new Set(block.sections.filter(s => !change(s)).flatMap(s => s.tasks).map(t => t.sid));
    const made = new Set(block.sections.filter(s => !change(s)).flatMap(s => s.tasks).map(t => `${t.sid}:${t.type}`));
    const pool = poolOf(lesson, block);
    sections = block.sections.map(s => (change(s) ? { ...s, tasks: drawSection(s.id, pool, s.want, { verbs, words: lesson.words, count, failed, used, last: new Set(s.tasks.map(t => t.sid)), made, tag: `${block.id}.${round}` }) } : s));
  }
  block.sections.filter(change).flatMap(s => s.tasks).forEach(t => delete answers[t.id]);
  sections.filter(change).flatMap(s => s.tasks).forEach(t => { if (t.sid) count[t.sid] = (count[t.sid] ?? 0) + 1; });
  const next = { ...block, round, sections: sections.filter(s => s.tasks.length) };
  const skipped = { ...lesson.skipped };
  delete skipped[blockId];
  return { ...lesson, answers, count, skipped, steps: lesson.steps.map(s => (s.id === stepId ? { ...s, blocks: s.blocks.map(b => (b.id === blockId ? next : b)) } : s)) };
}

// words: { [addonId]: [słowo, ...] } w kolejności ćwiczenia; siblings: wszystkie słowa dodatku na tym poziomie (do opcji)
export function buildLesson({ structure, level, size = 25, tense = [], words = {}, siblings = {}, reading, verbs }) {
  const chosen = ADDONS.flatMap(a => (words[a.id] ?? []).map(w => ({
    ...w, forms: [...new Set((siblings[a.id] ?? words[a.id]).flatMap(x => (x.sentences ?? []).map(addForm)).filter(Boolean).map(x => x.toLowerCase()))].slice(0, 24)
  })));
  const list = (id, word = null) => ({ id, word, sections: kindsFor(size).map(k => ({ id: k, title: SECTIONS[k].title, want: PER_SECTION, tasks: [] })) });
  const one = (id, kind) => ({ id, sections: [{ id: kind, title: SECTIONS[kind].title, want: MIX, tasks: [] }] });

  const steps = [{ id: "tense", kind: "tasks", name: "Sam czas", blocks: [tense.length ? list("tense") : { id: "tense", sections: fromGenerator(structure, size) }] }];
  for (const { id, name } of ADDONS) {
    const mine = chosen.filter(w => w.addon === id);
    if (mine.length) steps.push({ id, kind: "tasks", name, blocks: [...mine.map(w => list(w.id, w.id)), ...(mine.length > 1 ? [one(`${id}-mix`, "mix")] : [])] });
  }
  if (chosen.length) steps.push({ id: "all", kind: "tasks", name: "Wszystko razem", blocks: [one("all", "all")] });
  if (reading) steps.push({ id: "reading", kind: "reading", name: "Czytanka", reading }, { id: "verbs", kind: "verbs", name: "Czasowniki z czytanki", reading });
  steps.push({ id: "summary", kind: "summary", name: "Podsumowanie" });

  // Lekcja nosi własne słowa i zdania, więc działa po odświeżeniu i po zmianie banku.
  let lesson = { v: 2, id: Date.now().toString(36), structure, level, size, steps, tense, words: Object.fromEntries(chosen.map(w => [w.id, w])), count: {}, answers: {}, mistakes: {}, mastered: {}, skipped: {}, seen: {} };
  for (const step of steps) for (const b of step.blocks ?? []) if (b.sections.some(s => s.want)) lesson = redraw(lesson, step.id, b.id, null, verbs);
  return lesson;
}

/* ---------- Postęp: sekcja jest opanowana, gdy w jednym losowaniu najwyżej 1 błąd na 5 zadań ---------- */

export function sectionState(lesson, block, section) {
  const got = section.tasks.map(t => lesson.answers[t.id] ?? {});
  const done = got.filter(a => a.state).length, slips = got.filter(a => a.slip).length;
  const passed = done === section.tasks.length && slips <= Math.floor(section.tasks.length / 5);
  return { done, max: section.tasks.length, ok: got.filter(a => a.state && !a.slip).length, passed, mastered: Boolean(lesson.mastered[`${block.id}/${section.id}`]) || passed };
}
export const blockMastered = (lesson, block) => block.sections.every(s => sectionState(lesson, block, s).mastered);
export const blockDone = (lesson, block) => Boolean(lesson.skipped[block.id]) || blockMastered(lesson, block) || blockTasks(block).every(t => lesson.answers[t.id]?.state);
export const stepDone = (lesson, step) => (step.kind === "tasks" ? step.blocks.every(b => blockDone(lesson, b)) : Boolean(lesson.seen[step.id]));

export const plTasks = n => `${n} ${n === 1 ? "zadanie" : n % 10 > 1 && n % 10 < 5 && !(n % 100 > 11 && n % 100 < 15) ? "zadania" : "zadań"}`;
export const addonTasks = (words, size) => words * size + (words > 1 ? MIX : 0);
export const ALL_TASKS = MIX;

/* ---------- Zdania od Claude ---------- */

// Przyjmujemy tylko słowa z co najmniej 6 zdaniami, w tym z przeczeniem i pytaniem.
export function cleanWords(data, { structure, level, addon, labels, stamp = "" }) {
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
      return good ? { id: `c${stamp}-${structure}-${level}-${id}-${i}`, word: id, parts, text, pl: str(x.pl, 250), alts: (Array.isArray(x.alt) ? x.alt : []).map(a => strip(str(a, 200))).filter(Boolean) } : null;
    }).filter(Boolean);
    if (sentences.length < 6 || new Set(sentences.map(kindOf)).size < 2) return null;
    const first = sentences.findIndex(x => kindOf(x) === "pos");
    const models = sentences.length > 8 && first >= 0 ? [sentences.splice(first, 1)[0].parts] : [];
    return { id, addon, label, pl: str(w.pl, 60), rule: str(w.rule, 250), models, sentences };
  }).filter(Boolean);
}
