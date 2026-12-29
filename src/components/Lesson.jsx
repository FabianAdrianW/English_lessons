import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, Eye, ListChecks, RefreshCw, Shuffle, Sparkles, Volume2, X } from "lucide-react";
import { structById } from "../data/grammar.js";
import { addonById, TENSES } from "../data/addons.js";
import { askJson, explainPrompt, sentencesPrompt, useClaude } from "../lib/claude.js";
import { blockDone, blockMastered, blockTasks, canDraw, checkTask, cleanWords, isFilled, plain, redraw, SECTIONS, sectionState, stepDone } from "../lib/lesson.js";
import { useCustomWords } from "../lib/store.js";
import { speak } from "../lib/speech.js";
import { ReadingView } from "./Readings.jsx";
import { Speak } from "./Speak.jsx";
import { Chip, Marked } from "./marks.jsx";
import { plainInput } from "./ui.jsx";

export const tenseName = id => TENSES.find(t => t.id === id)?.name ?? id;
const primary = "inline-flex min-h-13 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 text-lg font-bold text-white hover:bg-indigo-700 disabled:opacity-60 sm:px-7";
const secondary = "inline-flex min-h-13 items-center justify-center gap-2 rounded-lg border border-slate-400 bg-white px-3.5 text-base font-semibold text-slate-900 hover:border-slate-900 sm:px-5";
const small = "inline-flex min-h-10 items-center gap-1.5 rounded-md px-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50";

const blockName = (lesson, block) => (block.word ? lesson.words[block.word].label : block.id.endsWith("-mix") ? "wszystkie razem" : "");

export function LessonHeader({ lesson }) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-3 px-4 py-2 sm:px-6">
        <a href="#lekcja" className="inline-flex min-h-11 items-center text-sm font-semibold text-indigo-700 underline underline-offset-4 sm:text-base">Zmień lekcję</a>
        <p className="text-center text-base font-bold text-slate-900 sm:text-lg"><Chip tone="bg-tense">{tenseName(lesson.structure)}</Chip> {lesson.level}</p>
        <a href={`#krok-${lesson.steps.length - 1}`} className="inline-flex min-h-11 items-center text-right text-sm font-semibold text-indigo-700 underline underline-offset-4 sm:text-base">Zakończ</a>
      </div>
    </header>
  );
}

function Rail({ lesson, at, block, goBlock, onPick }) {
  return (
    <ol className="flex flex-col gap-0.5">
      {lesson.steps.map((s, i) => {
        const current = i === at, done = stepDone(lesson, s), good = s.blocks?.filter(b => blockMastered(lesson, b)).length;
        return (
          <li key={s.id}>
            <a href={`#krok-${i}`} onClick={onPick} aria-current={current ? "step" : undefined} className={`flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 py-2 text-slate-900 ${current ? "bg-indigo-100 font-bold" : "font-medium hover:bg-slate-50"}`}>
              <span aria-hidden="true" className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-[1.5px] ${done ? "border-ok bg-ok text-white" : current ? "border-indigo-600 bg-white" : "border-slate-400 bg-white"}`}>{done && <Check className="h-3.5 w-3.5" strokeWidth={3} />}</span>
              <span className="flex-1 leading-tight">{s.name}{done && <span className="sr-only"> (zrobione)</span>}</span>
              {s.blocks?.length > 1 && good > 0 && <span className="text-sm font-medium text-slate-600">{good} z {s.blocks.length}</span>}{s.blocks?.length === 1 && <Bars lesson={lesson} block={s.blocks[0]} />}
            </a>
            {current && s.blocks?.length > 1 && (
              <ul className="mb-2 ml-9 mt-0.5 flex flex-col">
                {s.blocks.map((b, k) => {
                  return (
                    <li key={b.id}>
                      <button type="button" onClick={() => { goBlock(k); onPick?.(); }} aria-current={k === block ? "true" : undefined} className="flex min-h-10 w-full items-center justify-between gap-2 rounded-md px-2 text-left hover:bg-slate-50">
                        <span className={`${b.word ? "font-en" : ""} rounded px-1.5 ${k === block ? "bg-extra font-bold" : ""}`}>{blockName(lesson, b)}</span>
                        {blockMastered(lesson, b) ? <span className="text-sm font-semibold text-ok">umiesz</span> : <Bars lesson={lesson} block={b} />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}

// Małe kreski: ile działów (twierdzenia, przeczenia, pytania…) jest już opanowanych
function Bars({ lesson, block }) {
  if (block.sections.length < 2) return null;
  const on = block.sections.map(x => sectionState(lesson, block, x).mastered);
  return <span role="img" aria-label={`Opanowane działy: ${on.filter(Boolean).length} z ${on.length}`} className="flex gap-0.5">{on.map((x, i) => <span key={i} className={`h-3 w-1.5 rounded-sm ${x ? "bg-ok" : "bg-slate-300"}`} />)}</span>;
}

export function LessonRun({ lesson, update, at, readings, stats, updateStats, verbs }) {
  const step = lesson.steps[at];
  const [open, setOpen] = useState(false); // lista kroków na telefonie
  const block = Math.min(lesson.at?.[step.id] ?? 0, Math.max((step.blocks?.length ?? 1) - 1, 0));
  const reading = readings.find(r => r.id === step.reading);

  const goBlock = k => {
    update(l => ({ ...l, at: { ...l.at, [step.id]: k } }));
    window.scrollTo(0, 0);
  };
  const seen = () => update(l => ({ ...l, seen: { ...l.seen, [step.id]: true } }));
  const next = () => {
    if (step.blocks && block + 1 < step.blocks.length) return goBlock(block + 1);
    if (!step.blocks) seen();
    window.location.hash = `krok-${at + 1}`;
  };
  const nextName = step.blocks && block + 1 < step.blocks.length ? blockName(lesson, step.blocks[block + 1]) : lesson.steps[at + 1]?.name;
  useEffect(() => { if (step.kind === "summary") seen(); }, [step.id]);
  useEffect(() => setOpen(false), [at]);

  return (
    <div className="mx-auto w-full max-w-[1240px] flex-1 px-4 pb-10 pt-4 sm:px-6 lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start lg:gap-8 lg:pt-7">
      <div className="mb-4 lg:hidden">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border border-slate-300 bg-white px-3.5 text-left font-semibold">
          <span>{step.name}{step.blocks?.length > 1 && <span className="font-medium text-slate-600">, {block + 1} z {step.blocks.length}</span>}</span>
          {open ? <X className="h-5 w-5 shrink-0" /> : <ListChecks className="h-5 w-5 shrink-0" />}
        </button>
        <div aria-hidden="true" className="mt-2 flex gap-1">
          {lesson.steps.map((s, i) => <span key={s.id} className={`h-1.5 flex-1 rounded-full ${i === at ? "bg-indigo-600" : stepDone(lesson, s) ? "bg-ok" : "bg-slate-300"}`} />)}
        </div>
      </div>
      <nav aria-label="Przebieg lekcji" className={`${open ? "mb-4" : "hidden"} rounded-xl border border-slate-200 bg-white p-3 lg:sticky lg:top-6 lg:mb-0 lg:block`}>
        <Rail lesson={lesson} at={at} block={block} goBlock={goBlock} onPick={() => setOpen(false)} />
      </nav>

      <main className="min-w-0">
        {step.kind === "tasks" && <Block key={step.blocks[block].id} lesson={lesson} update={update} step={step} block={step.blocks[block]} next={next} nextName={nextName} verbs={verbs} />}
        {step.kind === "reading" && (reading
          ? <ReadingView key={reading.id} embedded reading={reading} readings={readings} stats={stats} updateStats={updateStats} verbs={verbs} onVerbs={next} />
          : <Missing next={next} />)}
        {step.kind === "speak" && <Speak lesson={lesson} update={update} next={next} tense={tenseName(lesson.structure)} />}
        {step.kind === "summary" && <Summary lesson={lesson} update={update} reading={readings.find(r => lesson.steps.some(s => s.reading === r.id))} />}
      </main>
    </div>
  );
}

const Missing = ({ next }) => (
  <div className="space-y-4"><p>Tej czytanki już nie ma na liście, więc ten krok pomijamy.</p><button type="button" className={primary} onClick={next}>Dalej</button></div>
);

/* ---------- Lista zadań: jeden temat, działy jak w arkuszu (docs/BIBLE.md) ---------- */

const given = (task, v) => {
  if (task.type === "forms") return (v ?? []).join(", ");
  if (task.type === "gap") { let i = 0; return plain(task.parts.map(p => (typeof p === "string" || p.k === "add" ? p : { form: v?.[i++]?.trim() || "…" }))); }
  if (task.type === "order") return (v ?? []).map(i => task.chunks[i]).join(" ");
  if (task.type === "choice") return plain(task.parts.map((p, i) => (i === task.slot ? { form: v || "…" } : p)));
  return v ?? "";
};

export function Block({ lesson, update, step, block, next, nextName, verbs }) {
  const ai = useClaude();
  const { wordsFor, saveWords } = useCustomWords();
  const [note, setNote] = useState("");
  const [why, setWhy] = useState({}); // { [id]: tekst }
  const [adding, setAdding] = useState(false);
  const form = useRef(null);
  const word = block.word && lesson.words[block.word];
  const tense = structById(lesson.structure);
  const get = t => lesson.answers[t.id] ?? {};
  const tasks = blockTasks(block);
  const states = block.sections.map(x => sectionState(lesson, block, x));
  const doneCount = tasks.filter(t => get(t).state).length;
  const allDone = doneCount === tasks.length;
  const weak = block.sections.filter((_, i) => !states[i].mastered);
  const draws = canDraw(block);

  const type = (task, v) => {
    setNote("");
    update(l => ({ ...l, answers: { ...l.answers, [task.id]: { ...l.answers[task.id], v } } }));
  };

  // Zapisuje wynik zadań, błędy i opanowane działy. slip = pierwsza odpowiedź była zła.
  const settle = (list, verdict) => update(l => {
    const next = { ...l, answers: { ...l.answers }, mistakes: { ...l.mistakes }, mastered: { ...l.mastered } };
    for (const t of list) {
      const { v, slip } = next.answers[t.id] ?? {};
      const ok = verdict === "accept" || (verdict !== "reveal" && checkTask(t, v));
      next.answers[t.id] = { v, state: ok ? "ok" : "bad", ...((verdict !== "accept" && (slip || !ok)) ? { slip: true } : {}) };
      if (!ok) next.mistakes[t.sid ?? t.id] = { v: v ?? null, task: t };
      else if (verdict === "accept" || !slip) delete next.mistakes[t.sid ?? t.id]; // dobre za pierwszym razem: już umie
    }
    const fresh = next.steps.find(x => x.id === step.id).blocks.find(b => b.id === block.id);
    for (const x of fresh.sections) if (sectionState(next, fresh, x).passed) next.mastered[`${block.id}/${x.id}`] = true;
    return next;
  });

  const check = () => {
    const ready = tasks.filter(t => !get(t).state && isFilled(t, get(t).v));
    if (!ready.length) return setNote("Najpierw uzupełnij chociaż jedno zadanie do końca.");
    setNote("");
    settle(ready);
  };
  const onEnter = e => {
    e.preventDefault();
    const inputs = [...form.current.querySelectorAll("input:not([disabled]), textarea:not([disabled])")];
    const empty = inputs.slice(inputs.indexOf(document.activeElement) + 1).find(x => !x.value.trim());
    empty ? empty.focus() : check();
  };

  const draw = only => {
    setNote("");
    setWhy({});
    update(l => redraw(l, step.id, block.id, only, verbs));
    const target = only?.length ? document.getElementById(`dzial-${only[0]}`) : form.current;
    target?.scrollIntoView({ block: "start" });
  };
  const reopen = t => update(l => ({ ...l, answers: { ...l.answers, [t.id]: { v: get(t).v, slip: true } } }));
  const explain = async t => {
    setWhy(w => ({ ...w, [t.id]: "Claude czyta…" }));
    try {
      const ex = { id: t.id, num: 1, structureName: tense.name, inputType: "translate", promptPl: `${HEAD(t, word)}: ${t.pl || t.source || t.wrong || t.answer}`, accepted: [...new Set([t.answer, ...t.accepted])] };
      const [r] = await askJson(explainPrompt([ex], { [t.id]: given(t, get(t).v) }));
      if (r?.ok === true && !["choice", "gap"].includes(t.type)) settle([t], "accept");
      setWhy(w => ({ ...w, [t.id]: String(r?.why ?? "") || (r?.ok ? "Ta odpowiedź też jest poprawna." : "") }));
    } catch (e) {
      setWhy(w => ({ ...w, [t.id]: e.message }));
    }
  };

  // Większa pula: Claude dopisuje zdania do tego słowa, zostają na koncie i wchodzą do losowania
  const addMore = async () => {
    if (adding) return;
    setAdding(true);
    setNote("");
    try {
      const { structure, level } = lesson;
      const [got] = cleanWords(await askJson(sentencesPrompt({ structure, level, addonName: addonById(word.addon).name, labels: [word.label], dialogue: ["talk", "build"].includes(word.addon), avoid: word.sentences.map(x => x.text).slice(-40) })), { structure, level, addon: word.addon, labels: [word.label], stamp: Date.now().toString(36) });
      const have = new Set(word.sentences.map(x => x.text));
      const fresh = (got?.sentences ?? []).filter(x => !have.has(x.text));
      if (!fresh.length) throw new Error("Tym razem nie wyszły żadne nowe zdania. Spróbuj jeszcze raz.");
      const key = `${structure}-${level}-${word.addon}`, saved = wordsFor(key), old = saved.find(w => w.label === word.label);
      saveWords(key, [...saved.filter(w => w !== old), old ? { ...old, sentences: [...old.sentences, ...fresh] } : { ...got, extra: true, sentences: fresh }]);
      update(l => redraw({ ...l, words: { ...l.words, [word.id]: { ...l.words[word.id], sentences: [...l.words[word.id].sentences, ...fresh] } } }, step.id, block.id, null, verbs));
      setNote(`Doszło nowych zdań: ${fresh.length}. Lista jest wylosowana od nowa.`);
      form.current?.scrollIntoView({ block: "start" });
    } catch (e) {
      setNote(e.message);
    } finally {
      setAdding(false);
    }
  };
  const skip = () => {
    update(l => ({ ...l, skipped: { ...l.skipped, [block.id]: true } }));
    next();
  };

  let num = 0;
  const forward = <>Dalej{nextName ? `: ${nextName}` : ""}<ArrowRight className="h-5 w-5" /></>;
  return (
    <div className="space-y-5">
      <Intro word={word} tense={tense} step={step} block={block} lesson={lesson} />
      <form ref={form} onSubmit={onEnter} className="scroll-mt-4 space-y-4">
        {block.sections.map((x, n) => {
          const st = states[n];
          return (
            <section key={x.id} id={`dzial-${x.id}`} aria-labelledby={`tytul-${x.id}`} className="scroll-mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-slate-200 bg-slate-100 px-4 py-2 sm:px-6">
                <h2 id={`tytul-${x.id}`} className="text-lg font-bold text-slate-900">{block.sections.length > 1 && `${n + 1}. `}{x.title}</h2>
                <div className="flex items-center gap-3">
                  <span className={`text-sm font-semibold ${st.mastered ? "text-ok" : "text-slate-600"}`}>{st.mastered ? "umiesz" : st.done ? `${st.ok} z ${st.max} dobrze` : `${st.max} zadań`}</span>
                  {draws && <button type="button" className={small} onClick={() => draw([x.id])} aria-label={`Losuj nowe zadania: ${x.title}`}><Shuffle className="h-4 w-4" />Losuj</button>}
                </div>
              </div>
              <ol className="divide-y divide-slate-100 px-4 sm:px-6">
                {x.tasks.map((t, row) => {
                  const { v, state } = get(t);
                  num += 1;
                  return (
                    <li key={t.id} className="relative grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-2 py-4">
                      <span className="pt-0.5 font-semibold text-slate-600">{num}.</span>
                      <div className="space-y-2.5">
                        <div className={`flex items-start justify-between gap-3 ${row && t.v1 ? "absolute right-0 top-4" : ""}`}>
                          <h3 className={`pt-0.5 text-sm font-semibold text-slate-600 ${row && t.v1 ? "sr-only" : ""}`}>{HEAD(t, word)}</h3>
                          {!state && <button type="button" className={`${small} -my-2 shrink-0 font-medium`} onClick={() => settle([t], "reveal")}><Eye className="h-4 w-4" />Pokaż<span className="sr-only"> odpowiedź</span></button>}
                        </div>
                        {t.ctx && <p className="w-fit max-w-full rounded-lg rounded-bl-none bg-slate-100 px-3.5 py-2 font-en text-lg text-slate-900" lang="en"><span className="sr-only" lang="pl">Rozmówca: </span>{t.ctx}</p>}
                        <Task task={t} v={v} state={state} onChange={y => type(t, y)} />
                        {state && (
                          <div role="status">
                            {state === "bad" && <p className="font-semibold text-bad">Poprawnie: <span className="ml-1 font-en text-lg font-normal text-slate-900" lang="en">{t.answer}</span></p>}
                            {t.type === "gap" && t.pl && !t.showPl && <p className="text-slate-600">{t.pl}</p>}
                            {why[t.id] && <p className="my-1.5 max-w-[65ch] rounded-lg bg-indigo-50 px-3 py-2 text-slate-800">{why[t.id]}</p>}
                            <div className="-ml-2 flex flex-wrap items-center">
                              {state === "ok" && <span className="inline-flex items-center gap-1.5 px-2 text-sm font-semibold text-ok"><Check className="h-4 w-4" />Dobrze</span>}
                              <button type="button" className={small} onClick={() => speak(t.answer.replaceAll("/", ", "))}><Volume2 className="h-4 w-4" />Posłuchaj</button>
                              {state === "bad" && <button type="button" className={small} onClick={() => reopen(t)}><RefreshCw className="h-4 w-4" />Popraw</button>}
                              {state === "bad" && !["choice", "forms", "mean"].includes(t.type) && isFilled(t, v) && <button type="button" className={small} onClick={() => settle([t], "accept")}><Check className="h-4 w-4" />Uznaj odpowiedź</button>}
                              {state === "bad" && ai.sample && !["forms", "mean"].includes(t.type) && !why[t.id] && isFilled(t, v) && <button type="button" className={small} onClick={() => explain(t)}><Sparkles className="h-4 w-4" />Wyjaśnij</button>}
                            </div>
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}

        {word && ai.sample && (
          <button type="button" onClick={addMore} disabled={adding} className={secondary}><Sparkles className="h-5 w-5 text-violet-600" />{adding ? "Claude dopisuje zdania…" : "Dopisz nowe zdania z Claude"}</button>
        )}

        <div className="sticky bottom-0 z-20 -mx-4 border-t border-slate-200 bg-white px-4 py-3 sm:mx-0 sm:rounded-xl sm:border">
          {note && <p role="alert" className="mb-2 font-semibold text-slate-900">{note}</p>}
          {allDone && weak.length > 0 && draws && <p className="mb-2">Jeszcze nieopanowane: <span className="font-semibold">{weak.map(x => SECTIONS[x.id]?.short ?? x.title.toLowerCase()).join(", ")}</span>. Błędne zdania wrócą w losowaniu.</p>}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {!allDone && <button type="button" className={primary} onClick={check}>Sprawdź</button>}
            {allDone && (weak.length === 0 || !draws) && <button type="button" className={primary} onClick={next}>{forward}</button>}
            {allDone && weak.length > 0 && draws && <button type="button" className={primary} onClick={() => draw(weak.map(x => x.id))}><Shuffle className="h-5 w-5" />Losuj jeszcze raz</button>}
            {draws && !(allDone && weak.length > 0) && <button type="button" className={secondary} onClick={() => draw(null)}><Shuffle className="h-5 w-5" /><span>Losuj<span className="max-sm:hidden"> całość</span></span></button>}
            {(!allDone || (weak.length > 0 && draws)) && <button type="button" className={secondary} onClick={allDone ? next : skip}>{allDone ? "Dalej mimo to" : <span>Umiem<span className="max-sm:hidden">, dalej</span></span>}</button>}
            <span className="ml-auto whitespace-nowrap font-semibold text-slate-600 max-sm:hidden">{doneCount} z {tasks.length}</span>
          </div>
        </div>
      </form>
    </div>
  );
}

function Intro({ word, tense, step, block, lesson }) {
  if (word) return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h1 className="font-en text-3xl font-bold leading-snug text-slate-900 sm:text-4xl" lang="en"><Chip className="box-decoration-clone">{word.label}</Chip></h1>
        <p className="text-lg text-slate-600 sm:text-xl">{word.pl}</p>
      </div>
      {word.rule && <p className="max-w-[62ch]">{word.rule}</p>}
      <div className="space-y-1 font-en text-lg leading-loose sm:text-xl sm:leading-loose" lang="en">{word.models.map((m, i) => <p key={i}><Marked parts={m} /></p>)}</div>
    </div>
  );
  if (step.id === "verbs") return (
    <div className="space-y-1">
      <h1 className="text-3xl font-bold leading-snug text-slate-900 sm:text-4xl">Czasowniki z czytanki</h1>
      <p className="font-en text-lg text-slate-600" lang="en">{step.title}</p>
    </div>
  );
  if (step.id === "tense") return (
    <div className="space-y-2.5">
      <h1 className="text-3xl font-bold leading-snug text-slate-900 sm:text-4xl"><Chip tone="bg-tense" className="box-decoration-clone">{tense.name}</Chip></h1>
      {!tense.isVs && tense.id !== "mix" && (
        <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-[auto_minmax(0,1fr)]">
          {[["Twierdzenie", tense.pos], ["Przeczenie", tense.neg], ["Pytanie", tense.ques]].map(([a, b]) => <React.Fragment key={a}><dt className="text-slate-600">{a}</dt><dd className="font-semibold text-slate-900">{b}</dd></React.Fragment>)}
        </dl>
      )}
      {tense.isVs && <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-[auto_minmax(0,1fr)]">{[tense.vsLeft, tense.vsRight].map(x => <React.Fragment key={x.title}><dt className="font-semibold text-slate-900">{x.title}</dt><dd>{x.when}</dd></React.Fragment>)}</dl>}
      <p className="max-w-[70ch]">{tense.traps}</p>
    </div>
  );
  const words = block.id.endsWith("-mix") ? step.blocks.filter(b => b.word).map(b => lesson.words[b.word].label) : [];
  return (
    <div className="space-y-2.5">
      <h1 className="text-3xl font-bold text-slate-900">{words.length ? "Wszystkie razem" : step.name}</h1>
      {words.length > 0 && <p className="flex flex-wrap gap-2 font-en text-lg" lang="en">{words.map(w => <Chip key={w}>{w}</Chip>)}</p>}
    </div>
  );
}

const HEAD = (t, word) => (t.ctx && t.type === "translate" ? "Odpowiedz po angielsku" : {
  gap: t.showPl ? "Uzupełnij zdanie w dobrej formie" : t.gaps?.length > 1 ? "Wpisz czasowniki w dobrej formie" : "Wpisz czasownik w dobrej formie",
  order: "Ułóż zdanie, klikając słowa",
  neg: "Zamień na przeczenie",
  que: "Zamień na pytanie",
  translate: "Napisz po angielsku",
  build: "Zbuduj zdanie po angielsku",
  join: word ? `Powiedz to samo, używając: ${word.label}` : "Połącz w jedno zdanie",
  fix: "Znajdź i popraw błąd",
  choice: "Wybierz, co pasuje",
  forms: "Wpisz drugą i trzecią formę",
  mean: "Jaki to czasownik? Wpisz pierwszą formę"
}[t.type]);

const box = state => (state === "ok" ? "border-ok bg-ok-soft" : state === "bad" ? "border-bad bg-bad-soft" : "border-slate-400 bg-white focus:border-indigo-600");

function Task({ task: t, v, state, onChange }) {
  const locked = Boolean(state);
  const field = `rounded-md border-2 font-en font-bold text-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:opacity-100 ${box(state)}`;

  if (t.type === "gap") {
    let n = 0;
    return (
      <>
      {t.showPl && <p className="text-lg text-slate-900">{t.pl}</p>}
      <p className="font-en text-xl leading-[2.5] text-slate-900" lang="en">
        {t.parts.map((p, k) => {
          if (typeof p === "string") return p;
          if (p.k === "add") return <React.Fragment key={k}>{p.form}</React.Fragment>;
          const i = n++, g = t.gaps[i];
          return (
            <span key={k} className="inline-flex max-w-full flex-wrap items-center gap-x-1.5 align-middle leading-normal">
              <input {...plainInput} disabled={locked} aria-label={`Luka, podpowiedź: ${g.base}`} value={v?.[i] ?? ""} onChange={e => { const x = [...(v ?? t.gaps.map(() => ""))]; x[i] = e.target.value; onChange(x); }}
                style={{ width: `${Math.max(g.form.length, 5) + 3}ch` }} className={`h-11 max-w-full px-2.5 text-xl ${field}`} />
              <span className="text-base text-slate-600">({g.base})</span>
            </span>
          );
        })}
      </p>
      </>
    );
  }

  if (t.type === "forms") return (
    <div className="grid gap-x-4 gap-y-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] sm:items-end sm:pr-24">
      <p className="leading-tight"><span className="font-en text-2xl font-bold text-slate-900" lang="en">{t.v1}</span><br /><span className="text-slate-600">{t.pl}</span></p>
      <div className="grid grid-cols-2 gap-3">
        {["Past Simple", "III forma"].map((label, i) => (
          <label key={label} className="block text-sm font-medium text-slate-600">{label}
            <input {...plainInput} lang="en" disabled={locked} aria-label={`${t.v1}, ${label}`} value={v?.[i] ?? ""} onChange={e => { const x = [v?.[0] ?? "", v?.[1] ?? ""]; x[i] = e.target.value; onChange(x); }} className={`mt-1 h-11 w-full px-2.5 text-xl ${field}`} />
          </label>
        ))}
      </div>
    </div>
  );

  if (t.type === "mean") return (
    <div className="space-y-2">
      <p className="text-xl font-semibold text-slate-900">{t.pl}</p>
      <p className="font-en text-lg text-slate-600" lang="en">{t.text[0]}<span className="mx-0.5 inline-block min-w-14 border-b-2 border-slate-400 text-center">{state ? t.text[1] : "\u00a0"}</span>{t.text[2]}</p>
      <input {...plainInput} lang="en" disabled={locked} aria-label={`Czasownik: ${t.pl}`} value={v ?? ""} onChange={e => onChange(e.target.value)} className={`h-11 w-full max-w-64 px-2.5 text-xl ${field}`} />
    </div>
  );

  if (t.type === "choice") return (
    <div className="space-y-3">
      <p className="font-en text-xl leading-relaxed text-slate-900" lang="en">{t.parts.map((p, i) => (typeof p === "string" ? p : i === t.slot ? <span key={i} className={`inline-block min-w-16 rounded border-b-2 px-2 text-center font-bold text-indigo-600 ${state ? box(state) : "border-slate-400"}`}>{v || "\u00a0"}</span> : <React.Fragment key={i}>{p.form}</React.Fragment>))}</p>
      {t.pl && <p className="text-slate-600">{t.pl}</p>}
      <div className="flex flex-wrap gap-2" lang="en">
        {t.options.map(o => <button key={o} type="button" disabled={locked} aria-pressed={v === o} onClick={() => onChange(o)} className={`min-h-11 rounded-md border px-4 font-en text-lg ${v === o ? "border-indigo-600 bg-indigo-100 font-bold text-indigo-700" : "border-slate-400 bg-white text-slate-900 hover:border-indigo-600"} disabled:opacity-70`}>{o}</button>)}
      </div>
    </div>
  );

  if (t.type === "order") {
    const picked = v ?? [];
    const tile = "min-h-11 rounded-md border px-3 font-en text-lg";
    return (
      <div className="space-y-3">
        {t.pl && <p className="text-lg text-slate-900">{t.pl}</p>}
        <div aria-label="Twoje zdanie" lang="en" className={`flex min-h-14 flex-wrap content-start gap-1.5 rounded-md border-2 border-dashed p-1.5 ${state ? box(state) : "border-slate-300"}`}>
          {picked.map(i => <button key={i} type="button" disabled={locked} aria-label={`Cofnij: ${t.chunks[i]}`} onClick={() => onChange(picked.filter(x => x !== i))} className={`${tile} border-indigo-600 bg-indigo-100 font-bold text-indigo-700`}>{t.chunks[i]}</button>)}
        </div>
        {!locked && <div className="flex flex-wrap gap-1.5" lang="en">{t.chunks.map((c, i) => !picked.includes(i) && <button key={i} type="button" onClick={() => onChange([...picked, i])} className={`${tile} border-slate-400 bg-white text-slate-900 hover:border-indigo-600`}>{c}</button>)}</div>}
      </div>
    );
  }

  const source = t.source ? <p className="font-en text-xl text-slate-900" lang="en">{t.source}</p> : <p className="text-lg text-slate-900">{t.pl}</p>;
  return (
    <div className="space-y-3">
      {source}
      <textarea {...plainInput} rows={1} lang="en" disabled={locked} aria-label={`${HEAD(t)}: ${t.source ?? t.pl}`} value={v ?? (t.type === "fix" ? t.wrong : "")} onChange={e => onChange(e.target.value.replace(/\n/g, " "))}
        onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.form.requestSubmit(); } }} className={`block min-h-13 w-full resize-none px-3.5 py-2.5 text-lg leading-snug [field-sizing:content] max-sm:min-h-19 sm:text-xl ${field}`} />
    </div>
  );
}

/* ---------- Podsumowanie ---------- */

function Summary({ lesson, update, reading }) {
  const rows = [];
  for (const s of lesson.steps.filter(x => x.kind === "tasks" && x.id !== "review" && x.id !== "all")) {
    const done = s.blocks.filter(b => blockDone(lesson, b) || blockTasks(b).some(t => lesson.answers[t.id]?.state));
    if (!done.length) continue;
    if (s.id === "verbs") {
      if (reading && lesson.seen.reading) rows.push(["Czytanka", reading.title, true]);
      const seen = blockTasks(s.blocks[0]).filter(t => t.v1 && lesson.answers[t.id]?.state).map(t => t.v1);
      rows.push([s.name, ([...new Set(seen)].join(", ") || s.title) + (blockMastered(lesson, s.blocks[0]) ? " ✓" : ""), true]);
      continue;
    }
    rows.push(s.id === "tense" ? ["Czas", tenseName(lesson.structure) + (blockMastered(lesson, s.blocks[0]) ? " ✓" : "")] : [s.name, done.filter(b => b.word).map(b => lesson.words[b.word].label + (blockMastered(lesson, b) ? " ✓" : "")).join(", "), true]);
  }

  const said = Object.values(lesson.words).filter(w => lesson.speak?.used[w.id]);
  if (said.length) rows.push(["Użyte w rozmowie", said.map(w => w.label).join(", "), true]);

  const wrong = Object.values(lesson.mistakes).filter(m => m.task).map(m => [m.task, m]);

  const repeat = () => {
    const stamp = Date.now().toString(36);
    let at = 0;
    update(l => {
      const steps = l.steps.filter(s => s.id !== "review");
      const review = { id: "review", kind: "tasks", name: "Powtórka", blocks: [{ id: `review-${stamp}`, word: null, sections: [{ id: "review", title: SECTIONS.review.title, tasks: wrong.map(([t]) => ({ ...t, id: `${t.id}:${stamp}` })) }] }] };
      at = steps.length - 1;
      return { ...l, steps: [...steps.slice(0, -1), review, steps.at(-1)] };
    });
    window.location.hash = `krok-${at}`;
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">Co było na tej lekcji</h1>
      {rows.length ? (
        <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white px-4 sm:px-7">
          {rows.map(([a, b, en]) => <div key={a} className="grid gap-1 py-4 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-6"><dt className="font-bold text-slate-900">{a}</dt><dd className={en ? "font-en text-lg" : "text-lg"} lang={en ? "en" : undefined}>{b}</dd></div>)}
        </dl>
      ) : <p className="rounded-xl border border-dashed border-slate-300 p-6">Nic jeszcze nie zrobione. Wybierz krok z listy i zacznij od niego.</p>}

      {wrong.length > 0 && (
        <section className="space-y-3.5">
          <h2 className="text-2xl font-bold text-slate-900">Do powtórki</h2>
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {wrong.map(([t, m]) => {
              const was = given(t, m.v);
              return (
                <li key={t.id} className="space-y-0.5 px-4 py-3.5 sm:px-7">
                  {was && isFilled(t, m.v) && <p className="font-en text-lg text-bad line-through" lang="en">{was}</p>}
                  <p className="font-en text-lg font-bold text-ok" lang="en">{t.answer}</p>
                  {lesson.words[t.word] && <p className="text-sm text-slate-600"><span className="font-en" lang="en">{lesson.words[t.word].label}</span>: {lesson.words[t.word].pl}</p>}
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <div className="flex flex-wrap gap-3">
        {wrong.length > 0 && <button type="button" className={primary} onClick={repeat}>Powtórz błędy ({wrong.length})</button>}
        <a href="#lekcja" className={wrong.length ? secondary : primary}>Ułóż nową lekcję</a>
      </div>
      <p className="text-sm text-slate-600">Znak ✓ oznacza temat opanowany w całości. Podsumowanie zostaje tu do czasu, aż zaczniesz następną lekcję.</p>
    </div>
  );
}
