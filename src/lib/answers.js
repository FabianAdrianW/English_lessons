// Porównywanie odpowiedzi: wielkość liter, interpunkcja, skróty i pisownia US/UK nie mają znaczenia.

const SPELLING = [
  [/\blearnt\b/g, "learned"], [/\bgotten\b/g, "got"], [/\btraveled\b/g, "travelled"], [/\btraveling\b/g, "travelling"],
  [/\brecognize/g, "recognise"], [/\bapologize/g, "apologise"], [/\bcolor/g, "colour"],
  [/\bburnt\b/g, "burned"], [/\bdreamt\b/g, "dreamed"], [/\bspilt\b/g, "spilled"], [/\bsmelt\b/g, "smelled"], [/\bmom\b/g, "mum"]
];

// 's to "is" albo "has", 'd to "would" albo "had": zwracamy wszystkie możliwe odczyty.
export function readings(str) {
  let s = String(str ?? "")
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/[.,?!;:"„”“]/g, " ")
    .replace(/[–—]/g, "-")
    .replace(/\bcan not\b|\bcan't\b/g, "cannot")
    .replace(/\bwon't\b/g, "will not")
    .replace(/n't\b/g, " not")
    .replace(/'m\b/g, " am")
    .replace(/'re\b/g, " are")
    .replace(/'ve\b/g, " have")
    .replace(/'ll\b/g, " will");
  for (const [from, to] of SPELLING) s = s.replace(from, to);

  let out = [s];
  if (/'s\b/.test(s)) out = out.flatMap(x => [x.replace(/'s\b/g, " is"), x.replace(/'s\b/g, " has")]);
  if (/'d\b/.test(s)) out = out.flatMap(x => [x.replace(/'d\b/g, " would"), x.replace(/'d\b/g, " had")]);
  return out.map(x => x.replace(/'/g, "").replace(/\s+/g, " ").trim());
}

export function isAnswerCorrect(userVal, acceptedList) {
  const user = readings(userVal).filter(Boolean);
  if (!user.length) return false;
  return acceptedList.some(acc => readings(acc).some(a => user.includes(a)));
}
