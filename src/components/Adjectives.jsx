import React, { useMemo, useRef, useState } from "react";
import { Check, CheckCircle2, Eye, EyeOff, RefreshCw, Search, Shuffle, Volume2 } from "lucide-react";
import { isAnswerCorrect } from "../lib/answers.js";
import { shuffleArray } from "../lib/generator.js";
import { speak } from "../lib/speech.js";
import { Btn, fieldClass, LevelTag, plainInput, Score, Segmented } from "./ui.jsx";

const LEVELS = [["all", "Wszystkie"], ["A1", "A1"], ["A2", "A2"], ["B1", "B1"]];

export default function Adjectives({ adjectives, stats, updateStats }) {
  const [tab, setTab] = useState("test"); // 'test' | 'pairs' | 'list'
  const [level, setLevel] = useState("all");
  const pool = useMemo(() => adjectives.filter(a => level === "all" || a.level === level), [adjectives, level]);
  const master = ids => ids.length && updateStats(prev => ({ ...prev, masteredAdjectives: [...new Set([...prev.masteredAdjectives, ...ids])] }));

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 p-3 sm:p-5">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Przymiotniki i przeciwieństwa</h2>
        <p className="mt-1 text-slate-600">{adjectives.length} par, opanowane: <strong className="text-slate-900">{stats.masteredAdjectives.length}</strong></p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Segmented label="Ćwiczenie" value={tab} onChange={setTab} options={[["test", "Test"], ["pairs", "Łączenie w pary"], ["list", "Lista"]]} />
        <Segmented label="Poziom" value={level} onChange={setLevel} options={LEVELS} />
      </div>
      {tab === "test" && <Test key={level} pool={pool} onMaster={master} />}
      {tab === "pairs" && <Pairs key={level} pool={pool} />}
      {tab === "list" && <List pool={pool} stats={stats} updateStats={updateStats} />}
    </main>
  );
}

function Test({ pool, onMaster }) {
  const [mode, setMode] = useState("sentence"); // 'sentence' | 'word' | 'both'
  const [count, setCount] = useState(10);
  const [items, setItems] = useState(() => shuffleArray(pool).slice(0, 10));
  const [answers, setAnswers] = useState({});
  const [checked, setChecked] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const refs = useRef({});

  const fields = mode === "both" ? ["en", "opp"] : ["opp"];
  const right = (a, f) => isAnswerCorrect(answers[`${a.id}-${f}`], f === "en" ? a.enAccepted : a.oppAccepted);
  const score = items.reduce((n, a) => n + fields.filter(f => right(a, f)).length, 0);
  const max = items.length * fields.length;

  const fresh = (n = count) => {
    setItems(shuffleArray(pool).slice(0, n));
    reset();
  };
  const reset = () => {
    setAnswers({});
    setChecked(false);
    setRevealed(false);
  };
  const check = () => {
    setChecked(true);
    if (!revealed) onMaster(items.filter(a => fields.every(f => right(a, f))).map(a => a.id));
  };
  const onKey = (e, key) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const keys = items.flatMap(a => fields.map(f => `${a.id}-${f}`));
    const following = refs.current[keys[keys.indexOf(key) + 1]];
    following ? following.focus() : check();
  };

  const field = (a, f, label) => {
    const key = `${a.id}-${f}`;
    const ok = right(a, f);
    return (
      <span className="inline-flex flex-wrap items-center gap-1.5">
        <input
          {...plainInput}
          ref={el => (refs.current[key] = el)}
          aria-label={label}
          value={answers[key] ?? ""}
          onChange={e => { setAnswers({ ...answers, [key]: e.target.value }); setChecked(false); }}
          onKeyDown={e => onKey(e, key)}
          className={`w-40 text-base ${fieldClass(checked && (ok ? "ok" : "bad"))}`}
        />
        {checked && !ok && <span className="rounded bg-rose-100 px-1.5 text-sm font-bold text-rose-800">{a[f]}</span>}
      </span>
    );
  };

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 p-3.5">
        <Segmented label="Rodzaj testu" value={mode} onChange={m => { setMode(m); reset(); }} options={[["sentence", "Zdanie z luką"], ["word", "Słowo → przeciwieństwo"], ["both", "PL → para EN"]]} />
        <Segmented label="Liczba zadań" value={count} onChange={n => { setCount(n); fresh(n); }} options={[[10, "10"], [20, "20"]]} />
      </div>
      <ol className="divide-y divide-slate-100">
        {items.map((a, i) => {
          const [before, after] = a.sentence.split("___");
          return (
            <li key={a.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3.5 py-2.5">
              <span className="w-6 text-right text-sm font-bold text-slate-500">{i + 1}.</span>
              {mode === "sentence" && (
                <span className="min-w-0 flex-1 basis-60 leading-10" lang="en">
                  {before}{field(a, "opp", `Zadanie ${i + 1}: przeciwieństwo słowa ${a.en}`)}{after} <span className="text-sm text-slate-500">(≠ {a.en})</span>
                </span>
              )}
              {mode === "word" && (
                <span className="flex min-w-0 flex-1 basis-60 flex-wrap items-center gap-3">
                  <span className="w-52"><strong lang="en">{a.en}</strong> <span className="text-sm text-slate-500">{a.pl}</span></span>{field(a, "opp", `Przeciwieństwo słowa ${a.en}`)}
                </span>
              )}
              {mode === "both" && (
                <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-5 gap-y-2">
                  <span className="flex flex-wrap items-center gap-2"><strong className="w-40">{a.pl}</strong>{field(a, "en", `Po angielsku: ${a.pl}`)}</span>
                  <span className="flex flex-wrap items-center gap-2"><strong className="w-40">{a.oppPl}</strong>{field(a, "opp", `Po angielsku: ${a.oppPl}`)}</span>
                </span>
              )}
              <button type="button" disabled={!checked} onClick={() => speak(mode === "sentence" ? a.sentence.replace("___", a.opp) : `${a.en}, ${a.opp}`)} aria-label={`Odsłuchaj zadanie ${i + 1}`} title={checked ? "Odsłuchaj" : "Odsłuch po sprawdzeniu"} className="rounded-md p-1.5 text-indigo-700 hover:bg-indigo-50 disabled:text-slate-300 disabled:hover:bg-transparent"><Volume2 className="h-4 w-4" /></button>
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 bg-slate-50 p-3.5">
        <Btn tone="main" icon={Check} onClick={check}>Sprawdź</Btn>
        {checked && score < max && (
          <Btn tone="retry" icon={RefreshCw} onClick={() => { setAnswers(Object.fromEntries(items.flatMap(a => fields.filter(f => right(a, f)).map(f => [`${a.id}-${f}`, answers[`${a.id}-${f}`]])))); setChecked(false); setRevealed(false); }}>Powtórz błędne</Btn>
        )}
        <Btn icon={Eye} onClick={() => { setRevealed(true); setChecked(true); }}>Pokaż odpowiedzi</Btn>
        <Btn tone="go" icon={Shuffle} onClick={() => fresh()}>Nowy zestaw</Btn>
        {checked && <Score got={score} max={max} />}
      </div>
    </section>
  );
}

// 8 par, w których żadne słowo się nie powtarza (np. "light" ma dwa przeciwieństwa)
function pickPairs(pool) {
  const used = new Set();
  const out = [];
  for (const a of shuffleArray(pool)) {
    if (used.has(a.en) || used.has(a.opp)) continue;
    used.add(a.en).add(a.opp);
    out.push(a);
    if (out.length === 8) break;
  }
  return { left: out, right: shuffleArray(out) };
}

function Pairs({ pool }) {
  const [round, setRound] = useState(() => pickPairs(pool));
  const [left, setLeft] = useState(null);
  const [done, setDone] = useState([]);
  const [miss, setMiss] = useState(null);
  const [mistakes, setMistakes] = useState(0);
  const finished = done.length === round.left.length;

  const restart = () => {
    setRound(pickPairs(pool));
    setLeft(null);
    setDone([]);
    setMiss(null);
    setMistakes(0);
  };
  const pickRight = a => {
    if (!left) return;
    if (a.id === left) {
      setDone([...done, a.id]);
      setMiss(null);
      speak(`${a.en}, ${a.opp}`);
    } else {
      setMiss(a.id);
      setMistakes(mistakes + 1);
    }
    setLeft(null);
  };
  const tile = "flex min-h-14 w-full items-center justify-center rounded-xl border-2 px-2 py-2 text-center text-lg font-bold transition-colors break-words";

  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-slate-700" role="status">{finished ? `Wszystkie pary połączone. Pomyłki: ${mistakes}.` : left ? "Teraz wybierz przeciwieństwo po prawej." : miss ? "To nie ta para. Wybierz słowo po lewej i spróbuj jeszcze raz." : "Wybierz słowo po lewej, a potem jego przeciwieństwo po prawej."}</p>
        <Btn tone="go" icon={Shuffle} onClick={restart}>Nowe pary</Btn>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:gap-x-10" lang="en">
        {round.left.map((a, i) => {
          const b = round.right[i];
          const ld = done.includes(a.id), rd = done.includes(b.id);
          return (
            <React.Fragment key={i}>
              <button type="button" disabled={ld} aria-pressed={left === a.id} onClick={() => { setLeft(a.id); setMiss(null); }} className={`${tile} ${ld ? "border-emerald-200 bg-emerald-50 text-emerald-800" : left === a.id ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-200 bg-slate-50 text-slate-900 hover:border-indigo-400"}`}>{a.en}</button>
              <button type="button" disabled={rd} onClick={() => pickRight(b)} className={`${tile} ${rd ? "border-emerald-200 bg-emerald-50 text-emerald-800" : miss === b.id ? "border-rose-400 bg-rose-50 text-rose-800" : "border-slate-200 bg-slate-50 text-slate-900 hover:border-indigo-400"}`}>{b.opp}</button>
            </React.Fragment>
          );
        })}
      </div>
    </section>
  );
}

function List({ pool, stats, updateStats }) {
  const [q, setQ] = useState("");
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState({});
  const s = q.toLowerCase().trim();
  const rows = pool.filter(a => !s || [a.en, a.pl, a.opp, a.oppPl].some(x => x.toLowerCase().includes(s)));
  const toggle = id =>
    updateStats(prev => ({ ...prev, masteredAdjectives: prev.masteredAdjectives.includes(id) ? prev.masteredAdjectives.filter(x => x !== id) : [...prev.masteredAdjectives, id] }));

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-1 basis-60">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input id="adj-search" type="search" aria-label="Szukaj przymiotnika" value={q} onChange={e => setQ(e.target.value)} placeholder="Szukaj po angielsku lub po polsku" className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-base focus:outline-none focus:ring-2 focus:ring-indigo-500/40" />
        </label>
        <Btn icon={hidden ? Eye : EyeOff} aria-pressed={hidden} onClick={() => { setHidden(!hidden); setOpen({}); }}>{hidden ? "Pokaż przeciwieństwa" : "Zakryj przeciwieństwa"}</Btn>
      </div>
      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
        {rows.map(a => {
          const known = stats.masteredAdjectives.includes(a.id);
          const covered = hidden && !open[a.id];
          return (
            <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-3.5 py-2.5 md:grid-cols-[2.5rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,2fr)_auto]">
              <span className="hidden md:block"><LevelTag level={a.level} /></span>
              <span><strong className="block text-slate-900" lang="en">{a.en}</strong><span className="text-sm text-slate-600">{a.pl}</span></span>
              {covered
                ? <button type="button" onClick={() => setOpen({ ...open, [a.id]: true })} className="rounded-lg border border-dashed border-slate-300 px-3 py-2 text-left text-sm font-semibold text-slate-600 hover:bg-amber-50">Odkryj</button>
                : <span><strong className="block text-indigo-800" lang="en">{a.opp}</strong><span className="text-sm text-slate-600">{a.oppPl}</span></span>}
              <span className="col-span-2 row-start-2 text-sm text-slate-600 md:col-span-1 md:row-start-auto" lang="en">{covered ? a.sentence.replace("___", "…") : a.sentence.replace("___", a.opp)}</span>
              <span className="flex items-center">
                <button type="button" onClick={() => speak(covered ? a.en : `${a.en}, ${a.opp}. ${a.sentence.replace("___", a.opp)}`)} aria-label={`Odsłuchaj: ${a.en}`} className="rounded-md p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-700"><Volume2 className="h-4 w-4" /></button>
                <button type="button" onClick={() => toggle(a.id)} aria-pressed={known} aria-label={`Znam: ${a.en}`} title={known ? "Oznaczono jako opanowany" : "Oznacz jako opanowany"} className={`rounded-md p-2 ${known ? "bg-emerald-100 text-emerald-700" : "text-slate-400 hover:text-slate-600"}`}><CheckCircle2 className="h-4 w-4" /></button>
              </span>
            </li>
          );
        })}
        {!rows.length && <li className="p-5 text-slate-600">Nic nie pasuje do „{q}”.</li>}
      </ul>
    </section>
  );
}
