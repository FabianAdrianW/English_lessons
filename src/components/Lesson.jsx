import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, Eye, ListChecks, RefreshCw, Sparkles, Volume2, X } from "lucide-react";
import { structById } from "../data/grammar.js";
import { TENSES } from "../data/addons.js";
import { askJson, explainPrompt, useClaude } from "../lib/claude.js";
import { blockDone, checkTask, extraTask, isFilled, plain, stepDone, stepScore } from "../lib/lesson.js";
import { speak } from "../lib/speech.js";
import { ReadingView } from "./Readings.jsx";
import { VerbPractice } from "./VerbPractice.jsx";
import { Chip, Marked } from "./marks.jsx";
import { plainInput } from "./ui.jsx";

export const tenseName = id => TENSES.find(t => t.id === id)?.name ?? id;
const primary = "inline-flex min-h-13 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-7 text-lg font-bold text-white hover:bg-indigo-700 disabled:opacity-60";
const secondary = "inline-flex min-h-13 items-center justify-center gap-2 rounded-lg border border-slate-400 bg-white px-5 text-base font-semibold text-slate-900 hover:border-slate-900";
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
        const current = i === at, done = stepDone(lesson, s), score = s.blocks ? stepScore(lesson, s) : null;
        return (
          <li key={s.id}>
            <a href={`#krok-${i}`} onClick={onPick} aria-current={current ? "step" : undefined} className={`flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 py-2 text-slate-900 ${current ? "bg-indigo-100 font-bold" : "font-medium hover:bg-slate-50"}`}>
              <span aria-hidden="true" className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-[1.5px] ${done ? "border-ok bg-ok text-white" : current ? "border-indigo-600 bg-white" : "border-slate-400 bg-white"}`}>{done && <Check className="h-3.5 w-3.5" strokeWidth={3} />}</span>
              <span className="flex-1 leading-tight">{s.name}{done && <span className="sr-only"> (zrobione)</span>}</span>
              {score?.done > 0 && <span className="text-sm font-medium text-slate-600">{score.ok} z {score.max}</span>}
            </a>
            {current && s.blocks?.length > 1 && (
              <ul className="mb-2 ml-9 mt-0.5 flex flex-col">
                {s.blocks.map((b, k) => {
                  const ready = blockDone(lesson, b), slip = b.tasks.some(t => lesson.mistakes[t.id]);
                  return (
                    <li key={b.id}>
                      <button type="button" onClick={() => { goBlock(k); onPick?.(); }} aria-current={k === block ? "true" : undefined} className="flex min-h-10 w-full items-center justify-between gap-2 rounded-md px-2 text-left hover:bg-slate-50">
                        <span className={`${b.word ? "font-en" : ""} rounded px-1.5 ${k === block ? "bg-extra font-bold" : ""}`}>{blockName(lesson, b)}</span>
                        <span className={`text-sm ${ready && !slip ? "text-ok" : "text-slate-600"}`}>{ready ? (slip ? "do powtórki" : "umiesz") : k === block ? "teraz" : ""}</span>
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
        {step.kind === "verbs" && (reading
          ? <VerbPractice key={reading.id} reading={reading} index={verbs} value={lesson.verbs} onChange={v => update(l => ({ ...l, verbs: v }))} footer={<button type="button" className={secondary} onClick={next}>Przejdź do podsumowania</button>} />
          : <Missing next={next} />)}
        {step.kind === "summary" && <Summary lesson={lesson} update={update} reading={readings.find(r => lesson.steps.some(s => s.reading === r.id))} />}
      </main>
    </div>
  );
}

const Missing = ({ next }) => (
  <div className="space-y-4"><p>Tej czytanki już nie ma na liście, więc ten krok pomijamy.</p><button type="button" className={primary} onClick={next}>Dalej</button></div>
);

/* ---------- Ćwiczenie: jedno słowo albo mieszanka ---------- */

const given = (task, v) => {
  if (task.type === "gap") { let i = 0; return plain(task.parts.map(p => (typeof p === "string" || p.k === "add" ? p : { form: v?.[i++]?.trim() || "…" }))); }
  if (task.type === "order") return (v ?? []).map(i => task.chunks[i]).join(" ");
  if (task.type === "choice") return plain(task.parts.map((p, i) => (i === task.slot ? { form: v || "…" } : p)));
  return v ?? "";
};

function Block({ lesson, update, step, block, next, nextName, verbs }) {
  const ai = useClaude();
  const [note, setNote] = useState("");
  const [why, setWhy] = useState({}); // { [id]: tekst albo "…" }
  const form = useRef(null);
  const word = block.word && lesson.words[block.word];
  const tense = structById(lesson.structure);
  const get = t => lesson.answers[t.id] ?? {};
  const allDone = block.tasks.every(t => get(t).state);
  const nextButton = useRef(null);

  const type = (task, v) => {
    setNote("");
    update(l => ({ ...l, answers: { ...l.answers, [task.id]: { v } } }));
  };

  const settle = (list, reveal = false) => update(l => {
    let next = { ...l, answers: { ...l.answers }, mistakes: { ...l.mistakes } };
    const failed = [];
    for (const t of list) {
      const v = next.answers[t.id]?.v;
      const ok = !reveal && checkTask(t, v);
      next.answers[t.id] = { v, state: ok ? "ok" : "bad" };
      if (ok && t.of) delete next.mistakes[t.of]; // udana powtórka
      if (!ok && !t.of && !next.mistakes[t.id]) {
        next.mistakes[t.id] = { v: v ?? null };
        failed.push(t);
      }
    }
    // Po błędzie jeszcze jedno zdanie z tym samym słowem, najwyżej dwa na blok
    const extras = block.tasks.filter(t => t.extra).length;
    const bad = failed.find(t => t.word);
    if (bad && block.word && extras < 2) {
      const extra = extraTask(next, block, bad, verbs);
      if (extra) next = { ...next, steps: next.steps.map(s => (s.id !== step.id ? s : { ...s, blocks: s.blocks.map(b => (b.id === block.id ? { ...b, tasks: [...b.tasks, extra] } : b)) })) };
    }
    return next;
  });

  const check = () => {
    const ready = block.tasks.filter(t => !get(t).state && isFilled(t, get(t).v));
    if (!ready.length) return setNote("Najpierw uzupełnij chociaż jedno zadanie do końca.");
    setNote("");
    settle(ready);
  };
  const onEnter = e => {
    e.preventDefault();
    const inputs = [...form.current.querySelectorAll("input:not([disabled])")];
    const empty = inputs.slice(inputs.indexOf(document.activeElement) + 1).find(x => !x.value.trim());
    empty ? empty.focus() : check();
  };
  useEffect(() => { if (allDone) nextButton.current?.focus({ preventScroll: true }); }, [allDone]);

  const reopen = t => update(l => ({ ...l, answers: { ...l.answers, [t.id]: { v: get(t).v } } }));
  const accept = t => update(l => {
    const mistakes = { ...l.mistakes };
    delete mistakes[t.id];
    if (t.of) delete mistakes[t.of];
    return { ...l, mistakes, answers: { ...l.answers, [t.id]: { v: get(t).v, state: "ok" } } };
  });
  const explain = async t => {
    setWhy(w => ({ ...w, [t.id]: "Claude czyta…" }));
    try {
      const ex = { id: t.id, num: 1, structureName: tense.name, inputType: "translate", promptPl: `${HEAD(t, word)}: ${t.pl || t.source || t.wrong || t.answer}`, accepted: t.accepted.length > 1 || t.type !== "choice" ? [t.answer, ...t.accepted] : [t.answer] };
      const [r] = await askJson(explainPrompt([ex], { [t.id]: given(t, get(t).v) }));
      if (r?.ok === true && !["choice", "gap"].includes(t.type)) accept(t);
      setWhy(w => ({ ...w, [t.id]: String(r?.why ?? "") || (r?.ok ? "Ta odpowiedź też jest poprawna." : "") }));
    } catch (e) {
      setWhy(w => ({ ...w, [t.id]: e.message }));
    }
  };
  const skip = () => {
    update(l => ({ ...l, skipped: { ...l.skipped, [block.id]: true } }));
    next();
  };

  return (
    <div className="space-y-5">
      <Intro word={word} tense={tense} step={step} block={block} lesson={lesson} />
      <form ref={form} onSubmit={onEnter} className="rounded-xl border border-slate-200 bg-white px-4 pb-5 sm:px-7">
        <ul className="divide-y divide-slate-100">
          {block.tasks.map(t => {
            const { v, state } = get(t);
            return (
              <li key={t.id} className="space-y-3 py-5">
                <h2 className="font-semibold text-slate-900">{t.extra && <span className="text-extra-ink">Jeszcze jedno. </span>}{HEAD(t, word)}</h2>
                <Task task={t} v={v} state={state} onChange={x => type(t, x)} />
                {state && (
                  <div role="status" className="space-y-1">
                    <p className={`font-semibold ${state === "ok" ? "text-ok" : "text-bad"}`}>{state === "ok" ? "Dobrze" : "Poprawnie:"}{(state === "bad" || t.type === "gap") && <span className={`ml-2 font-en text-lg font-normal text-slate-900 ${state === "ok" ? "hidden" : ""}`} lang="en">{t.answer}</span>}</p>
                    {t.type === "gap" && t.pl && <p className="text-slate-600">{t.pl}</p>}
                    {why[t.id] && <p className="max-w-[65ch] rounded-lg bg-indigo-50 px-3 py-2 text-slate-800">{why[t.id]}</p>}
                    <div className="-ml-2 flex flex-wrap">
                      <button type="button" className={small} onClick={() => speak(t.answer)}><Volume2 className="h-4 w-4" />Posłuchaj</button>
                      {state === "bad" && <button type="button" className={small} onClick={() => reopen(t)}><RefreshCw className="h-4 w-4" />Popraw</button>}
                      {state === "bad" && !["choice"].includes(t.type) && <button type="button" className={small} onClick={() => accept(t)}><Check className="h-4 w-4" />Uznaj odpowiedź</button>}
                      {state === "bad" && ai.sample && !why[t.id] && isFilled(t, v) && <button type="button" className={small} onClick={() => explain(t)}><Sparkles className="h-4 w-4" />Wyjaśnij</button>}
                    </div>
                  </div>
                )}
                {!state && <button type="button" className={`${small} -ml-2`} onClick={() => settle([t], true)}><Eye className="h-4 w-4" />Pokaż odpowiedź</button>}
              </li>
            );
          })}
        </ul>
        <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
          {allDone
            ? <button ref={nextButton} type="button" className={primary} onClick={next}>Dalej{nextName ? `: ${nextName}` : ""}<ArrowRight className="h-5 w-5" /></button>
            : <><button type="button" className={primary} onClick={check}>Sprawdź</button><button type="button" className={secondary} onClick={skip}>Umiem, dalej</button></>}
          {note && <p role="alert" className="font-semibold text-bad">{note}</p>}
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

const HEAD = (t, word) => ({
  gap: t.gaps?.length > 1 ? "Wpisz czasowniki w dobrej formie" : "Wpisz czasownik w dobrej formie",
  order: "Ułóż zdanie, klikając słowa",
  translate: "Napisz po angielsku",
  build: "Zbuduj zdanie po angielsku",
  join: word ? `Powiedz to samo, używając: ${word.label}` : "Połącz w jedno zdanie",
  fix: "Znajdź i popraw błąd",
  choice: "Wybierz, co pasuje"
}[t.type]);

const box = state => (state === "ok" ? "border-ok bg-ok-soft" : state === "bad" ? "border-bad bg-bad-soft" : "border-slate-400 bg-white focus:border-indigo-600");

function Task({ task: t, v, state, onChange }) {
  const locked = Boolean(state);
  const field = `rounded-md border-2 font-en font-bold text-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:opacity-100 ${box(state)}`;

  if (t.type === "gap") {
    let n = 0;
    return (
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
    );
  }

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

  const source = t.type === "join" ? <p className="font-en text-xl text-slate-900" lang="en">{t.source}</p> : <p className="text-lg text-slate-900">{t.pl}</p>;
  return (
    <div className="space-y-3">
      {source}
      <input {...plainInput} lang="en" disabled={locked} aria-label={`${HEAD(t)}: ${t.source ?? t.pl}`} value={v ?? (t.type === "fix" ? t.wrong : "")} onChange={e => onChange(e.target.value)} className={`h-13 w-full px-3.5 text-lg sm:text-xl ${field}`} />
    </div>
  );
}

/* ---------- Podsumowanie ---------- */

function Summary({ lesson, update, reading }) {
  const rows = [];
  for (const s of lesson.steps.filter(x => x.kind === "tasks" && x.id !== "review" && x.id !== "all")) {
    const done = s.blocks.filter(b => blockDone(lesson, b) || b.tasks.some(t => lesson.answers[t.id]?.state));
    if (!done.length) continue;
    rows.push(s.id === "tense" ? ["Czas", tenseName(lesson.structure)] : [s.name, done.filter(b => b.word).map(b => lesson.words[b.word].label).join(", "), true]);
  }
  if (reading && lesson.seen.reading) rows.push(["Czytanka", reading.title, true]);
  const tried = Object.keys(lesson.verbs?.done ?? {});
  if (tried.length) rows.push(["Czasowniki z czytanki", tried.join(", "), true]);

  const tasks = new Map(lesson.steps.flatMap(s => s.blocks ?? []).flatMap(b => b.tasks).map(t => [t.id, t]));
  const wrong = Object.entries(lesson.mistakes).map(([id, m]) => [tasks.get(id), m]).filter(([t]) => t);
  const badVerbs = Object.entries(lesson.verbs?.done ?? {}).filter(([, ok]) => !ok).map(([v]) => v);

  const repeat = () => {
    const stamp = Date.now().toString(36);
    let at = 0;
    update(l => {
      const steps = l.steps.filter(s => s.id !== "review");
      const review = { id: "review", kind: "tasks", name: "Powtórka", blocks: [{ id: `review-${stamp}`, tasks: wrong.map(([t]) => ({ ...t, id: `${t.id}:${stamp}`, of: t.id, extra: false })) }] };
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

      {(wrong.length > 0 || badVerbs.length > 0) && (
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
            {badVerbs.length > 0 && <li className="px-4 py-3.5 sm:px-7">Formy czasowników: <span className="font-en text-lg font-bold" lang="en">{badVerbs.join(", ")}</span></li>}
          </ul>
        </section>
      )}
      <div className="flex flex-wrap gap-3">
        {wrong.length > 0 && <button type="button" className={primary} onClick={repeat}>Powtórz błędy ({wrong.length})</button>}
        <a href="#lekcja" className={wrong.length ? secondary : primary}>Ułóż nową lekcję</a>
      </div>
      <p className="text-sm text-slate-600">Podsumowanie zostaje tu do czasu, aż zaczniesz następną lekcję.</p>
    </div>
  );
}
