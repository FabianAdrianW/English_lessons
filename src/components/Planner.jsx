import React, { useEffect, useMemo, useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { ADDONS, EXAMPLES, FITS, isOwnTopic, TENSE_GROUPS, TENSES } from "../data/addons.js";
import { askJson, sentencesPrompt, useClaude } from "../lib/claude.js";
import { LEVELS } from "../lib/content.js";
import { addonTasks, ALL_TASKS, buildLesson, cleanWords, plTasks, SIZES, stepDone, tenseSentences, addonWords, verbTasks } from "../lib/lesson.js";
import { readLocal, useCustomWords, writeLocal } from "../lib/store.js";
import { Marked } from "./marks.jsx";
import { Notice } from "./ui.jsx";

const PLAN = "engmaster_plan_v3";
const FIRST = 2; // tyle słów dodatku jest zaznaczonych na start: jedno słowo to cała lista zadań
const LIMIT = 3;
const START = { level: "A2", structure: "past_simple", on: ["time"], picks: {}, size: 25 };
const rank = l => LEVELS.indexOf(l);

export default function Planner({ banks, readings, stats, verbs, lesson, update }) {
  const ai = useClaude();
  const { wordsFor, saveWords } = useCustomWords();
  const [plan, setPlan] = useState(() => {
    const p = { ...START, ...(readLocal(PLAN) ?? {}) };
    return LEVELS.includes(p.level) && TENSES.some(t => t.id === p.structure) && Array.isArray(p.on) && SIZES.includes(p.size) ? p : START;
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => writeLocal(PLAN, plan), [plan]);

  const { level, structure, size } = plan;
  const tense = TENSES.find(t => t.id === structure);

  // Słowa dodatku: z banku, od Claude (zapisane wcześniej) albo same nazwy, do których zdania dopiero powstaną
  const rows = useMemo(() => ADDONS.filter(a => !isOwnTopic(a.id, structure)).map(a => {
    const made = wordsFor(`${structure}-${level}-${a.id}`);
    const own = addonWords(banks, structure, level, a.id);
    // Na wyższym poziomie działają gotowe słowa z niższego, a trudniejsze dopisuje Claude
    const lower = own.length > 0 && !banks.some(b => b.level === level && b.words.some(w => w.id === own[0].id && w.sentences[0].id === own[0].sentences[0].id));
    const more = !own.length || (lower && ai.sample) ? a.words[level].filter(label => !own.some(w => w.label === label)) : [];
    const words = [
      ...own.map(w => ({ ...w, sentences: [...w.sentences, ...(made.find(m => m.label === w.label)?.sentences ?? [])] })), // dopisane przez Claude
      ...more.map(label => made.find(w => w.label === label && !w.extra) ?? { label, missing: true })
    ];
    return { ...a, words, open: own.length > 0 || Boolean(ai.sample) || words.some(w => !w.missing) };
  }).filter(a => a.words.some(w => !w.missing) || !banks.some(b => b.structure === structure && b.words.some(w => w.addon === a.id))), [banks, structure, level, wordsFor, ai.sample]); // np. strona bierna w Past Continuous dopiero od B1

  const pickKey = id => `${structure}|${level}|${id}`;
  const picksOf = a => plan.picks[pickKey(a.id)] ?? a.words.slice(0, FIRST).map(w => w.label);
  const active = rows.filter(a => a.open && plan.on.includes(a.id)).slice(0, LIMIT)
    .map(a => ({ ...a, picked: a.words.filter(w => picksOf(a).includes(w.label) && (!w.missing || ai.sample)) })).filter(a => a.picked.length);
  const onIds = rows.filter(a => a.open && plan.on.includes(a.id)).map(a => a.id);
  const missing = active.some(a => a.picked.some(w => w.missing));

  const pool = readings.filter(r => r.structure === structure && r.level === level);
  const steps = [["Sam czas", plTasks(size)], ...active.map(a => [a.name, plTasks(addonTasks(a.picked.length, size))])];
  if (active.length) steps.push(["Wszystko razem", plTasks(ALL_TASKS)]);
  if (pool.length) steps.push(["Czytanka", "1 tekst"], ["Czasowniki z czytanki", plTasks(verbTasks(size))]);

  steps.push(["Mów", "1 minuta"]);

  const pickLevel = l => setPlan(p => ({ ...p, level: l, structure: rank(TENSES.find(t => t.id === p.structure).from) <= rank(l) ? p.structure : "past_simple" }));
  const toggle = id => setPlan(p => (onIds.includes(id) ? { ...p, on: p.on.filter(x => x !== id) } : onIds.length < LIMIT ? { ...p, on: [...onIds, id] } : p));
  const toggleWord = (a, label) => setPlan(p => {
    const now = picksOf(a);
    return { ...p, picks: { ...p.picks, [pickKey(a.id)]: now.includes(label) ? now.filter(x => x !== label) : [...now, label] } };
  });

  const start = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const words = {}, siblings = {};
      await Promise.all(active.map(async a => {
        const need = a.picked.filter(w => w.missing).map(w => w.label);
        let ready = a.words.filter(w => !w.missing);
        if (need.length) {
          // po dwa słowa na zapytanie, bo każde słowo to 16 zdań
          const pairs = need.flatMap((_, i) => (i % 2 ? [] : [need.slice(i, i + 2)]));
          const got = (await Promise.all(pairs.map(async labels => cleanWords(await askJson(sentencesPrompt({ structure, level, addonName: a.name, labels, dialogue: ["talk", "build"].includes(a.id) })), { structure, level, addon: a.id, labels })))).flat();
          if (!got.length) throw new Error(`Zdania do „${a.name}” wyszły niekompletne. Spróbuj jeszcze raz albo odznacz ten dodatek.`);
          ready = [...ready, ...got];
          saveWords(`${structure}-${level}-${a.id}`, ready);
        }
        words[a.id] = a.picked.map(w => ready.find(r => r.label === w.label)).filter(Boolean);
        siblings[a.id] = ready;
      }));
      const fresh = pool.filter(r => !stats.readings[r.id]);
      const from = fresh.length ? fresh : pool;
      const reading = from[Math.floor(Math.random() * from.length)];
      update(buildLesson({ structure, level, size, tense: tenseSentences(banks, structure, level), words, siblings, reading, verbs, banks }));
      window.location.hash = "krok-0";
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const resumeAt = lesson ? lesson.steps.findIndex(s => !stepDone(lesson, s)) : -1;
  const started = lesson && Object.keys(lesson.answers).length > 0;
  const startButton = (
    <button type="button" onClick={start} disabled={busy} className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 text-lg font-bold text-white hover:bg-indigo-700 disabled:opacity-70">
      {busy ? (missing ? "Claude układa zdania…" : "Układam…") : <>Zacznij lekcję<ArrowRight className="h-5 w-5" /></>}
    </button>
  );

  return (
    <div className="mx-auto w-full max-w-[1240px] flex-1 px-4 pb-28 pt-6 sm:px-6 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-8 lg:pb-12">
      <main className="min-w-0 space-y-7">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-[34px]">Ułóż lekcję</h1>

        {started && resumeAt >= 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 sm:px-5">
            <p><span className="font-semibold">Lekcja w toku:</span> {TENSES.find(t => t.id === lesson.structure)?.name} {lesson.level}, {lesson.steps[resumeAt].name.toLowerCase()}</p>
            <a href={`#krok-${resumeAt}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-400 px-4 font-semibold text-slate-900 hover:border-slate-900">Wróć do lekcji<ArrowRight className="h-4 w-4" /></a>
          </div>
        )}

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900">Poziom</h2>
          <div role="group" aria-label="Poziom" className="flex gap-2">
            {LEVELS.map(l => <button key={l} type="button" aria-pressed={l === level} onClick={() => pickLevel(l)} className={`min-h-12 flex-1 rounded-lg border text-lg font-bold sm:max-w-20 ${l === level ? "border-slate-900 bg-slate-900 text-white" : "border-slate-400 bg-white text-slate-900 hover:border-slate-900"}`}>{l}</button>)}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900">Czas</h2>
          <div className="grid grid-cols-2 gap-x-3 gap-y-5 rounded-xl border border-slate-200 bg-white p-3 sm:grid-cols-3 sm:p-5">
            {TENSE_GROUPS.map(([name, items]) => (
              <div key={name}>
                <h3 className="mb-1 px-2 text-sm font-medium text-slate-600">{name}</h3>
                {items.map(([id, label, from]) => {
                  const off = rank(from) > rank(level), on = id === structure;
                  return (
                    <button key={id} type="button" disabled={off} aria-pressed={on} onClick={() => setPlan(p => ({ ...p, structure: id }))} className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-md px-2 text-left leading-tight ${on ? "bg-tense font-bold" : off ? "text-slate-500" : "font-medium text-slate-900 hover:bg-slate-50"}`}>
                      {label}{off && <span className="shrink-0 text-xs">od {from}</span>}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900">Lista zadań na każdy temat</h2>
          <div role="group" aria-label="Długość listy" className="grid gap-2 sm:grid-cols-2">
            {[[15, "twierdzenia, przeczenia i pytania"], [25, "to samo, a do tego pułapki i zdania z polskiego"]].map(([n, text]) => (
              <button key={n} type="button" aria-pressed={size === n} onClick={() => setPlan(p => ({ ...p, size: n }))} className={`min-h-14 rounded-lg border px-4 py-2 text-left leading-snug ${size === n ? "border-slate-900 bg-slate-900 text-white" : "border-slate-400 bg-white text-slate-900 hover:border-slate-900"}`}><span className="font-bold">{n} zadań</span><br /><span className="text-sm">{text}</span></button>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 className="text-lg font-bold text-slate-900">Dodatki</h2>
            <p className="text-slate-600">{onIds.length >= LIMIT ? "Wybrane 3 z 3. Odznacz jeden, żeby zmienić." : `Każde zaznaczone słowo to osobna lista ${size} zadań`}</p>
          </div>
          {rows.some(a => a.words.some(w => w.missing)) && (
            <p className="flex items-start gap-2 text-slate-700"><Sparkles className="mt-1 h-4 w-4 shrink-0 text-violet-600" />
<span>{ai.sample ? "Słowa z tą iskierką układa Claude przy pierwszej lekcji. Potem zostają na koncie. Reszta jest gotowa." : "Dodatki z tą iskierką układa Claude, a to działa tylko w artefakcie na claude.ai. Reszta jest gotowa."}</span>
            </p>
          )}
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
            {rows.map(a => {
              const on = onIds.includes(a.id), full = !on && onIds.length >= LIMIT;
              return (
                <li key={a.id} className={`px-3.5 py-2 sm:px-5 ${on ? "bg-[#fff5fa]" : ""}`}>
                  <label className={`flex min-h-11 items-center gap-3 ${a.open && !full ? "cursor-pointer" : "text-slate-500"}`}>
                    <input type="checkbox" checked={on} disabled={!a.open || full} onChange={() => toggle(a.id)} className="h-[22px] w-[22px] shrink-0 accent-extra-ink" />
                    <span className="flex flex-wrap items-baseline gap-x-3"><span className="text-[17px] font-semibold">{a.name}{a.words.every(w => w.missing) && <Sparkles className="ml-1.5 inline h-4 w-4 text-violet-600" />}</span>{(a.id === "time" || FITS[structure].includes(a.id)) && a.open && <span className="text-sm font-medium text-extra-ink">pasuje do {tense.name}</span>}</span>
                  </label>
                  {on ? (
                    <div role="group" aria-label={`${a.name}: słowa do ćwiczenia`} className="mb-2 ml-[34px] flex flex-wrap gap-2" lang="en">
                      {a.words.map(w => <button key={w.label} type="button" aria-pressed={picksOf(a).includes(w.label)} title={w.pl} onClick={() => toggleWord(a, w.label)} className={`min-h-11 rounded-md border px-3.5 font-en text-[17px] ${!picksOf(a).includes(w.label) ? "border-slate-400 bg-white text-slate-600" : "border-[#d9679d] bg-extra text-slate-900"}`}>{w.missing && <Sparkles className="mr-1.5 inline h-4 w-4 text-violet-600" />}{w.label}</button>)}
                    </div>
                  ) : <p className="-mt-1.5 mb-1.5 ml-[34px] font-en text-slate-600" lang="en">{a.words.map(w => w.label).join(", ")}</p>}
                </li>
              );
            })}
          </ul>
        </section>
      </main>

      <aside aria-label="Twoja lekcja" className="mt-7 space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:sticky lg:top-6 lg:mt-14">
        <h2 className="text-[22px] font-bold text-slate-900">{tense.name}, {level}</h2>
        <p className="font-en text-[23px] leading-[1.55] text-slate-900" lang="en"><Marked text={EXAMPLES[structure]} /></p>
        <p className="flex gap-4 text-sm text-slate-600"><span><span className="mr-1.5 inline-block h-3 w-5 rounded-sm bg-tense" />czas</span><span><span className="mr-1.5 inline-block h-3 w-5 rounded-sm bg-extra" />dodatek</span></p>
        <ol className="divide-y divide-slate-100 border-t border-slate-100">
          {steps.map(([a, b]) => <li key={a} className="flex justify-between gap-4 py-2.5"><span className="font-medium">{a}</span><span className="shrink-0 text-slate-600">{b}</span></li>)}
        </ol>
        {!pool.length && <p className="text-sm text-slate-600">Na tym poziomie nie ma jeszcze czytanki do tego czasu, więc lekcja jest bez niej.</p>}
        {error && <Notice onClose={() => setError("")}>{error}</Notice>}
        {busy && missing && <p role="status" className="text-sm text-slate-600">To może potrwać do minuty.</p>}
        <div className="hidden lg:block">{startButton}</div>
      </aside>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white p-3 lg:hidden">
        {error && <p role="alert" className="mb-2 text-sm font-semibold text-bad">{error}</p>}
        {startButton}
      </div>
    </div>
  );
}
