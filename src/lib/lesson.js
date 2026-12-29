// Lekcja: bank zdań -> zadania -> kroki. Czyste funkcje bez Reacta, sprawdzane w tests/lesson.test.js.
import { ADDONS, FREE, isOwnTopic } from "../data/addons.js";
import { isAnswerCorrect } from "./answers.js";
import { generateWorksheet, getBlockMeta, shuffleArray } from "./generator.js";
import { LEVELS, parseText } from "./content.js";
import { baseVerb, regularPast, thirdPerson, verbsFromReading } from "./verbs.js";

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

// Zdania ze wspólnego banku są w różnych czasach, więc czas rozpoznajemy po formie
export function guessTense(parts) {
  const p = parts.find(x => typeof x !== "string" && x.k !== "add");
  if (!p) return "present_simple";
  const f = p.form.toLowerCase(), last = p.base.replace(/\([^)]*\)/g, "").split(/[/+]/).at(-1).replace(/\bnot\b/, "").trim();
  if (/\b(will|won't)\b|'ll\b/.test(f)) return "future_simple";
  if (/\bgoing to\b/.test(f)) return "going_to";
  if (/\b(am|is|are|isn't|aren't)\b|'(m|re)\b/.test(f)) return /\w{2,}ing\b/.test(f) ? "present_continuous" : "present_simple";
  if (/\b(was|were|wasn't|weren't)\b/.test(f)) return /\w{2,}ing\b/.test(f) ? "past_continuous" : "past_simple";
  if (/\b(did|didn't)\b/.test(f)) return "past_simple";
  if (/^(has|have|hasn't|haven't)\b/.test(f) && !/^have\b/.test(last)) return "present_perfect";
  if (/^(had|hadn't)\b/.test(f) && !/^have\b/.test(last)) return "past_perfect";
  return /^(do|does|don't|doesn't)\b/.test(f) || f === last || f === thirdPerson(last) ? "present_simple" : "past_simple";
}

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
      else if (line.startsWith("! ")) word.models.push(parseSentence(line.slice(2).replace(/^(.*?) >> /, "– $1 – ")));
      else if (line.startsWith("x ")) list.at(-1).bad = line.slice(2);
      else if (line.startsWith("& ")) list.at(-1).join = line.slice(2);
      else if (line.startsWith("~ ")) list.at(-1).alts.push(strip(line.slice(2)));
      else {
        const [ask, said] = line.split(" >> "); // kwestia rozmówcy >> odpowiedź ucznia
        const [en, rest = ""] = (said ?? ask).split(" = ");
        const [plText, ...alts] = rest.split(" ~ ");
        const parts = parseSentence(en);
        list.push({ id: `${structure}-${level}-${addon}-${slug(label ?? "")}-${list.length}`, word: addon === "tense" ? null : word.id, st: structure === "any" ? guessTense(parts) : structure, own: structure, parts, text: plain(parts), pl: plText.trim(), alts: alts.map(strip), ...(said ? { ctx: strip(ask) } : {}) });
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

const SWAP = { was: "were", were: "was", "wasn't": "weren't", "weren't": "wasn't", am: "is", is: "are", are: "is", "isn't": "aren't", "aren't": "isn't", has: "have", have: "has", "hasn't": "haven't", "haven't": "hasn't", do: "does", does: "do", "don't": "doesn't", "doesn't": "don't" };
const swapFirst = form => {
  const [first, ...rest] = form.split(" ");
  const other = SWAP[first.toLowerCase()];
  return other ? [/^[A-Z]/.test(first) ? other[0].toUpperCase() + other.slice(1) : other, ...rest].join(" ") : null;
};
const isPerfect = st => /perfect/.test(st ?? "");

// Typowy błąd ucznia w jednym czasowniku: goed, didn't went, she drink, is sleep, has went, will comes
export function wrongForm({ form, base }, verbs, st, strict = false) {
  if (/\(passive\)/.test(base)) return swapFirst(form) ?? form.replace(/\b[a-z]+$/, base.split("/").at(-1).replace(/\([^)]*\)|\bnot\b/g, "").trim()); // The rooms is cleaned, It will be sell
  if (/\bhave got\b/.test(base) && /^(has|have|hasn't|haven't)\b/i.test(form)) return swapFirst(form);
  const v1 = base.split("/").at(-1).split("+").at(-1).replace(/\b(not|still|never|always|probably|just|already)\b/g, "").trim();
  const [head, ...rest] = v1.split(" ");
  const v = verbs.get(v1) ?? verbs.get(head);
  if (!v) return null;
  const low = form.toLowerCase();
  if (v.v1 === "be" && /^(am|is|are|was|were|isn't|aren't|wasn't|weren't)( \S+)*$/.test(low) && !/\bbeing$/.test(low)) return swapFirst(form);
  if (v.v1 === "have" && isPerfect(st) && /^(has|have)$/.test(low)) return swapFirst(form);
  if (v.v1 === "be") return null;
  const tail = verbs.get(v1) ? "" : rest.length ? " " + rest.join(" ") : "";
  const now = v.v1 + tail, past = v.v2[0] + tail, third = thirdPerson(v.v1) + tail, done = v.v3[0] + tail;
  const end = (from, to) => (form.endsWith(from) && from !== to ? form.slice(0, -from.length) + to : null);
  if (/\bgoing to\b/.test(low)) return form.replace("going to", "going");
  if (/^(am|is|are|was|were|isn't|aren't|wasn't|weren't|'m)\b/.test(low) && /ing\b/.test(low)) return form.replace(/\b[a-z]+ing\b/, v.v1);
  if (/^(will|won't)\b/.test(low)) return end(now, third);
  if (/^(has|have|had|hasn't|haven't|hadn't)\b/.test(low) && form !== done && form !== past && form.endsWith(done)) return end(done, past) ?? (/^had/.test(low) ? null : swapFirst(form));
  if (/\bdid(n't)?\b/.test(low)) return end(now, past);
  if (/^(does|doesn't)\b/.test(low)) return end(now, third);
  if (/^(do|don't) /.test(low) && form !== now) return swapFirst(form);
  if (form === third && third !== now) return now;
  if (form === now && st === "present_simple") return third;
  if (isPerfect(st) && form === done) return done !== past ? past : null;
  if (form !== past || past === now) return null;
  if (!v.irregular || v1.includes(" ")) return strict ? null : now; // bez tłumaczenia „We walk home” nie jest błędem
  const goed = regularPast(v.v1, /^[^aeiou]*[aeiou][bdgmnpt]$|get$/.test(v.v1));
  return v.v2.includes(goed) ? now : goed;
}

// She can to ride, He have to go, They must sleeping
const MODAL_SLIPS = { "has to": "have to", "have to": "has to", "needs to": "need to", "need to": "needs to", "don't have to": "doesn't have to", "doesn't have to": "don't have to", "don't need to": "doesn't need to", "doesn't need to": "don't need to", "didn't have to": "didn't had to", "would like": "would likes", "wouldn't like": "wouldn't likes" };
function wrongModal(s) {
  if (!/^modal-/.test(s.word ?? "") || s.own === "past_simple") return null;
  const i = s.parts.findIndex(p => typeof p !== "string" && p.k !== "verb"), { form, k } = s.parts[i];
  const slip = k === "both"
    ? form.replace(/\b(must|can|can't|might|might not)( \w+)? (be|have been) (\w+ing)$/, (_, a, b = "", c, d) => `${a}${b} ${c === "be" ? "" : "been "}${d}`).replace(/\bhad to\b/, "must").replace(/\bbeen able to\b/, "could")
    : MODAL_SLIPS[form] ?? (/^(do|does|did) /i.test(form) ? form.replace(/^(do|does|did) /i, x => ({ do: "Does ", does: "Do ", did: "Do " })[x.trim().toLowerCase()]).replace(/^\w/, c => (/^[A-Z]/.test(form) ? c : c.toLowerCase())) : /^(can|could|must|should|might)('t|n't| not)?$/.test(form) && /^ [a-z]/.test(s.parts[i + 1] ?? "") ? form + " to" : null);
  return slip && slip !== form ? plain(s.parts.map((p, n) => (n === i ? { form: slip } : p))) : null;
}

/* Rodzaj zdania liczymy po czasie, a nie po całym tekście: „Can I have a pen? I forgot mine.” to twierdzenie. */
export function kindOf(s) {
  const modal = /^modal-/.test(s.word ?? "") && s.own !== "past_simple"; // tu ćwiczymy zwrot modalny, więc liczy się on, a nie zdanie obok
  const marks = modal ? p => isMark(p) && p.k !== "verb" : s.parts.some(hasVerb) ? hasVerb : isMark;
  let pos = 0, neg = false, que = false;
  for (const p of s.parts) {
    const text = typeof p === "string" ? p : p.form;
    pos += text.length;
    if (isMark(p) && p.k === "add" && /n't\b|\bnot\b/.test(p.form)) neg = true;
    if (!marks(p)) continue;
    if (/n't\b|\bnot\b/.test(p.form)) neg = true;
    if (/^[^.!?]*\?/.test(s.text.slice(pos))) que = true;
  }
  return que ? "que" : neg ? "neg" : "pos";
}

const NAMES = /^(I|Mum|Dad|Grandma|Grandpa|Tom|Tomek|Ola|Kuba|Maja|Zosia|Ania|Anna|Piotr|Marek|Adam|Kasia|Mr|Mrs|Ms|Dr|Poland)\b/;
const LINK = /\b(because|if|when|whenever|before|after|until|while|as soon as|as|since|by the time)\b/;
const FREQ = / (always|usually|often|sometimes)$/;
// Podmiot w zdaniach z czytanek: zaimek, krótka grupa z rodzajnikiem albo imię. Reszta za często zaczyna się od okolicznika.
const READING_SUBJECT = /^(?:he|she|it|we|they|you|(?:the|my|our|his|her|their)(?: (?!next|last|first|other|same|whole|morning|day|week|evening|night|year|month|time)[a-z]+){1,2}|(?:Mr|Mrs|Ms|Dr) [A-Z][a-z]+)$/i;

const MODAL = {
  can: ["can't", "Can"], could: ["couldn't", "Could"], should: ["shouldn't", "Should"], "would like": ["wouldn't like", "Would", "like"],
  "have to": ["don't have to", "Do", "have to"], "has to": ["doesn't have to", "Does", "have to"], "had to": ["didn't have to", "Did", "have to"], "need to": ["don't need to", "Do", "need to"], "needs to": ["doesn't need to", "Does", "need to"]
};
function turnModal(s, to) {
  const i = s.parts.findIndex(isMark), subject = plain(s.parts.slice(0, i)).trim(), [neg, help, again] = MODAL[s.parts[i].form] ?? [];
  const rest = plain(s.parts.slice(i + 1)).replace(/[.!]$/, "");
  if (!neg || !subject || (to === "que" && subject === "I") || /,|\b(what|who|that|if|there|nobody|then|always|also|only)\b/i.test(subject)) return null;
  if (/,|\b(but|so|because|or|and|some(?!times)\w*|both|already|just|please|until|before)\b/.test(rest)) return null;
  const low = NAMES.test(subject) ? subject : subject[0].toLowerCase() + subject.slice(1);
  return to === "neg" ? `${subject} ${neg}${rest}.` : `${help} ${low}${again ? " " + again : ""}${rest}?`;
}
// „She has got a cold and is staying in bed.”, „We can go out because…”: zamieniamy tylko pierwszą część
export function shorten(s) {
  if (!/^(modal-|cons-have-got)/.test(s.word ?? "")) return s;
  const parts = [];
  for (const [k, p] of s.parts.entries()) {
    const cut = typeof p === "string" && k > 1 ? p.match(/^(.*?),? (because|but|so|and|that)\b/) : null;
    if (cut) { parts.push(cut[1] + "."); return { ...s, parts, text: plain(parts) }; }
    parts.push(p);
  }
  return s;
}

// Z twierdzenia robi przeczenie ("neg") albo pytanie ("que") w każdym czasie. Gdy wyszłoby nienaturalnie, zwraca null.
export function transform(s, to, verbs) {
  if (kindOf(s) !== "pos" || !single(s) || s.ctx || /^(func|talk|build)-/.test(s.word ?? "")) return null;
  if (/^modal-/.test(s.word ?? "") && s.parts.find(isMark)?.k === "add") return turnModal(s, to);
  if (/^modal-/.test(s.word ?? "") && s.own === "past_simple") return null;
  const i = s.parts.findIndex(hasVerb);
  if (i < 0 || s.parts.slice(0, i).some(p => isMark(p) && /^(if|although|unless)$/i.test(p.form))) return null;
  const verb = { ...s.parts[i], base: s.parts[i].base.replace(/ \+ /g, " ") };
  let subject = plain(s.parts.slice(0, i)).trim();
  const freq = subject.match(FREQ)?.[1] ?? "";
  if (freq) subject = subject.slice(0, -freq.length - 1);
  if (/^time-/.test(s.word ?? "") && s.parts.slice(0, i).some(p => isMark(p) && p.form !== freq)) return null; // zdanie zaczyna się od określenia czasu
  if (!subject || /\S (I|we|he|she|they|you|it)$/i.test(subject) || /\bprobably\b/.test(verb.form) || /,|\b(who|that|never|finally|nearly|even|hardly|rarely|still|just|only|easily|quickly|probably|and|or)\b/i.test(subject)) return null;
  if (/^(when|after|before|while|although|as soon|if|in|on|at|during|unless|to|who|what|which|whose|how|nobody|somebody|half|all|both|most|some|many|a few|there)\b/i.test(subject) && !(/^there$/i.test(subject) && verb.base === "be")) return null;
  if (s.reading && !READING_SUBJECT.test(subject)) return null;

  // Czasownik posiłkowy: is sleeping, has lost, will come, is going to, a także rozdzielone „has [already] left”
  const [w1, ...others] = verb.form.split(" ");
  const next = s.parts.findIndex((p, k) => k > i && hasVerb(p));
  const glued = next > 0 && s.parts.slice(i + 1, next).every(p => (isMark(p) ? !/^(and|or)$/i.test(p.form) : !p.trim()));
  const mainHave = /^(has|have|had)$/.test(w1) && (verb.base === "have" ? !others.length && !glued : /^have (?!got\b)/.test(verb.base) && !/^\w+ had to\b/.test(verb.form));
  const aux = /^(am|is|are|was|were|has|have|had|will|must|might|can)$/.test(w1) && !mainHave && (verb.base === "be" || others.length || glued);
  const from = glued ? next : i;
  const rest = plain(s.parts.slice(i + 1)).replace(/[.!]$/, "");
  const tail = plain(s.parts.slice(from + 1)).replace(/[.!]$/, "").replace("sooner or later", "");
  const second = s.parts.findIndex((p, k) => k > from && hasVerb(p));
  const between = second > 0 ? plain(s.parts.slice(from + 1, second)) : tail;
  if (/,|\b(but|so|although|however|that|who|which|or|unless|could|would|wouldn't)\b/.test(tail.replace(/so far|at that (time|moment)/, ""))) return null;
  if (second > 0 && (!LINK.test(between) || /\band\b/.test(between))) return null;
  if (/\b(some(?!times)\w*|a few|never|nobody|nothing|no|hardly|rarely|at all|even|both|probably)\b/i.test(rest)) return null;
  if (to === "neg" && (freq === "sometimes" || /^(every|each)/i.test(subject))) return null;
  if (to === "neg" && /\b(until|a lot of|once|twice|several|ago|already|just|still|sometimes|from time to time|most of the time|sooner or later|one day|more and more|so far)\b/.test(rest)) return null;
  if (to === "neg" && /\band\b|\bas well\b/.test(rest)) return null;
  if (to === "que" && /^I$/.test(subject)) return null;
  if (to === "neg" && /\b(already|just)\b/.test(verb.form) || /\ba little\b/.test(rest)) return null;

  const low = NAMES.test(subject) ? subject : subject[0].toLowerCase() + subject.slice(1);
  const adv = freq ? `${freq} ` : "";
  if (aux) {
    if (/^(must|might|can)$/.test(w1)) return null; // zgadywanie: przeczenia i pytania piszemy osobno
    const more = (others.length ? " " + others.join(" ") : "") + rest;
    if (to === "que") return `${w1[0].toUpperCase()}${w1.slice(1)} ${low}${freq ? " " + freq : ""}${more}?`;
    return `${w1 === "am" ? "I'm not" : `${subject} ${w1 === "will" ? "won't" : w1 + "n't"}`}${freq ? " " + freq : ""}${more}.`;
  }
  if (/[/(]|\bnot\b/.test(verb.base) || /^(could|can|will|would|should|must|may|might)\b/.test(verb.base)) return null;
  const known = verbs.get(verb.base.split(" ")[0]) ?? verbs.get(verb.base);
  if (!known || known.v1 === "be") return null;
  const word = verb.form.split(" ")[0], third = thirdPerson(known.v1);
  const past = known.v2.includes(word) && (word !== known.v1 || s.st === "past_simple");
  const help = past ? "did" : word === third ? "does" : word === known.v1 && !known.v2.includes(word) || s.st === "present_simple" ? "do" : null;
  if (!help) return null;
  return to === "neg" ? `${subject} ${help}n't ${adv}${verb.base}${rest}.` : `${help[0].toUpperCase()}${help.slice(1)} ${low} ${adv}${verb.base}${rest}?`;
}

// Określenia o prawie tym samym znaczeniu: nie stoją obok siebie w zadaniu z wyborem
const SAME = [
  ["now", "right now", "at the moment", "currently", "these days"], ["while", "as", "when", "whenever"], ["finally", "in the end"], ["before", "by the time", "until"],
  ["soon", "later", "one day"], ["often", "usually", "always", "most of the time"], ["sometimes", "from time to time"], ["recently", "just", "already"], ["after", "as soon as", "when"], ["still", "always"], ["the whole time", "the whole way", "the whole evening"],
  ["must", "have to", "has to", "need to", "needs to"], ["can't", "mustn't", "couldn't"], ["can", "could", "might"], ["don't have to", "doesn't have to", "don't need to", "doesn't need to", "needn't"], ["had to", "must"],
  ["and", "as well", "too"], ["but", "however", "although", "instead"], ["so", "that's why", "is that why"], ["unless", "if", "in case"],
  ["well", "you know", "i guess"], ["to be honest", "actually"], ["by the way", "anyway"], ["really?", "me too", "me neither"],
  ["i think", "in my opinion", "if you ask me", "i guess"], ["first", "first of all"], ["the thing is", "another thing is"]
];

export function makeTask(s, type, { verbs, options = [] } = {}) {
  if (type === "neg" || type === "que") {
    const from = s.parts && kindOf(s) === "pos" && single(s) ? shorten(s) : null;
    const answer = from && transform(from, type, verbs);
    return answer && { id: `${s.id}:${type}`, sid: s.id, word: s.word, type, pl: "", source: from.text, answer, accepted: [answer] };
  }
  if (type === "forms" || type === "mean") {
    const v = s.verb;
    if (!v) return null;
    const own = { id: `${s.id}:${type}`, sid: s.id, word: null, type, v1: v.v1, pl: v.pl, text: v.text };
    return type === "forms"
      ? { ...own, answer: `${v.v1}, ${v.v2.join("/")}, ${v.v3.join("/")}`, forms: [v.v2, v.v3], accepted: [] }
      : { ...own, answer: v.v1, accepted: [v.v1, ...v.same] };
  }
  if (!s.parts || (type === "order" && s.reading)) return null; // bez tłumaczenia układanka miewa kilka rozwiązań
  const base = { id: `${s.id}:${type}`, sid: s.id, word: s.word, type, pl: s.pl, answer: s.text, accepted: [s.text, ...s.alts], ...(s.ctx ? { ctx: s.ctx } : {}) };
  if (type === "gap") {
    if (/^modal-/.test(s.word ?? "")) { // w lukach jest też sam zwrot modalny, a tłumaczenie mówi, jaki ma być sens
      const hint = s.word.slice(6).replace(/-/g, " ");
      const parts = s.parts.map(p => (isMark(p) && p.k === "add" ? { k: "both", form: p.form, base: hint } : p));
      return { ...base, showPl: true, parts, gaps: parts.filter(hasVerb).map(p => ({ form: p.form, base: p.base })) };
    }
    if (!s.parts.some(hasVerb)) return null;
    return { ...base, ...(s.own === "any" ? { showPl: true } : {}), parts: s.parts, gaps: s.parts.filter(hasVerb).map(p => ({ form: p.form, base: p.base })) };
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
    const bad = s.bad ?? wrongModal(s);
    if (bad) return bad === s.text ? null : { ...base, wrong: bad };
    const i = s.parts.findIndex(p => hasVerb(p) && wrongForm(p, verbs, s.st, s.reading));
    if (i < 0) return null;
    const wrong = plain(s.parts.map((p, k) => (k === i ? { form: wrongForm(p, verbs, s.st, s.reading) } : p)));
    return { ...base, wrong };
  }
  if (type === "choice") {
    const at = s.parts.findLastIndex(p => isMark(p) && p.k !== "verb");
    if (at < 0 || (s.parts[at].k === "both" && /^(modal|cons)-/.test(s.word ?? ""))) return null; // te formy ćwiczą luki i poprawianie błędów
    const right = s.parts[at].form;
    const upper = /^[A-Z]/.test(right) && !/^I\b/.test(right);
    const fit = o => (/^I\b/.test(o) ? o : upper ? o[0].toUpperCase() + o.slice(1) : o[0].toLowerCase() + o.slice(1));
    const wrong = [...new Set(shuffleArray(options).map(o => fit(o).replace(/\b(mon|tues|wednes|thurs|fri|satur|sun)day|\bchristmas/g, x => x[0].toUpperCase() + x.slice(1))))].filter(o => o.toLowerCase() !== right.toLowerCase() && !SAME.some(g => g.includes(o.toLowerCase()) && g.includes(right.toLowerCase()))).slice(0, 2);
    if (!wrong.length) return null;
    return { ...base, parts: s.parts, slot: at, right, options: shuffleArray([right, ...wrong]), accepted: [right] };
  }
  return s.pl ? { ...base, type: "translate" } : null;
}

// „was/were” i „was, were” też są dobre: każda wpisana forma musi pasować
const allForms = (value, forms) => {
  const list = (value ?? "").split(/\s*[/,]\s*|\s+or\s+/).filter(Boolean);
  return list.length > 0 && list.every(x => isAnswerCorrect(x, forms));
};

export function checkTask(task, value) {
  if (task.type === "forms") return task.forms.every((f, i) => allForms(value?.[i], f));
  if (task.type === "gap") return task.gaps.every((g, i) => isAnswerCorrect(value?.[i], g.accepted ?? [g.form]));
  if (task.type === "choice") return value === task.right;
  if (task.type === "order") return isAnswerCorrect((value ?? []).map(i => task.chunks[i]).join(" "), task.accepted);
  return isAnswerCorrect(value, task.accepted);
}
export const isFilled = (task, value) =>
  task.type === "forms" ? task.forms.every((_, i) => value?.[i]?.trim()) : task.type === "gap" ? task.gaps.every((_, i) => value?.[i]?.trim()) : task.type === "order" ? value?.length === task.chunks.length : task.type === "fix" ? Boolean(value?.trim()) && value.trim() !== task.wrong : Boolean(value?.trim?.());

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
  review: { title: "Zdania z błędami", short: "powtórka" },
  forms: { title: "Trzy formy", short: "trzy formy" },
  mean: { title: "Znaczenie", short: "znaczenie" },
  text: { title: "Zdania z tekstu", short: "zdania z tekstu" }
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
  forms: ["forms"],
  mean: ["mean"],
  text: ["gap"],
  all: ["translate", "fix", "order", "neg", "translate", "gap", "que", "translate", "order", "fix"]
};
// Czym zastąpić rodzaj zadania, do którego zabrakło zdania
const BACKUP = { pos: ["gap", "order", "translate"], neg: ["gap", "order", "neg", "translate", "fix"], que: ["gap", "order", "que", "translate", "fix"], trap: ["fix", "choice"], pl: ["translate"], mix: ["choice", "gap"], all: ["translate", "gap", "order"], forms: [], mean: [], text: [] };

// Losuje jedną sekcję. Pierwszeństwo: zdania z błędem, potem najrzadziej pokazywane, na końcu te, które przed chwilą tu były.
function drawSection(kind, pool, n, { verbs, words, count, failed, used, last, made, tag }) {
  const rank = new Map(pool.map(s => [s.id, (failed.has(s.id) ? -1000 : 0) + (used.has(s.id) ? 100 : 0) + (last.has(s.id) ? 200 : 0) + (s.late ?? 0) + (count[s.id] ?? 0) + Math.random() * 0.9]));
  const ordered = [...pool].sort((a, b) => rank.get(a.id) - rank.get(b.id));
  const taken = new Set(), tasks = [];
  const fits = (s, type) => {
    if (type === "neg" || type === "que") return kind === "all" || type === kind;
    if (["pos", "neg", "que"].includes(kind)) return s.parts && kindOf(s) === kind;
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
function poolOf(lesson, block, section) {
  if (block.id === "verbs") return lesson.verbPool[section] ?? lesson.verbPool[section === "text" ? "reading" : "all"];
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
    sections = block.sections.map(s => (change(s) ? { ...s, tasks: drawSection(s.id, poolOf(lesson, block, s.id), s.want, { verbs, words: lesson.words, count, failed, used, last: new Set(s.tasks.map(t => t.sid)), made, tag: `${block.id}.${round}` }) } : s));
  }
  block.sections.filter(change).flatMap(s => s.tasks).forEach(t => delete answers[t.id]);
  sections.filter(change).flatMap(s => s.tasks).forEach(t => { if (t.sid) count[t.sid] = (count[t.sid] ?? 0) + 1; });
  const next = { ...block, round, sections: sections.filter(s => s.tasks.length) };
  const skipped = { ...lesson.skipped };
  delete skipped[blockId];
  return { ...lesson, answers, count, skipped, steps: lesson.steps.map(s => (s.id === stepId ? { ...s, blocks: s.blocks.map(b => (b.id === blockId ? next : b)) } : s)) };
}

/* ---------- Czasowniki z czytanki: też pełna lista ---------- */

const VERB_SECTIONS = { 15: [["forms", 10], ["mean", 5], ["text", 5], ["neg", 5], ["que", 5]], 25: [["forms", 10], ["mean", 10], ["text", 10], ["neg", 5], ["que", 5], ["trap", 5], ["pl", 5]] };

export function sentencesFromReading(reading) {
  const out = [];
  for (const paragraph of reading.paragraphs) {
    let now = [];
    const push = () => {
      const text = plain(now).trim();
      if (now.some(hasVerb) && /^[A-Z].*[.!?]$/.test(text) && !/["“”]/.test(text) && text.split(" ").length <= 16) out.push({ id: `r${out.length}-${reading.id}`, word: null, st: reading.structure, reading: true, parts: now, text, pl: "", alts: [] });
      now = [];
    };
    for (const p of parseText(paragraph)) {
      if (typeof p !== "string") { now.push({ k: "verb", form: p.form, base: p.base }); continue; }
      const bits = p.split(/(?<=[.!?]["”’]?)\s+/);
      bits.forEach((bit, i) => {
        if (i) push();
        if (bit) now.push(bit);
      });
    }
    push();
  }
  return out;
}

const glosses = pl => pl.replace(/\([^)]*\)/g, "").split(/[,;/]/).map(x => x.trim()).filter(Boolean);

// Zdania z banków z tymi samymi czasownikami: dokładają przeczenia, pytania i tłumaczenia, których w czytance jest za mało
function bankSentences(banks, reading, known, verbs) {
  const top = LEVELS.indexOf(reading.level), groups = { pos: [], neg: [], que: [] };
  for (const b of banks.filter(x => LEVELS.indexOf(x.level) <= top)) {
    for (const s of [...b.tense, ...b.words.filter(w => !["modal", "func", "idiom"].includes(w.addon)).flatMap(w => w.sentences)]) {
      if (single(s) && s.parts.some(p => hasVerb(p) && known.has(verbs.get(baseVerb(p.base))?.v1))) groups[kindOf(s)].push({ ...s, word: null, late: b.structure === reading.structure ? 1 : 4 });
    }
  }
  return Object.values(groups).flatMap(g => shuffleArray(g).sort((x, y) => x.late - y.late).slice(0, 30));
}

// Dokłada do lekcji (albo tworzy samodzielnie) listę zadań z czasowników czytanki.
export function addVerbs(lesson, reading, verbs, banks = []) {
  const list = verbsFromReading(reading, verbs), known = new Set(list.map(v => v.v1)), own = sentencesFromReading(reading);
  const pool = id => list.map(({ v1, v2, v3, pl, irregular, before, slot, after }) => ({
    id: `${id}-${v1.replace(/ /g, "-")}`, late: irregular ? 0 : 1.5,
    verb: { v1, v2, v3, pl, text: [before.split(/["“”]/).at(-1).trimStart().replace(/^[a-z]/, x => x.toUpperCase()), slot, after.split(/["“”]/)[0].replace(/,$/, ".")], same: id === "mean" ? [...verbs.values()].filter(x => x.v1 !== v1 && glosses(x.pl).some(g => glosses(pl).includes(g))).map(x => x.v1) : [] }
  }));
  const verbPool = { forms: pool("forms"), mean: pool("mean"), reading: own, all: [...own, ...bankSentences(banks, reading, known, verbs)] };
  const block = { id: "verbs", word: null, sections: VERB_SECTIONS[lesson.size].map(([id, want]) => ({ id, title: SECTIONS[id].title, want, tasks: [] })) };
  const step = { id: "verbs", kind: "tasks", name: "Czasowniki z czytanki", reading: reading.id, title: reading.title, blocks: [block] };
  return redraw({ ...lesson, verbPool, steps: lesson.steps.map(s => (s.id === "verbs" ? step : s)) }, "verbs", "verbs", null, verbs);
}
const EMPTY = { count: {}, answers: {}, mistakes: {}, mastered: {}, skipped: {}, seen: {} };
export const verbsLesson = (reading, verbs, banks) => addVerbs({ ...EMPTY, v: 3, structure: reading.structure, level: reading.level, size: 25, steps: [{ id: "verbs" }], tense: [], words: {} }, reading, verbs, banks);
export const verbTasks = size => VERB_SECTIONS[size].reduce((n, x) => n + x[1], 0);

/* ---------- Określenia czasu ---------- */

const PAIRS = { ps_vs_pc: ["present_simple", "present_continuous"], past_s_vs_c: ["past_simple", "past_continuous"], mix: ["present_simple", "present_continuous", "past_simple", "past_continuous", "present_perfect", "future_simple", "going_to"] };

// Bank czasu na tym poziomie albo najbliższym niższym (na B2 służą słowa z B1)
export const bankFor = (banks, structure, level) => banks.filter(b => b.structure === structure && LEVELS.indexOf(b.level) <= LEVELS.indexOf(level)).sort((a, b) => LEVELS.indexOf(b.level) - LEVELS.indexOf(a.level))[0];

const wordsIn = (banks, structure, level, addon) => bankFor(banks.filter(b => b.words.some(w => w.addon === addon)), structure, level);
const byLabel = list => list.filter((w, i) => list.findIndex(o => o.label === w.label) === i);
// Słowa dodatku do wybranego czasu. Najpierw z tego poziomu, a w modalnych, if, spójnikach i zwrotach do rozmowy potem też łatwiejsze.
// Porównania dwóch czasów biorą słowa z obu, Mega Mix po dwa z każdego czasu, a spójniki i zwroty do rozmowy są ze wspólnego banku.
export function addonWords(banks, structure, level, addon) {
  if (isOwnTopic(addon, structure)) return [];
  const upTo = id => banks.filter(b => b.structure === id && LEVELS.indexOf(b.level) <= LEVELS.indexOf(level)).sort((a, b) => LEVELS.indexOf(b.level) - LEVELS.indexOf(a.level)).flatMap(b => b.words.filter(w => w.addon === addon));
  const exact = () => banks.find(b => b.structure === structure && b.level === level)?.words.filter(w => w.addon === addon) ?? [];
  if (FREE.includes(addon)) {
    const shared = upTo("any").map(w => ({ ...w, sentences: w.sentences.map(s => ({ ...s, late: (PAIRS[structure] ?? [structure]).includes(s.st) ? 0 : 1.5 })) })); // najpierw zdania w wybranym czasie
    return byLabel([...exact(), ...shared]);
  }
  if (!["time", "modal", "cons"].includes(addon)) return exact();
  const all = [];
  for (const id of PAIRS[structure] ?? [structure]) {
    const mine = (addon === "time" ? wordsIn(banks, id, level, addon)?.words ?? [] : byLabel(upTo(id))).filter(w => w.addon === addon && !all.some(o => o.label === w.label));
    all.push(...(structure === "mix" ? mine.slice(0, 2) : mine));
  }
  return all;
}
export const timeWords = (banks, structure, level) => addonWords(banks, structure, level, "time");
// „Sam czas”: własne zdania czasu, a gdy ich nie ma, zdania z określeniami czasu. Pusta lista = zadania z generatora.
export function tenseSentences(banks, structure, level) {
  const bank = wordsIn(banks, structure, level, "time") ?? bankFor(banks, structure, level);
  return bank?.tense.length ? bank.tense : (bank?.words ?? []).filter(w => w.addon === "time").flatMap(w => w.sentences);
}

// words: { [addonId]: [słowo, ...] } w kolejności ćwiczenia; siblings: wszystkie słowa dodatku na tym poziomie (do opcji)
export function buildLesson({ structure, level, size = 25, tense = [], words = {}, siblings = {}, reading, verbs, banks }) {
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
  if (reading) steps.push({ id: "reading", kind: "reading", name: "Czytanka", reading: reading.id }, { id: "verbs" });
  steps.push({ id: "speak", kind: "speak", name: "Mów" }, { id: "summary", kind: "summary", name: "Podsumowanie" });

  // Lekcja nosi własne słowa i zdania, więc działa po odświeżeniu i po zmianie banku.
  let lesson = { ...EMPTY, v: 3, id: Date.now().toString(36), structure, level, size, steps, speak: { topic: Math.floor(Math.random() * 1000), used: {} }, tense, words: Object.fromEntries(chosen.map(w => [w.id, w])) };
  for (const step of steps) for (const b of step.blocks ?? []) if (b.sections.some(s => s.want)) lesson = redraw(lesson, step.id, b.id, null, verbs);
  return reading ? addVerbs(lesson, reading, verbs, banks) : lesson;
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
      return good ? { id: `c${stamp}-${structure}-${level}-${id}-${i}`, word: id, st: structure, own: structure, parts, text, ...(str(x.ask, 150) ? { ctx: str(x.ask, 150) } : {}), pl: str(x.pl, 250), alts: (Array.isArray(x.alt) ? x.alt : []).map(a => strip(str(a, 200))).filter(Boolean) } : null;
    }).filter(Boolean);
    if (sentences.length < 6 || new Set(sentences.map(kindOf)).size < 2) return null;
    const first = sentences.findIndex(x => kindOf(x) === "pos");
    const models = sentences.length > 8 && first >= 0 ? [sentences.splice(first, 1)[0].parts] : [];
    return { id, addon, label, pl: str(w.pl, 60), rule: str(w.rule, 250), models, sentences };
  }).filter(Boolean);
}
