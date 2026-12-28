import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Eye, RefreshCw, Sparkles, Square, Trash2, Volume2 } from "lucide-react";
import { GRAMMAR_STRUCTURES, structById } from "../data/grammar.js";
import { isAnswerCorrect } from "../lib/answers.js";
import { askJson, readingPrompt, useClaude, writingPrompt } from "../lib/claude.js";
import { cleanGenerated, LEVELS, parseText, plainText, splitByGlossary, wordCount } from "../lib/content.js";
import { speak, stopSpeech } from "../lib/speech.js";
import { verbsFromReading } from "../lib/verbs.js";
import { splitLinkers } from "./marks.jsx";
import { Btn, fieldClass, LevelTag, Notice, plainInput, Score, Segmented } from "./ui.jsx";

const selectClass = "min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/40";

export function ReadingList({ readings, stats, filter, setFilter, onGenerated }) {
  const ai = useClaude();
  const shown = readings.filter(r => (filter.level === "all" || r.level === filter.level) && (filter.structure === "all" || r.structure === filter.structure));
  const groups = GRAMMAR_STRUCTURES.map(g => [g, shown.filter(r => r.structure === g.id)]).filter(([, list]) => list.length);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 p-3 sm:p-5">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Czytanki</h2>
        <p className="mt-1 max-w-[65ch] text-slate-600">Każda ćwiczy jedną strukturę na wybranym poziomie. Przeczytaj, podświetl formy, a potem uzupełnij ten sam tekst z lukami.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-[auto_minmax(0,20rem)] sm:items-end">
        <div>
          <span className="mb-1 block text-sm font-semibold text-slate-600">Poziom</span>
          <Segmented label="Poziom" value={filter.level} onChange={level => setFilter({ ...filter, level })} options={[["all", "Wszystkie"], ...LEVELS.map(l => [l, l])]} />
        </div>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-slate-600">Struktura</span>
          <select id="reading-structure" className={selectClass} value={filter.structure} onChange={e => setFilter({ ...filter, structure: e.target.value })}>
            <option value="all">Wszystkie struktury</option>
            {GRAMMAR_STRUCTURES.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </label>
      </div>

      {ai.sample && <NewReading filter={filter} onGenerated={onGenerated} />}

      {groups.map(([g, list]) => (
        <section key={g.id}>
          <h3 className="mb-2 font-bold text-slate-900">{g.name} <span className="font-normal text-slate-500">{g.subtitle}</span></h3>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {list.map(r => {
              const done = stats.readings[r.id];
              return (
                <li key={r.id}>
                  <a href={`#r-${r.id}`} className="flex h-full items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition-colors hover:border-indigo-400 hover:bg-indigo-50/40">
                    <span>
                      <span className="flex flex-wrap items-center gap-2 text-sm text-slate-600"><LevelTag level={r.level} />{r.topic}<span className="text-slate-500">{wordCount(r)} słów</span>{r.custom && <span className="font-semibold text-violet-700">od Claude</span>}</span>
                      <span className="mt-1.5 block font-semibold text-slate-900">{r.title}</span>
                    </span>
                    {done && <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-emerald-700"><CheckCircle2 className="h-4 w-4" />{done.best}%</span>}
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {!groups.length && (
        <p className="rounded-xl border border-dashed border-slate-300 p-6 text-slate-600">
          Nie ma czytanki dla tego połączenia poziomu i struktury.{ai.sample ? " Możesz ją zamówić u Claude powyżej." : " Zmień poziom albo strukturę."}
        </p>
      )}
    </main>
  );
}

function NewReading({ filter, onGenerated }) {
  const [structure, setStructure] = useState(filter.structure === "all" ? "present_simple" : filter.structure);
  const [level, setLevel] = useState(filter.level === "all" ? "A2" : filter.level);
  const [topic, setTopic] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { if (filter.structure !== "all") setStructure(filter.structure); }, [filter.structure]);
  useEffect(() => { if (filter.level !== "all") setLevel(filter.level); }, [filter.level]);

  const submit = async e => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const reading = cleanGenerated(await askJson(readingPrompt({ structure, level, topic: topic.trim() })), { structure, level });
      if (!reading) throw new Error("Ta czytanka wyszła niekompletna, więc jej nie zapisałem. Spróbuj jeszcze raz.");
      setTopic("");
      onGenerated(reading);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-violet-200 bg-violet-50 p-4">
      <h3 className="flex items-center gap-2 font-bold text-violet-950"><Sparkles className="h-4 w-4 text-violet-600" />Nowa czytanka na twój temat</h3>
      <div className="grid gap-3 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_7rem_auto] md:items-end">
        <label className="block"><span className="mb-1 block text-sm font-semibold text-violet-950">Temat</span>
          <input id="new-topic" className={selectClass} maxLength={120} value={topic} onChange={e => setTopic(e.target.value)} placeholder="np. Minecraft, wulkany, szpital dla zwierząt" /></label>
        <label className="block"><span className="mb-1 block text-sm font-semibold text-violet-950">Struktura</span>
          <select id="new-structure" className={selectClass} value={structure} onChange={e => setStructure(e.target.value)}>{GRAMMAR_STRUCTURES.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
        <label className="block"><span className="mb-1 block text-sm font-semibold text-violet-950">Poziom</span>
          <select id="new-level" className={selectClass} value={level} onChange={e => setLevel(e.target.value)}>{LEVELS.map(l => <option key={l}>{l}</option>)}</select></label>
        <Btn tone="ai" type="submit" disabled={busy} className="min-h-11">{busy ? "Claude pisze…" : "Napisz"}</Btn>
      </div>
      {busy && <p role="status" className="text-sm text-violet-900">To może potrwać do minuty. Gotowa czytanka otworzy się sama i zostanie na liście.</p>}
      {error && <Notice onClose={() => setError("")}>{error}</Notice>}
    </form>
  );
}

// embedded: krok lekcji (bez powrotu do listy i następnej czytanki)
export function ReadingView({ reading, readings, stats, updateStats, onRemove, verbs, embedded = false, onVerbs }) {
  const g = structById(reading.structure);
  const [mode, setMode] = useState("read"); // 'read' | 'forms' | 'gaps'
  const [gaps, setGaps] = useState({});
  const [checkedSteps, setCheckedSteps] = useState({}); // { [akapit]: "checked" | "revealed" }
  const [truth, setTruth] = useState({});
  const [step, setStep] = useState(0); // akapit w trybie luk
  const [shownWords, setShownWords] = useState({});
  const [marks, setMarks] = useState({ verbs: true, linkers: true }); // co podświetlić
  const verbCount = useMemo(() => verbsFromReading(reading, verbs).length, [reading, verbs]);
  const [slow, setSlow] = useState(false);
  const [line, setLine] = useState(-1);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => stopSpeech, [reading.id]);

  const paragraphs = useMemo(() => {
    let n = 0;
    return reading.paragraphs.map(p => parseText(p).map(part => (typeof part === "string" ? part : { ...part, n: n++ })));
  }, [reading]);
  const forms = paragraphs.flat().filter(p => typeof p !== "string");
  const right = f => isAnswerCorrect(gaps[f.n], [f.form]);
  const gapScore = forms.filter(right).length;
  const gapSteps = paragraphs.map((parts, i) => [i, parts.filter(p => typeof p !== "string")]).filter(([, list]) => list.length);
  const [stepPar, stepForms] = gapSteps[step];
  const gapsChecked = Boolean(checkedSteps[step]);
  const stepScore = stepForms.filter(right).length;
  const allChecked = gapSteps.every((_, i) => checkedSteps[i]);

  const checkStep = (how = "checked") => {
    const next = { ...checkedSteps, [step]: how };
    setCheckedSteps(next);
    // wynik liczy się po całym tekście i tylko bez podglądania
    if (gapSteps.every((_, i) => next[i] === "checked")) save(Math.round((100 * gapScore) / forms.length));
  };
  const goTo = i => {
    setStep(i);
    document.getElementById("reading-text")?.scrollIntoView({ block: "start" });
  };
  const answered = Object.keys(truth).length;
  const truthScore = reading.questions.filter(([, right], i) => truth[i] === right).length;

  const save = pct =>
    updateStats(prev => ({ ...prev, readings: { ...prev.readings, [reading.id]: { best: Math.max(prev.readings[reading.id]?.best ?? 0, pct) } } }));

  const answer = (i, value) => {
    if (truth[i] !== undefined) return;
    const next = { ...truth, [i]: value };
    setTruth(next);
    if (Object.keys(next).length === reading.questions.length)
      save(Math.round((100 * reading.questions.filter(([, right], k) => next[k] === right).length) / reading.questions.length));
  };

  const listen = async () => {
    if (line >= 0) {
      stopSpeech();
      return setLine(-1);
    }
    setLine(0);
    await speak([reading.title + ".", ...reading.paragraphs.map(plainText)], { rate: slow ? 0.75 : 0.95, onLine: i => setLine(i) });
    setLine(-1);
  };

  const next = e => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const all = [...document.querySelectorAll("input[data-gap]")];
    const following = all[all.indexOf(e.target) + 1];
    following ? following.focus() : checkStep();
  };

  const Tag = embedded ? "div" : "main";
  const siblings = readings.filter(r => r.structure === reading.structure);
  const nextReading = siblings[siblings.findIndex(r => r.id === reading.id) + 1] ?? readings[readings.findIndex(r => r.id === reading.id) + 1];

  return (
    <Tag className={embedded ? "space-y-5" : "mx-auto w-full max-w-6xl flex-1 space-y-5 p-3 sm:p-5"}>
      {!embedded && <a href="#czytanki" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:underline"><ArrowLeft className="h-4 w-4" />Wszystkie czytanki</a>}
      <div>
        <p className="flex flex-wrap items-center gap-2 text-sm text-slate-600"><LevelTag level={reading.level} />{g.name}, {reading.topic.toLowerCase()}, {wordCount(reading)} słów</p>
        <h2 className="mt-1 font-en text-3xl font-bold leading-tight text-slate-900" lang="en">{reading.title}</h2>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Segmented label="Tryb czytanki" value={mode} onChange={setMode} options={[["read", "Czytaj"], ["forms", "Podświetl"], ["gaps", "Uzupełnij luki"]]} />
        {mode !== "gaps" && <Btn icon={line >= 0 ? Square : Volume2} onClick={listen}>{line >= 0 ? "Zatrzymaj" : "Posłuchaj"}</Btn>}
        {mode !== "gaps" && <Btn aria-pressed={slow} onClick={() => setSlow(!slow)} className={slow ? "ring-2 ring-indigo-500" : ""}>Wolniej</Btn>}
      </div>

      <div className={`grid gap-5 ${embedded ? "" : "lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)] lg:items-start"}`}>
        <article id="reading-text" className="scroll-mt-20 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
          {mode === "gaps" && (
            <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Akapity">
              <span className="mr-1 text-sm font-semibold text-slate-600">Akapit {step + 1} z {gapSteps.length}</span>
              {gapSteps.map((_, i) => (
                <button key={i} type="button" aria-label={`Akapit ${i + 1}`} aria-current={i === step ? "step" : undefined} onClick={() => goTo(i)}
                  className={`h-10 w-10 rounded-full border text-sm font-bold ${i === step ? "border-indigo-600 bg-indigo-600 text-white" : checkedSteps[i] ? "border-emerald-300 bg-emerald-100 text-emerald-800" : "border-slate-200 bg-white text-slate-600 hover:border-indigo-400"}`}>{i + 1}</button>
              ))}
            </div>
          )}
          {mode === "read" && reading.glossary.length > 0 && <p className="mb-3 text-sm text-slate-600">Dotknij podkreślonego słowa, żeby zobaczyć tłumaczenie.</p>}
          {mode === "forms" && (
            <div role="group" aria-label="Co podświetlić" className="mb-4 flex flex-wrap gap-2">
              <button type="button" aria-pressed={marks.verbs} onClick={() => setMarks({ ...marks, verbs: !marks.verbs })} className={`min-h-11 rounded-md border px-4 font-semibold text-slate-900 ${marks.verbs ? "border-[#c79e00] bg-tense" : "border-slate-400 bg-white"}`}>Czasowniki</button>
              <button type="button" aria-pressed={marks.linkers} onClick={() => setMarks({ ...marks, linkers: !marks.linkers })} className={`min-h-11 rounded-md border px-4 font-semibold text-slate-900 ${marks.linkers ? "border-[#d9679d] bg-extra" : "border-slate-400 bg-white"}`}>Spójniki</button>
            </div>
          )}
          {mode === "forms" && g.isVs && (
            <p className="mb-3 flex flex-wrap gap-2 text-sm">
              <mark className="rounded bg-tense px-1.5 text-slate-900">{g.vsLeft.title}</mark>
              <mark className="rounded bg-sky-100 px-1.5 text-sky-900">{g.vsRight.title}</mark>
            </p>
          )}
          {mode === "forms" && reading.structure === "conditionals" && (
            <p className="mb-3 flex flex-wrap gap-2 text-sm">
              <mark className="rounded bg-tense px-1.5 text-slate-900">Present Simple</mark>
              <mark className="rounded bg-sky-100 px-1.5 text-sky-900">will + V1</mark>
            </p>
          )}
          <div className={`max-w-[68ch] space-y-4 font-en text-lg text-slate-900 ${mode === "gaps" ? "leading-[2.6]" : "leading-relaxed"}`} lang="en">
            {paragraphs.map((parts, i) => (mode === "gaps" && i !== stepPar ? null :
              <p key={i} className={line === i + 1 ? "-mx-2 rounded bg-amber-50 px-2" : ""}>
                {mode === "read" && splitByGlossary(plainText(reading.paragraphs[i]), reading.glossary).map((part, k) => {
                  if (typeof part === "string") return part;
                  const key = `${i}-${k}`;
                  return (
                    <React.Fragment key={k}>
                      <span role="button" tabIndex={0} aria-expanded={Boolean(shownWords[key])} onClick={() => setShownWords({ ...shownWords, [key]: !shownWords[key] })}
                        onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setShownWords({ ...shownWords, [key]: !shownWords[key] }); } }}
                        className="cursor-pointer rounded underline decoration-indigo-400 decoration-dotted decoration-2 underline-offset-4 hover:bg-indigo-50">{part.word}</span>
                      {shownWords[key] && <span lang="pl" className="ml-1 rounded bg-indigo-100 px-1.5 text-base text-indigo-900">{part.pl}</span>}
                    </React.Fragment>
                  );
                })}
                {mode !== "read" && parts.map((part, k) => {
                  if (typeof part === "string") return mode === "forms" && marks.linkers
                    ? splitLinkers(part).map((x, n) => (typeof x === "string" ? x : <mark key={`${k}-${n}`} className="rounded bg-extra px-0.5 text-inherit">{x.linker}</mark>))
                    : part;
                  if (mode === "forms") return marks.verbs ? <mark key={k} className={`rounded px-0.5 ${part.second ? "bg-sky-200" : "bg-tense"} text-slate-900`}>{part.form}</mark> : part.form;
                  const ok = isAnswerCorrect(gaps[part.n], [part.form]);
                  return (
                    <span key={k} className="inline-flex flex-wrap items-center gap-1 align-middle leading-normal">
                      <input
                        {...plainInput}
                        data-gap
                        aria-label={`Luka ${part.n + 1}, podpowiedź: ${part.base}`}
                        value={gaps[part.n] ?? ""}
                        onChange={e => { setGaps({ ...gaps, [part.n]: e.target.value }); if (checkedSteps[step] === "checked") setCheckedSteps({ ...checkedSteps, [step]: undefined }); }}
                        onKeyDown={next}
                        style={{ width: `${Math.max(part.form.length, 6) + 3}ch` }}
                        className={`max-w-full text-base ${fieldClass(gapsChecked && (ok ? "ok" : "bad"))}`}
                      />
                      <span className="text-sm text-slate-500">({part.base})</span>
                      {gapsChecked && !ok && <span className="rounded bg-rose-100 px-1.5 text-sm font-bold text-rose-800">{part.form}</span>}
                    </span>
                  );
                })}
              </p>
            ))}
          </div>
          {mode === "gaps" && (
            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-4">
              {!gapsChecked && <Btn tone="main" icon={Check} onClick={() => checkStep()}>Sprawdź akapit</Btn>}
              {gapsChecked && step + 1 < gapSteps.length && <Btn tone="main" onClick={() => goTo(step + 1)}>Następny akapit<ArrowRight className="h-4 w-4" /></Btn>}
              {gapsChecked && stepScore < stepForms.length && (
                <Btn tone="retry" icon={RefreshCw} onClick={() => {
                  const wrong = new Set(stepForms.filter(f => !right(f)).map(f => String(f.n)));
                  setGaps(Object.fromEntries(Object.entries(gaps).filter(([n]) => !wrong.has(n))));
                  if (checkedSteps[step] === "checked") setCheckedSteps({ ...checkedSteps, [step]: undefined });
                }}>Popraw błędne</Btn>
              )}
              {!gapsChecked && <Btn icon={Eye} onClick={() => checkStep("revealed")}>Pokaż odpowiedzi</Btn>}
              {gapsChecked && <Score got={stepScore} max={stepForms.length} />}
              {allChecked && <span className="text-sm font-semibold text-slate-700">Cały tekst: {gapScore}/{forms.length}</span>}
            </div>
          )}
        </article>

        {reading.glossary.length > 0 && (
          <aside className={`rounded-xl border border-slate-200 bg-white p-4 ${embedded ? "" : "lg:sticky lg:top-20"}`}>
            <h3 className="font-bold text-slate-900">Słowniczek</h3>
            <dl className={embedded ? "mt-2 grid gap-x-8 sm:grid-cols-2" : "mt-2 divide-y divide-slate-100"}>
              {reading.glossary.map(([en, pl]) => (
                <div key={en} className="flex items-center justify-between gap-3 py-1.5">
                  <dt className="flex items-center gap-1 font-semibold text-slate-900" lang="en">
                    <button type="button" onClick={() => speak(en)} aria-label={`Odsłuchaj: ${en}`} className="-ml-1 rounded p-1 text-slate-500 hover:bg-indigo-50 hover:text-indigo-700"><Volume2 className="h-4 w-4" /></button>{en}
                  </dt>
                  <dd className="text-right text-slate-600">{pl}</dd>
                </div>
              ))}
            </dl>
          </aside>
        )}
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-bold text-slate-900">Prawda czy fałsz?</h3>
          {answered === reading.questions.length && (
            <span className="flex flex-wrap items-center gap-2"><Score got={truthScore} max={reading.questions.length} /><Btn icon={RefreshCw} onClick={() => setTruth({})}>Jeszcze raz</Btn></span>
          )}
        </div>
        <ul className="mt-2 divide-y divide-slate-100">
          {reading.questions.map(([q, right], i) => (
            <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span className="min-w-0 flex-1 basis-64" lang="en">{q}</span>
              <span className="flex items-center gap-2">
                {[[true, "Prawda"], [false, "Fałsz"]].map(([value, label]) => {
                  const picked = truth[i] === value;
                  const tone = truth[i] === undefined ? "bg-slate-100 text-slate-700 border-slate-200 hover:border-indigo-400" : value === right ? "bg-emerald-700 text-white border-emerald-700" : picked ? "bg-rose-600 text-white border-rose-600 line-through" : "bg-slate-50 text-slate-500 border-slate-200";
                  return <button key={label} type="button" aria-pressed={picked} onClick={() => answer(i, value)} className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${tone}`}>{label}</button>;
                })}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {reading.writing && <Writing key={reading.id} reading={reading} />}

      {verbCount > 0 && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:px-6">
          <p className="text-lg font-semibold text-slate-900">Różne czasowniki w tym tekście: {verbCount}</p>
          {onVerbs
            ? <button type="button" onClick={onVerbs} className="min-h-13 rounded-lg bg-indigo-600 px-6 text-lg font-bold text-white hover:bg-indigo-700">Przećwicz czasowniki z tekstu</button>
            : <a href={`#v-${reading.id}`} className="inline-flex min-h-13 items-center rounded-lg bg-indigo-600 px-6 text-lg font-bold text-white hover:bg-indigo-700">Przećwicz czasowniki z tekstu</a>}
        </section>
      )}

      {!embedded && <div className="flex flex-wrap items-center justify-between gap-3">
        {reading.custom ? (
          confirmDelete
            ? <span className="flex flex-wrap items-center gap-2 text-sm">Usunąć tę czytankę? <Btn className="text-rose-700" onClick={() => onRemove(reading.id)}>Tak, usuń</Btn><Btn onClick={() => setConfirmDelete(false)}>Zostaw</Btn></span>
            : <Btn icon={Trash2} onClick={() => setConfirmDelete(true)}>Usuń czytankę</Btn>
        ) : <span />}
        {nextReading && <a href={`#r-${nextReading.id}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-700">Następna: {nextReading.title}<ArrowRight className="h-4 w-4 shrink-0" /></a>}
      </div>}
    </Tag>
  );
}

function Writing({ reading }) {
  const ai = useClaude();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const check = async () => {
    setBusy(true);
    setError("");
    try {
      const r = await askJson(writingPrompt({ reading, text }));
      setResult({
        corrected: String(r?.corrected ?? ""), comment: String(r?.comment ?? ""),
        mistakes: (Array.isArray(r?.mistakes) ? r.mistakes : []).map(m => ({ was: String(m?.was ?? ""), now: String(m?.now ?? ""), why: String(m?.why ?? "") }))
      });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
      <div>
        <h3 className="text-lg font-bold text-slate-900">Teraz ty</h3>
        <label htmlFor="writing" className="text-slate-700">{reading.writing}</label>
      </div>
      <textarea id="writing" lang="en" spellCheck={false} rows={5} maxLength={3000} value={text} onChange={e => setText(e.target.value)} className="w-full rounded-lg border border-slate-300 p-3 text-base leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/40" />
      {ai.sample
        ? <Btn tone="ai" icon={Sparkles} disabled={busy || text.trim().length < 10} onClick={check}>{busy ? "Claude czyta…" : "Sprawdź z Claude"}</Btn>
        : <p className="text-sm text-slate-600">Sprawdzanie tekstu przez Claude działa w artefakcie na claude.ai.</p>}
      {error && <Notice onClose={() => setError("")}>{error}</Notice>}
      {result && (
        <div className="space-y-3 rounded-lg bg-slate-50 p-4" role="status">
          <p className="text-slate-800">{result.comment}</p>
          {result.mistakes.length > 0 && (
            <ul className="divide-y divide-slate-200">
              {result.mistakes.map((m, i) => (
                <li key={i} className="py-2"><del className="text-rose-700">{m.was}</del> <strong className="text-emerald-800">{m.now}</strong><span className="block text-sm text-slate-600">{m.why}</span></li>
              ))}
            </ul>
          )}
          {result.corrected && <p className="whitespace-pre-wrap leading-relaxed" lang="en"><span className="block text-sm font-semibold text-slate-600" lang="pl">Poprawiona wersja</span>{result.corrected}</p>}
        </div>
      )}
    </section>
  );
}
