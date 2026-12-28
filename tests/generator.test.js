import test from "node:test";
import assert from "node:assert/strict";
import { generateWorksheet } from "../src/lib/generator.js";
import { isAnswerCorrect } from "../src/lib/answers.js";
import { GRAMMAR_STRUCTURES } from "../src/data/grammar.js";

const all = GRAMMAR_STRUCTURES.flatMap(g => Array.from({ length: 40 }, () => generateWorksheet(g.id, 30)).flat());

test("arkusz ma zadaną liczbę zadań w 5 blokach", () => {
  for (const n of [25, 30]) {
    const sheet = generateWorksheet("mix", n);
    assert.equal(sheet.length, n);
    assert.equal(new Set(sheet.map(e => e.block)).size, 5);
  }
});

test("zadania są kompletne, a wzorcowa odpowiedź jest zaliczana", () => {
  for (const ex of all) {
    assert.ok(!/undefined|null|NaN/.test(JSON.stringify(ex)), JSON.stringify(ex));
    assert.ok(isAnswerCorrect(ex.displayAnswer, ex.accepted), ex.fullSentence);
  }
});

test("w zadaniach wyboru są trzy różne opcje i tylko jedna poprawna", () => {
  for (const ex of all.filter(e => e.inputType === "choice")) {
    assert.equal(new Set(ex.options).size, 3, `${ex.structureId}: ${ex.options}`);
    assert.equal(ex.options.filter(o => isAnswerCorrect(o, ex.accepted)).length, 1, `${ex.options}`);
  }
});

test("czasowniki statyczne nie trafiają do czasów Continuous", () => {
  for (const ex of all.filter(e => ["present_continuous", "past_continuous", "ps_vs_pc", "past_s_vs_c"].includes(e.structureId)))
    assert.ok(!/\b(knowing|wanting|needing|understanding|believing|liking|loving|seeming|meaning)\b/.test(ex.fullSentence), ex.fullSentence);
});

test("skróty, apostrofy z telefonu i pisownia", () => {
  assert.ok(isAnswerCorrect("don’t go", ["don't go"]));
  assert.ok(isAnswerCorrect("does not go", ["doesn't go"]));
  assert.ok(isAnswerCorrect("He's already made coffee", ["He has already made coffee."]));
  assert.ok(isAnswerCorrect("She'd finished", ["She had finished."]));
  assert.ok(isAnswerCorrect("I'd like to go", ["I would like to go."]));
  assert.ok(isAnswerCorrect("learnt", ["learned"]));
  assert.ok(!isAnswerCorrect("", ["go"]));
  assert.ok(!isAnswerCorrect("he go", ["he goes"]));
});
