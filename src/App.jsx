import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowLeftRight, BookOpen, FileText, ListChecks, Zap } from "lucide-react";
import readingsRaw from "./data/readings.txt?raw";
import adjectivesRaw from "./data/adjectives.txt?raw";
import { parseAdjectives, parseReadings } from "./lib/content.js";
import { readLocal, useCustomReadings, useStats, writeLocal } from "./lib/store.js";
import { stopSpeech } from "./lib/speech.js";
import Worksheet from "./components/Worksheet.jsx";
import Verbs from "./components/Verbs.jsx";
import Adjectives from "./components/Adjectives.jsx";
import { ReadingList, ReadingView } from "./components/Readings.jsx";

const READINGS = parseReadings(readingsRaw);
const ADJECTIVES = parseAdjectives(adjectivesRaw);

const FILTER_KEY = "engmaster_reading_filter_v1";

const TABS = [
  ["zestawy", "Zestawy", ListChecks],
  ["czytanki", "Czytanki", FileText],
  ["czasowniki", "Czasowniki", BookOpen],
  ["przymiotniki", "Przymiotniki", ArrowLeftRight]
];

function useHash() {
  const read = () => decodeURIComponent(window.location.hash.slice(1)) || "zestawy";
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
  const [filter, setFilter] = useState(() => ({ level: readLocal(FILTER_KEY)?.level ?? "all", structure: "all" }));
  useEffect(() => writeLocal(FILTER_KEY, { level: filter.level }), [filter.level]); // wybrany poziom zostaje na następny raz
  const readings = useMemo(() => [...custom, ...READINGS], [custom]);
  const reading = hash.startsWith("r-") ? readings.find(r => r.id === hash.slice(2)) : null;
  const view = hash.startsWith("r-") ? "czytanki" : TABS.some(([id]) => id === hash) ? hash : "zestawy";

  useEffect(() => stopSpeech, [hash]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 font-sans text-slate-800">
      <header className="z-40 border-b border-slate-800 bg-slate-900 text-white lg:sticky lg:top-0">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-2 sm:px-5 lg:h-14 lg:flex-nowrap lg:py-0">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500"><Zap className="h-4 w-4" /></span>
            <h1 className="font-bold leading-tight">EngMaster 100</h1>
          </div>
          <nav aria-label="Główne" className="order-last grid w-full grid-cols-4 rounded-lg border border-slate-700 bg-slate-800 p-0.5 lg:order-none lg:w-auto lg:grid-cols-none lg:grid-flow-col">
            {TABS.map(([id, label, Icon]) => (
              <a
                key={id}
                href={`#${id}`}
                aria-current={view === id ? "page" : undefined}
                className={`flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-md px-1 text-xs font-semibold transition-colors sm:flex-row sm:gap-1.5 sm:px-3 sm:text-sm lg:min-h-9 ${view === id ? "bg-indigo-600 text-white" : "text-slate-300 hover:text-white"}`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {label}
              </a>
            ))}
          </nav>
          <p className="text-right text-xs text-slate-300">
            Zestawy: <strong className="text-white">{stats.completedSets}</strong> · Czytanki: <strong className="text-white">{Object.keys(stats.readings).length}</strong>
            <span className="block text-slate-400">{cloud ? "postęp zapisany na koncie" : "postęp w tej przeglądarce"}</span>
          </p>
        </div>
      </header>

      {view === "zestawy" && (
        <Worksheet stats={stats} updateStats={updateStats} openReadings={structure => { setFilter({ level: "all", structure }); window.location.hash = "czytanki"; }} />
      )}
      {view === "czytanki" && (reading
        ? <ReadingView key={reading.id} reading={reading} readings={readings} stats={stats} updateStats={updateStats} onRemove={id => { window.location.hash = "czytanki"; removeReading(id); }} />
        : <ReadingList readings={readings} stats={stats} filter={filter} setFilter={setFilter} onGenerated={r => { addReading(r); window.location.hash = `r-${r.id}`; }} />)}
      {view === "czasowniki" && <Verbs stats={stats} updateStats={updateStats} />}
      {view === "przymiotniki" && <Adjectives adjectives={ADJECTIVES} stats={stats} updateStats={updateStats} />}
    </div>
  );
}
