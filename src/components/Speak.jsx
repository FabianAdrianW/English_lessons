import React, { useEffect, useState } from "react";
import { ArrowRight, Check, Play, Shuffle, Square } from "lucide-react";
import { TOPICS } from "../data/topics.js";
import { Chip } from "./marks.jsx";

const MINUTE = 60;

// Minuta mówienia: uczeń mówi, a nauczyciel odhacza zwroty z lekcji
export function Speak({ lesson, update, next, tense }) {
  const topics = TOPICS[lesson.structure];
  const { topic = 0, used = {} } = lesson.speak ?? {};
  const [en, pl] = topics[topic % topics.length];
  const words = Object.values(lesson.words);
  const [left, setLeft] = useState(null); // null = zegar stoi
  useEffect(() => {
    if (!left) return undefined;
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  const set = patch => update(l => ({ ...l, speak: { topic, used, ...patch } }));
  const count = words.filter(w => used[w.id]).length;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold leading-snug text-slate-900 sm:text-4xl">Mów przez minutę</h1>
        <p className="max-w-[62ch]">Opowiedz na głos w <Chip tone="bg-tense">{tense}</Chip>{words.length > 0 && " i użyj zwrotów z lekcji. Druga osoba odhacza te, które usłyszy"}.</p>
      </div>
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 sm:p-7">
        <div>
          <p className="font-en text-2xl font-bold leading-snug text-slate-900 sm:text-3xl" lang="en">{en}</p>
          <p className="mt-1 text-lg text-slate-600">{pl}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => setLeft(left ? null : MINUTE)} className="inline-flex min-h-13 items-center gap-2 rounded-lg bg-indigo-600 px-6 text-lg font-bold text-white hover:bg-indigo-700">{left ? <><Square className="h-5 w-5" />Stop</> : <><Play className="h-5 w-5" />{left === 0 ? "Jeszcze raz" : "Start"}</>}</button>
          <span role="timer" className="min-w-16 text-2xl font-bold tabular-nums text-slate-900">{left === null ? "1:00" : `0:${String(left).padStart(2, "0")}`.replace("0:60", "1:00")}</span>
          <button type="button" onClick={() => { setLeft(null); set({ topic: topic + 1, used: {} }); }} className="inline-flex min-h-13 items-center gap-2 rounded-lg border border-slate-400 bg-white px-5 font-semibold text-slate-900 hover:border-slate-900"><Shuffle className="h-5 w-5" />Inny temat</button>
          {left === 0 && <span role="status" className="font-semibold text-ok">Minuta minęła</span>}
        </div>
        {words.length > 0 && (
          <div className="space-y-2 border-t border-slate-100 pt-4">
            <h2 className="font-semibold">Użyte zwroty: {count} z {words.length}</h2>
            <div className="flex flex-wrap gap-2">
              {words.map(w => (
                <button key={w.id} type="button" aria-pressed={Boolean(used[w.id])} onClick={() => set({ used: { ...used, [w.id]: !used[w.id] } })} className={`inline-flex min-h-13 items-center gap-2 rounded-lg border-2 px-4 text-left ${used[w.id] ? "border-ok bg-ok-soft" : "border-[#d9679d] bg-extra"}`}>
                  {used[w.id] && <Check className="h-5 w-5 text-ok" strokeWidth={3} />}<span><span className="font-en text-lg font-bold text-slate-900" lang="en">{w.label}</span> <span className="text-slate-700">{w.pl}</span></span>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
      <button type="button" onClick={next} className="inline-flex min-h-13 items-center gap-2 rounded-lg border border-slate-400 bg-white px-6 text-lg font-bold text-slate-900 hover:border-slate-900">Dalej: Podsumowanie<ArrowRight className="h-5 w-5" /></button>
    </div>
  );
}
