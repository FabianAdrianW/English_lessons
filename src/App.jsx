import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BookOpen, FileText, GraduationCap, ListChecks } from "lucide-react";
import readingsRaw from "./data/readings.txt?raw";
import adjectivesRaw from "./data/adjectives.txt?raw";
import verbsRaw from "./data/verbs-extra.txt?raw";
import { parseAdjectives, parseReadings } from "./lib/content.js";
import { parseBank } from "./lib/lesson.js";
import { verbIndex } from "./lib/verbs.js";
import { readLocal, useCustomReadings, useLesson, useStats, writeLocal } from "./lib/store.js";
import { stopSpeech } from "./lib/speech.js";
import Worksheet from "./components/Worksheet.jsx";
import Verbs from "./components/Verbs.jsx";
import Adjectives from "./components/Adjectives.jsx";
import Planner from "./components/Planner.jsx";
import { LessonHeader, LessonRun } from "./components/Lesson.jsx";
import { VerbsPage } from "./components/VerbPractice.jsx";
import { ReadingList, ReadingView } from "./components/Readings.jsx";

const READINGS = parseReadings(readingsRaw);
const ADJECTIVES = parseAdjectives(adjectivesRaw);
const VERBS = verbIndex(verbsRaw);
const BANKS = Object.values(import.meta.glob("./data/lessons/*.txt", { query: "?raw", import: "default", eager: true })).map(parseBank);

const FILTER_KEY = "engmaster_reading_filter_v1";

const TABS = [
  ["lekcja", "Lekcja", GraduationCap],
  ["czytanki", "Czytanki", FileText],
  ["czasowniki", "Słownictwo", BookOpen],
  ["arkusz", "Szybki arkusz", ListChecks]
];
const VIEWS = ["lekcja", "czytanki", "czasowniki", "przymiotniki", "arkusz"];

function useHash() {
  const read = () => {
    let h = window.location.hash.slice(1);
    try {
      h = decodeURIComponent(h);
    } catch {
      h = "";
    }
    return h === "zestawy" ? "arkusz" : h || "lekcja"; // stary adres arkuszy
  };
  const [hash, setHash] = useState(read);
  const listScroll = useRef(0); // po powrocie z czytanki lista stoi tam, gdzie była
  useEffect(() => {
    const on = () => setHash(old => {
      if (old === "czytanki") listScroll.current = window.scrollY;
      return read();
    });
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  useLayoutEffect(() => {
    window.scrollTo(0, hash === "czytanki" ? listScroll.current : 0);
  }, [hash]);
  return hash;
}

export default function App() {
  const hash = useHash();
  const { stats, updateStats, cloud } = useStats();
  const { custom, addReading, removeReading } = useCustomReadings();
  const [lesson, updateLesson] = useLesson();
  const [filter, setFilter] = useState(() => ({ level: readLocal(FILTER_KEY)?.level ?? "all", structure: "all" }));
  useEffect(() => writeLocal(FILTER_KEY, { level: filter.level }), [filter.level]); // wybrany poziom zostaje na następny raz
  const readings = useMemo(() => [...custom, ...READINGS], [custom]);
  const byId = id => readings.find(r => r.id === id);
  const reading = hash.startsWith("r-") ? byId(hash.slice(2)) : null;
  const verbsOf = hash.startsWith("v-") ? byId(hash.slice(2)) : null;
  const stepAt = lesson && /^krok-\d+$/.test(hash) ? Number(hash.slice(5)) : -1;
  const running = stepAt >= 0 && stepAt < lesson?.steps.length;
  const view = /^[rv]-/.test(hash) ? "czytanki" : VIEWS.includes(hash) ? hash : "lekcja";
  const tab = view === "przymiotniki" ? "czasowniki" : view;

  useEffect(() => stopSpeech, [hash]);

  if (running) return (
    <div className="flex min-h-screen flex-col bg-slate-50 font-sans text-slate-800">
      <LessonHeader lesson={lesson} />
      <LessonRun lesson={lesson} update={updateLesson} at={stepAt} readings={readings} stats={stats} updateStats={updateStats} verbs={VERBS} />
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 font-sans text-slate-800">
      <header className="z-40 border-b border-slate-200 bg-white text-slate-900 lg:sticky lg:top-0">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-8 gap-y-2 px-3 py-2 sm:px-6 lg:h-14 lg:flex-nowrap lg:py-0">
          <p className="text-lg font-bold">EngMaster</p>
          <nav aria-label="Główne" className="order-last grid w-full grid-cols-4 gap-1 lg:order-none lg:flex lg:w-auto">
            {TABS.map(([id, label, Icon]) => (
              <a key={id} href={`#${id}`} aria-current={tab === id ? "page" : undefined}
                className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-center text-xs font-semibold leading-tight sm:flex-row sm:gap-1.5 sm:px-3.5 sm:text-sm lg:min-h-10 ${tab === id ? "bg-slate-900 text-white" : "text-slate-900 hover:bg-slate-50"}`}>
                <Icon className="h-4 w-4 shrink-0" />{label}
              </a>
            ))}
          </nav>
          <p className="ml-auto text-right text-xs text-slate-600">{cloud ? "Postęp zapisany na koncie" : "Postęp w tej przeglądarce"}</p>
        </div>
      </header>

      {view === "lekcja" && <Planner banks={BANKS} readings={readings} stats={stats} verbs={VERBS} lesson={lesson} update={updateLesson} />}
      {view === "arkusz" && (
        <Worksheet stats={stats} updateStats={updateStats} openReadings={structure => { setFilter({ level: "all", structure }); window.location.hash = "czytanki"; }} />
      )}
      {view === "czytanki" && (verbsOf
        ? <VerbsPage key={verbsOf.id} reading={verbsOf} verbs={VERBS} banks={BANKS} />
        : reading
          ? <ReadingView key={reading.id} reading={reading} readings={readings} stats={stats} updateStats={updateStats} verbs={VERBS} onRemove={id => { window.location.hash = "czytanki"; removeReading(id); }} />
          : <ReadingList readings={readings} stats={stats} filter={filter} setFilter={setFilter} onGenerated={r => { addReading(r); window.location.hash = `r-${r.id}`; }} />)}
      {tab === "czasowniki" && (
        <nav aria-label="Słownictwo" className="mx-auto flex w-full max-w-6xl gap-2 px-3 pt-4 sm:px-5">
          {[["czasowniki", "Czasowniki"], ["przymiotniki", "Przymiotniki"]].map(([id, label]) => <a key={id} href={`#${id}`} aria-current={view === id ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-lg border px-4 font-semibold ${view === id ? "border-slate-900 bg-slate-900 text-white" : "border-slate-400 bg-white text-slate-900 hover:border-slate-900"}`}>{label}</a>)}
        </nav>
      )}
      {view === "czasowniki" && <Verbs stats={stats} updateStats={updateStats} />}
      {view === "przymiotniki" && <Adjectives adjectives={ADJECTIVES} stats={stats} updateStats={updateStats} />}
    </div>
  );
}
