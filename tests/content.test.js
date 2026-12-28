import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseReadings, parseAdjectives, parseText, plainText, splitByGlossary, LEVELS } from "../src/lib/content.js";
import { GRAMMAR_STRUCTURES } from "../src/data/grammar.js";

const readings = parseReadings(readFileSync(new URL("../src/data/readings.txt", import.meta.url), "utf8"));
const adjectives = parseAdjectives(readFileSync(new URL("../src/data/adjectives.txt", import.meta.url), "utf8"));

test("każda struktura ma czytanki na co najmniej dwóch poziomach", () => {
  for (const g of GRAMMAR_STRUCTURES) {
    const levels = new Set(readings.filter(r => r.structure === g.id).map(r => r.level));
    assert.ok(levels.size >= 2, `${g.id}: ${[...levels]}`);
  }
});

test("czytanki są kompletne", () => {
  assert.equal(new Set(readings.map(r => r.id)).size, readings.length);
  for (const r of readings) {
    const text = r.paragraphs.map(plainText).join(" ");
    assert.ok(GRAMMAR_STRUCTURES.some(g => g.id === r.structure), r.structure);
    assert.ok(LEVELS.includes(r.level), r.title);
    assert.ok(!/[{}|]/.test(text), `${r.title}: zepsuty znacznik`);
    assert.ok(r.paragraphs.flatMap(parseText).filter(p => p.form).length >= 8, `${r.title}: za mało form`);
    assert.ok(r.questions.length >= 4 && r.questions.some(q => q[1]) && r.questions.some(q => !q[1]), r.title);
    assert.ok(r.writing, r.title);
    const words = text.split(/\s+/).length;
    assert.ok(words >= { A1: 150, A2: 250, B1: 330, B2: 420 }[r.level], `${r.title}: tylko ${words} słów`);
    for (const g of r.glossary) {
      assert.equal(g.length, 2, `${r.title}: ${g}`);
      const stem = g[0].toLowerCase().split(" ")[0].replace(/(y|e)$/, "");
      assert.ok((text + " " + r.title).toLowerCase().includes(stem) || splitByGlossary(text, [g]).length > 1, `${r.title}: brak "${g[0]}" w tekście`);
    }
  }
});

test("przymiotniki: unikalne pary, zdanie z luką", () => {
  assert.equal(new Set(adjectives.map(a => a.id)).size, adjectives.length);
  for (const a of adjectives) {
    assert.equal(a.sentence.split("___").length, 2, a.en);
    assert.ok(a.en && a.pl && a.opp && a.oppPl && LEVELS.includes(a.level), a.en);
  }
});
