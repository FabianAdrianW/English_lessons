import React, { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Volume2 } from "lucide-react";
import { isAnswerCorrect } from "../lib/answers.js";
import { speak } from "../lib/speech.js";
import { verbsFromReading } from "../lib/verbs.js";
import { plainInput } from "./ui.jsx";

const LIMIT = 12;
// "was/were" i "was, were" też są poprawne: każda wpisana forma musi pasować
const right = (value, forms) => {
  const all = (value ?? "").split(/\s*[/,]\s*|\s+or\s+/).filter(Boolean);
  return all.length > 0 && all.every(x => isAnswerCorrect(x, forms));
};

export function VerbPractice({ reading, index, value, onChange, footer }) {
  const [own, setOwn] = useState(null);
  const s = { at: 0, two: "", three: "", seen: false, done: {}, all: false, ...(value ?? own ?? {}) };
  const set = patch => (onChange ?? setOwn)({ ...s, ...patch });

  const every = useMemo(() => verbsFromReading(reading, index), [reading, index]);
  const list = s.all ? every : every.slice(0, LIMIT);
  const v = list[Math.min(s.at, list.length - 1)];
  const ok2 = right(s.two, v.v2), ok3 = right(s.three, v.v3);
  const finished = list.every(x => s.done[x.v1]);

  const go = at => set({ at, two: "", three: "", seen: false });
  const submit = e => {
    e.preventDefault();
    if (!s.seen) {
      if (!s.two.trim() || !s.three.trim()) {
        const empty = e.currentTarget.querySelector(!s.two.trim() ? "[data-form='2']" : "[data-form='3']");
        return empty.focus();
      }
      return set({ seen: true, done: { ...s.done, [v.v1]: ok2 && ok3 } });
    }
    const order = [...list.keys()].map(i => (s.at + 1 + i) % list.length);
    const target = order.find(i => s.done[list[i].v1] === undefined) ?? order.find(i => !s.done[list[i].v1]) ?? order[0];
    go(target);
    e.currentTarget.querySelector("[data-form='2']").focus();
  };
  const field = ok => `h-13 w-full rounded-md border-2 px-3.5 font-en text-xl font-bold text-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 ${!s.seen ? "border-slate-400 bg-white focus:border-indigo-600" : ok ? "border-ok bg-ok-soft" : "border-bad bg-bad-soft"}`;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Czasowniki z czytanki</h1>
        <p className="mt-1 text-slate-600"><span lang="en">{reading.title}</span>. Zaczynamy od nieregularnych.</p>
      </div>
      <div role="group" aria-label="Wybierz czasownik" className="flex flex-wrap gap-2" lang="en">
        {list.map((x, i) => {
          const on = x === v, d = s.done[x.v1];
          return <button key={x.v1} type="button" aria-pressed={on} onClick={() => go(i)} className={`min-h-11 rounded-md border-2 px-3.5 font-en text-lg ${on ? "border-slate-900 bg-slate-900 font-bold text-white" : d === true ? "border-ok bg-ok-soft" : d === false ? "border-bad bg-bad-soft" : "border-slate-300 bg-white"}`}>{x.v1}<span className="sr-only" lang="pl">{d === true ? " (umiesz)" : d === false ? " (do powtórki)" : ""}</span></button>;
        })}
        {every.length > LIMIT && <button type="button" lang="pl" onClick={() => set({ all: !s.all, at: 0, two: "", three: "", seen: false })} className="min-h-11 rounded-md px-3 font-semibold text-indigo-700 underline underline-offset-4">{s.all ? `Tylko ${LIMIT}` : `Pokaż wszystkie (${every.length})`}</button>}
      </div>

      <form onSubmit={submit} className="space-y-5 rounded-xl border border-slate-200 bg-white p-4 sm:p-7">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <h2 className="font-en text-4xl font-bold leading-tight text-slate-900" lang="en">{v.v1}</h2>
          <p className="text-xl text-slate-600">{v.pl}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block font-semibold">Past Simple<input {...plainInput} data-form="2" lang="en" readOnly={s.seen} value={s.two} onChange={e => set({ two: e.target.value })} className={`mt-1.5 ${field(ok2)}`} /></label>
          <label className="block font-semibold">III forma<input {...plainInput} data-form="3" lang="en" readOnly={s.seen} value={s.three} onChange={e => set({ three: e.target.value })} className={`mt-1.5 ${field(ok3)}`} /></label>
        </div>
        <div>
          <h3 className="font-semibold">Zdanie z tekstu</h3>
          <p className="mt-1 font-en text-xl leading-relaxed text-slate-900" lang="en">{v.before}<mark className="rounded bg-tense px-2 text-inherit">{s.seen ? v.slot : "…"}</mark>{v.after}</p>
        </div>
        <div role="status" className="min-h-7">
          {s.seen && (
            <p className={`flex flex-wrap items-center gap-x-2 font-semibold ${ok2 && ok3 ? "text-ok" : "text-bad"}`}>
              {ok2 && ok3 ? "Dobrze:" : "Poprawnie:"}<span className="font-en text-lg text-slate-900" lang="en">{v.v1}, {v.v2.join("/")}, {v.v3.join("/")}</span>
              <button type="button" aria-label="Posłuchaj form" onClick={() => speak(`${v.v1}, ${v.v2.join(", ")}, ${v.v3.join(", ")}`)} className="rounded p-2 text-indigo-700 hover:bg-indigo-50"><Volume2 className="h-5 w-5" /></button>
              {!(ok2 && ok3) && <span className="font-medium text-slate-600">Wróci na końcu listy.</span>}
            </p>
          )}
          {!s.seen && finished && <p className="font-semibold text-ok">Wszystkie zrobione. Możesz powtórzyć dowolny.</p>}
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="submit" className="inline-flex min-h-13 items-center gap-2 rounded-lg bg-indigo-600 px-7 text-lg font-bold text-white hover:bg-indigo-700">{s.seen ? <>Następny czasownik<ArrowRight className="h-5 w-5" /></> : "Sprawdź"}</button>
          {footer}
        </div>
      </form>
    </div>
  );
}

export const VerbsPage = ({ reading, index }) => (
  <main className="mx-auto w-full max-w-4xl flex-1 space-y-3 p-4 sm:p-6">
    <a href={`#r-${reading.id}`} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-indigo-700 hover:underline"><ArrowLeft className="h-4 w-4" />Wróć do czytanki</a>
    <VerbPractice reading={reading} index={index} />
  </main>
);
