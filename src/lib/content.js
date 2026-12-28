// Czyta pliki readings.txt i adjectives.txt (format opisany w README).

export const LEVELS = ["A1", "A2", "B1", "B2"];

// "{was reading|read|c}" -> { form, base, second }. "second" oznacza drugi kolor (np. Continuous w zakładkach VS).
export function parseText(text) {
  const parts = [];
  const re = /\{([^{}|]+)\|([^{}|]+)(\|c)?\}/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    parts.push({ form: m[1].trim(), base: m[2].trim(), second: Boolean(m[3]) });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

export const plainText = text => parseText(text).map(p => (typeof p === "string" ? p : p.form)).join("");

const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function parseReadings(raw) {
  return raw.split(/^@ /m).slice(1).map(chunk => {
    const [head, ...lines] = chunk.trim().split("\n");
    const [structure, level, topic, title] = head.split("|").map(x => x.trim());
    const r = { id: slug(title), structure, level, topic, title, paragraphs: [], glossary: [], questions: [], writing: "" };
    for (const line of lines) {
      if (line.startsWith("# ")) r.glossary = line.slice(2).split(";").map(x => x.split("=").map(y => y.trim()));
      else if (line.startsWith("+ ")) r.questions.push([line.slice(2), true]);
      else if (line.startsWith("- ")) r.questions.push([line.slice(2), false]);
      else if (line.startsWith("> ")) r.writing = line.slice(2);
      else if (line.trim()) r.paragraphs.push(line.trim());
    }
    return r;
  });
}

export function parseAdjectives(raw) {
  return raw.trim().split("\n").map((line, i) => {
    const [level, en, pl, opp, oppPl, sentence, alts = ""] = line.split("|");
    const [oppAlts = "", enAlts = ""] = alts.split(";");
    return {
      id: `${slug(en)}-${slug(opp)}`, num: i + 1, level, en, pl, opp, oppPl, sentence,
      oppAccepted: [opp, ...oppAlts.split(",").filter(Boolean)],
      enAccepted: [en, ...enAlts.split(",").filter(Boolean)]
    };
  });
}

// Czytanka od Claude: przyjmujemy tylko taką, na której działają wszystkie ćwiczenia.
export function cleanGenerated(data, { structure, level }) {
  const str = (x, max) => (typeof x === "string" ? x.trim().slice(0, max) : "");
  const paragraphs = (Array.isArray(data?.paragraphs) ? data.paragraphs : []).map(p => str(p, 3000)).filter(Boolean);
  const forms = paragraphs.flatMap(parseText).filter(p => typeof p !== "string");
  const glossary = (Array.isArray(data?.glossary) ? data.glossary : [])
    .filter(g => Array.isArray(g) && g.length >= 2).map(g => [str(g[0], 60), str(g[1], 120)]).filter(g => g[0] && g[1]);
  const questions = (Array.isArray(data?.questions) ? data.questions : [])
    .filter(q => Array.isArray(q) && typeof q[1] === "boolean").map(q => [str(q[0], 300), q[1]]).filter(q => q[0]);
  const title = str(data?.title, 120);
  const broken = paragraphs.some(p => /[{}]/.test(plainText(p)));
  if (!title || forms.length < 5 || questions.length < 3 || broken) return null;
  return {
    id: `c-${Date.now().toString(36)}`, custom: true, created: Date.now(), structure, level,
    topic: str(data.topic, 40) || "Własny temat", title, paragraphs, glossary, questions, writing: str(data.writing, 400)
  };
}
