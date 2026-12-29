// Formy wszystkich czasowników: główna setka + verbs-extra.txt. Służy ćwiczeniu „Czasowniki z czytanki”.
import { VERBS_DATA } from "../data/verbs.js";
import { parseText, plainText } from "./content.js";

export function regularPast(v1, double = false) {
  if (double) return v1 + v1.at(-1) + "ed";
  if (v1 === "panic") return "panicked";
  if (/e$/.test(v1)) return v1 + "d";
  if (/[^aeiou]y$/.test(v1)) return v1.slice(0, -1) + "ied";
  return v1 + "ed";
}

export function thirdPerson(v1) {
  const [head, ...rest] = v1.split(" ");
  const one = { be: "is", have: "has", do: "does", go: "goes" }[head] ?? (/(s|x|z|ch|sh)$/.test(head) ? head + "es" : /[^aeiou]y$/.test(head) ? head.slice(0, -1) + "ies" : head + "s");
  return [one, ...rest].join(" ");
}

const forms = s => s.replace(/_/g, " ").split("/");

export function parseVerbs(raw) {
  return raw.split("\n").filter(l => l.trim() && !l.startsWith("#")).map(line => {
    const [left, pl] = line.split(" = ");
    const [head, v2, v3] = left.trim().split(" ");
    if (v2) return { v1: head.replace(/_/g, " "), v2: forms(v2), v3: forms(v3), pl, irregular: true };
    const v1 = head.replace("*", "");
    const past = regularPast(v1, head.endsWith("*"));
    return { v1, v2: [past], v3: [past], pl, irregular: false };
  });
}

export function verbIndex(extraRaw) {
  const map = new Map(parseVerbs(extraRaw).map(v => [v.v1, v]));
  for (const v of VERBS_DATA) map.set(v.v1, { v1: v.v1, v2: v.v1 === "be" ? ["was", "were"] : [v.v2], v3: [v.v3], pl: v.pl, irregular: v.irregular });
  return map;
}

// Podpowiedź z tekstu ("not have to + study", "you / take", "write (passive)") -> sam czasownik ("study", "take", "write").
export function baseVerb(hint) {
  if (hint.includes("mieć")) return "have";
  return hint.toLowerCase().replace(/\([^)]*\)/g, "").split(/[/+]/).at(-1).replace(/\b(not|never|always|still|also)\b/g, "").replace(/\s+/g, " ").trim();
}

// Zdania z tekstu z luką w miejscu czasownika. Krótkie i twierdzące mają pierwszeństwo.
export function verbsFromReading(reading, index) {
  const found = new Map();
  reading.paragraphs.forEach(p => {
    const parts = parseText(p);
    parts.forEach((part, i) => {
      if (typeof part === "string") return;
      const v = index.get(baseVerb(part.base));
      if (!v) return;
      const left = plainText(parts.slice(0, i).map(back).join(""));
      const right = plainText(parts.slice(i + 1).map(back).join(""));
      const before = left.split(/(?<=[.!?:]["”’]?)\s+/).at(-1).replace(/^["“]/, "");
      const after = right.split(/(?<=[.!?]["”’]?)\s+/)[0].replace(/["”]$/, "");
      const item = { ...v, before, after, slot: part.form, rank: (/n't|n’t|\bnot\b|\//.test(part.form + part.base) ? 100 : 0) + (before + after).split(" ").length };
      const old = found.get(v.v1);
      if (!old) found.set(v.v1, item);
      else if (item.rank < old.rank) found.set(v.v1, item); // Map trzyma kolejność pierwszego wystąpienia
    });
  });
  const list = [...found.values()];
  return [...list.filter(v => v.irregular), ...list.filter(v => !v.irregular)];
}

const back = p => (typeof p === "string" ? p : `{${p.form}|${p.base}}`);
