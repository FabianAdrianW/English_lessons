import React, { useMemo, useRef, useState } from "react";
import { BookOpen, Check, CheckCircle2, ClipboardCheck, Eye, EyeOff, RefreshCw, Search, Shuffle, Volume2 } from "lucide-react";
import { IRREGULAR_VERBS, VERBS_DATA } from "../data/verbs.js";
import { isAnswerCorrect } from "../lib/answers.js";
import { shuffleArray } from "../lib/generator.js";
import { speak } from "../lib/speech.js";

const FIELDS = { pl_to_all: ["v1", "v2", "v3"], pl_to_v1: ["v1"], v1_to_v2v3: ["v2", "v3"] };
const EMPTY = { v1: "", v2: "", v3: "" };
const isVerbFieldOk = (verb, field, val) => isAnswerCorrect(val, [verb[field], ...(verb.alt?.[field] ?? [])]);

export default function Verbs({ stats, updateStats }) {
  const [verbSubTab, setVerbSubTab] = useState("test"); // 'test' | 'list'
  const [verbSearch, setVerbSearch] = useState("");
  const [verbFilter, setVerbFilter] = useState("all"); // 'all' | 'irregular' | 'regular' | 'stative'
  const [hideEnglishInList, setHideEnglishInList] = useState(false);
  const [revealedListIds, setRevealedListIds] = useState({});

  const [vTestMode, setVTestMode] = useState("pl_to_all"); // klucze FIELDS
  const [vTestScope, setVTestScope] = useState("all"); // 'all' | 'irregular'
  const [vTestCount, setVTestCount] = useState(15);
  const [vTestVerbs, setVTestVerbs] = useState(() => shuffleArray(VERBS_DATA).slice(0, 15));
  const [vTestAnswers, setVTestAnswers] = useState({});
  const [vTestChecked, setVTestChecked] = useState(false);
  const [vTestRevealed, setVTestRevealed] = useState(false);
  const vTestInputRefs = useRef({});

  const resetTest = () => {
    setVTestAnswers({});
    setVTestChecked(false);
    setVTestRevealed(false);
  };

  const generateVerbTest = (scope = vTestScope, count = vTestCount) => {
    setVTestVerbs(shuffleArray(scope === "irregular" ? IRREGULAR_VERBS : VERBS_DATA).slice(0, count));
    resetTest();
  };

  const handleVTestModeChange = mode => {
    setVTestMode(mode);
    resetTest();
  };

  const handleVTestScopeChange = scope => {
    setVTestScope(scope);
    generateVerbTest(scope, vTestCount);
  };

  const handleVTestCountChange = count => {
    setVTestCount(count);
    generateVerbTest(vTestScope, count);
  };

  const handleVTestChange = (id, field, val) => {
    setVTestAnswers(prev => ({ ...prev, [id]: { ...(prev[id] || EMPTY), [field]: val } }));
    if (vTestChecked) setVTestChecked(false);
  };

  const activeFields = FIELDS[vTestMode];

  const handleVTestKeyDown = (e, rowIdx, field) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const nextField = activeFields[activeFields.indexOf(field) + 1];
    const target = nextField ? `${vTestVerbs[rowIdx].id}-${nextField}` : vTestVerbs[rowIdx + 1] && `${vTestVerbs[rowIdx + 1].id}-${activeFields[0]}`;
    if (target) vTestInputRefs.current[target]?.focus();
    else handleCheckVTest();
  };

  const vTestResults = useMemo(() => {
    const max = vTestVerbs.length * activeFields.length;
    const earned = vTestVerbs.reduce((sum, v) => sum + activeFields.filter(f => isVerbFieldOk(v, f, vTestAnswers[v.id]?.[f])).length, 0);
    return { earned, max, pct: max ? Math.round((earned / max) * 100) : 0 };
  }, [vTestVerbs, vTestAnswers, activeFields]);

  const handleCheckVTest = () => {
    setVTestChecked(true);
    if (vTestRevealed) return; // po podejrzeniu odpowiedzi nic nie zaliczamy
    const known = vTestVerbs.filter(v => activeFields.every(f => isVerbFieldOk(v, f, vTestAnswers[v.id]?.[f]))).map(v => v.id);
    updateStats(prev => ({ ...prev, masteredVerbIds: [...new Set([...prev.masteredVerbIds, ...known])] }));
  };

  const handleRetryWrongVTest = () => {
    const kept = {};
    let firstWrongKey = null;
    vTestVerbs.forEach(v => {
      kept[v.id] = { ...EMPTY };
      activeFields.forEach(f => {
        if (isVerbFieldOk(v, f, vTestAnswers[v.id]?.[f])) kept[v.id][f] = vTestAnswers[v.id][f];
        else firstWrongKey ??= `${v.id}-${f}`;
      });
    });
    setVTestAnswers(kept);
    setVTestChecked(false);
    setVTestRevealed(false);
    if (firstWrongKey) setTimeout(() => vTestInputRefs.current[firstWrongKey]?.focus(), 30);
  };

  const toggleMasteredVerb = id =>
    updateStats(prev => ({
      ...prev,
      masteredVerbIds: prev.masteredVerbIds.includes(id) ? prev.masteredVerbIds.filter(x => x !== id) : [...prev.masteredVerbIds, id]
    }));

  const toggleRevealListRow = id => setRevealedListIds(prev => ({ ...prev, [id]: !prev[id] }));

  const filteredVerbs = useMemo(() => {
    const q = verbSearch.toLowerCase().trim();
    return VERBS_DATA.filter(v => {
      if (q && ![v.v1, v.v2, v.v3, v.pl].some(x => x.toLowerCase().includes(q))) return false;
      if (verbFilter === "irregular") return v.irregular;
      if (verbFilter === "regular") return !v.irregular;
      if (verbFilter === "stative") return v.stative || v.mixed;
      return true;
    });
  }, [verbSearch, verbFilter]);

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto p-3 sm:p-5">
      {/* GÓRNE PODZAKŁADKI WIDOKU CZASOWNIKÓW */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center bg-white p-1 rounded-xl border border-slate-200 shadow-2xs">
          <button
            onClick={() => setVerbSubTab("test")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              verbSubTab === "test" ? "bg-indigo-600 text-white shadow-2xs" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            <span>Test (angielski zakryty)</span>
          </button>
          <button
            onClick={() => setVerbSubTab("list")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              verbSubTab === "list" ? "bg-indigo-600 text-white shadow-2xs" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Tabela 100 czasowników</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-600 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-2xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>
            Opanowane czasowniki: <strong className="text-slate-900">{stats.masteredVerbIds.length} / 100</strong>
          </span>
        </div>
      </div>

      {verbSubTab === "test" ? (
        /* ------------------------------------------------------------- */
        /* PODZAKŁADKA A: TEST CZASOWNIKÓW (ENGLISH HIDDEN) */
        /* ------------------------------------------------------------- */
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          {/* PASEK KONFIGURACJI I AKCJI TESTU */}
          <div className="p-3.5 bg-slate-50 border-b border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {/* Wybór trybu zakrywania */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-bold text-slate-500 mr-1">Tryb:</span>
                {[
                  { id: "pl_to_all", label: "PL → V1 + V2 + V3 (Cały EN zakryty)" },
                  { id: "pl_to_v1", label: "PL → V1 (Szybkie słówka)" },
                  { id: "v1_to_v2v3", label: "V1 + PL → V2 + V3 (Formy przeszłe)" }
                ].map(m => (
                  <button
                    key={m.id}
                    onClick={() => handleVTestModeChange(m.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                      vTestMode === m.id
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-indigo-50"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {/* Zakres i liczba słów */}
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center bg-white p-0.5 rounded-lg border border-slate-200">
                  {[
                    { id: "all", label: "Wszystkie 100" },
                    { id: "irregular", label: "Nieregularne" }
                  ].map(sc => (
                    <button
                      key={sc.id}
                      onClick={() => handleVTestScopeChange(sc.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all ${
                        vTestScope === sc.id ? "bg-slate-800 text-white" : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {sc.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center bg-white p-0.5 rounded-lg border border-slate-200">
                  {[15, 25].map(cnt => (
                    <button
                      key={cnt}
                      onClick={() => handleVTestCountChange(cnt)}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all ${
                        vTestCount === cnt ? "bg-indigo-100 text-indigo-800" : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {cnt} słów
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Drugi wiersz paska: wynik i przyciski sterowania */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">
                  Wpisz zakryte formy angielskie z pamięci (<kbd className="px-1 py-0.5 bg-white border border-slate-300 rounded text-xs font-bold">Enter</kbd> przechodzi dalej).
                </span>
                {vTestChecked && (
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-md border ${
                      vTestResults.pct >= 80
                        ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                        : vTestResults.pct >= 50
                        ? "bg-amber-100 text-amber-800 border-amber-200"
                        : "bg-rose-100 text-rose-800 border-rose-200"
                    }`}
                  >
                    Wynik: {vTestResults.earned}/{vTestResults.max} pkt ({vTestResults.pct}%)
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  onClick={handleCheckVTest}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Sprawdź test</span>
                </button>

                {vTestChecked && vTestResults.earned < vTestResults.max && (
                  <button
                    onClick={handleRetryWrongVTest}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-xs flex items-center gap-1"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Powtórz błędne</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    setVTestRevealed(true);
                    setVTestChecked(true);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold flex items-center gap-1"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Pokaż rozwiązania</span>
                </button>

                <button
                  onClick={() => generateVerbTest()}
                  className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs flex items-center gap-1"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Losuj nowy zestaw</span>
                </button>
              </div>
            </div>
          </div>

          {/* TABELA TESTU CZASOWNIKÓW */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200 text-xs font-bold  text-slate-500">
                  <th className="py-2 px-3 w-10 text-center">#</th>
                  <th className="py-2 px-3">Znaczenie (PL)</th>
                  <th className="py-2 px-3">V1 (Infinitive)</th>
                  {vTestMode !== "pl_to_v1" && (
                    <>
                      <th className="py-2 px-3">V2 (Past Simple)</th>
                      <th className="py-2 px-3">V3 (Past Participle)</th>
                    </>
                  )}
                  <th className="py-2 px-3 w-14 text-center">TTS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {vTestVerbs.map((v, i) => {
                  const ans = vTestAnswers[v.id] || { v1: "", v2: "", v3: "" };
                  const showV1Input = vTestMode === "pl_to_all" || vTestMode === "pl_to_v1";
                  const showV2V3Inputs = vTestMode === "pl_to_all" || vTestMode === "v1_to_v2v3";

                  const v1Ok = vTestChecked && isVerbFieldOk(v, "v1", ans.v1);
                  const v1Bad = vTestChecked && !v1Ok;
                  const v2Ok = vTestChecked && isVerbFieldOk(v, "v2", ans.v2);
                  const v2Bad = vTestChecked && !v2Ok;
                  const v3Ok = vTestChecked && isVerbFieldOk(v, "v3", ans.v3);
                  const v3Bad = vTestChecked && !v3Ok;

                  const canSpeak = vTestChecked || vTestRevealed;

                  return (
                    <tr key={v.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-1.5 px-3 text-center text-xs text-slate-500 font-bold">{i + 1}.</td>
                      <td className="py-1.5 px-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-slate-900 text-xs sm:text-sm">{v.pl}</span>
                          <span
                            className={`text-xs font-semibold px-1.5 py-0.5 rounded ${
                              v.irregular
                                ? "bg-amber-100 text-amber-800"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {v.irregular ? "nieregularny" : "regularny"}
                          </span>
                        </div>
                      </td>

                      {/* KOLUMNA V1 */}
                      <td className="py-1.5 px-3">
                        {showV1Input ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              ref={el => (vTestInputRefs.current[`${v.id}-v1`] = el)}
                              type="text"
                              value={ans.v1}
                              aria-label={`V1: ${v.pl}`}
                                autoCapitalize="off" autoComplete="off" autoCorrect="off" spellCheck={false}
                                onChange={(e) => handleVTestChange(v.id, "v1", e.target.value)}
                              onKeyDown={(e) => handleVTestKeyDown(e, i, "v1")}
                              placeholder="V1 (EN)..."
                              className={`w-32 sm:w-36 px-2.5 py-1 text-xs font-bold rounded-md border focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
                                v1Ok
                                  ? "border-emerald-400 bg-emerald-50/50 text-emerald-800"
                                  : v1Bad
                                  ? "border-rose-400 bg-rose-50/50 text-rose-800"
                                  : "border-slate-300 bg-white text-slate-900"
                              }`}
                            />
                            {(v1Bad || vTestRevealed) && (
                              <span className="text-xs font-bold text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded">
                                {v.v1}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="font-bold text-indigo-700 text-xs sm:text-sm">{v.v1}</span>
                        )}
                      </td>

                      {/* KOLUMNY V2 i V3 */}
                      {showV2V3Inputs && (
                        <>
                          <td className="py-1.5 px-3">
                            <div className="flex items-center gap-1.5">
                              <input
                                ref={el => (vTestInputRefs.current[`${v.id}-v2`] = el)}
                                type="text"
                                value={ans.v2}
                                aria-label={`V2: ${v.pl}`}
                                autoCapitalize="off" autoComplete="off" autoCorrect="off" spellCheck={false}
                                onChange={(e) => handleVTestChange(v.id, "v2", e.target.value)}
                                onKeyDown={(e) => handleVTestKeyDown(e, i, "v2")}
                                placeholder="V2..."
                                className={`w-28 sm:w-32 px-2.5 py-1 text-xs font-bold rounded-md border focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
                                  v2Ok
                                    ? "border-emerald-400 bg-emerald-50/50 text-emerald-800"
                                    : v2Bad
                                    ? "border-rose-400 bg-rose-50/50 text-rose-800"
                                    : "border-slate-300 bg-white text-slate-900"
                                }`}
                              />
                              {(v2Bad || vTestRevealed) && (
                                <span className="text-xs font-bold text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded">
                                  {v.v2}
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-1.5 px-3">
                            <div className="flex items-center gap-1.5">
                              <input
                                ref={el => (vTestInputRefs.current[`${v.id}-v3`] = el)}
                                type="text"
                                value={ans.v3}
                                aria-label={`V3: ${v.pl}`}
                                autoCapitalize="off" autoComplete="off" autoCorrect="off" spellCheck={false}
                                onChange={(e) => handleVTestChange(v.id, "v3", e.target.value)}
                                onKeyDown={(e) => handleVTestKeyDown(e, i, "v3")}
                                placeholder="V3..."
                                className={`w-28 sm:w-32 px-2.5 py-1 text-xs font-bold rounded-md border focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
                                  v3Ok
                                    ? "border-emerald-400 bg-emerald-50/50 text-emerald-800"
                                    : v3Bad
                                    ? "border-rose-400 bg-rose-50/50 text-rose-800"
                                    : "border-slate-300 bg-white text-slate-900"
                                }`}
                              />
                              {(v3Bad || vTestRevealed) && (
                                <span className="text-xs font-bold text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded">
                                  {v.v3}
                                </span>
                              )}
                            </div>
                          </td>
                        </>
                      )}

                      {/* PRZYCISK TTS (AKTYWNY PO SPRAWDZENIU LUB ODKRYCIU) */}
                      <td className="py-1.5 px-3 text-center">
                        <button
                          type="button"
                          disabled={!canSpeak}
                          onClick={() => speak(`${v.v1}, ${v.v2}, ${v.v3}`)}
                          className={`p-1 rounded transition-colors ${
                            canSpeak
                              ? "text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                              : "text-slate-300 cursor-not-allowed"
                          }`}
                          aria-label={`Odsłuchaj formy: ${v.pl}`}
                          title={
                            canSpeak
                              ? "Odsłuchaj V1, V2, V3"
                              : "Odsłuch dostępny po sprawdzeniu testu (aby nie zdradzać odpowiedzi)"
                          }
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* ------------------------------------------------------------- */
        /* PODZAKŁADKA B: TABELA 100 CZASOWNIKÓW Z TRYBEM ZAKRYWANIA EN */
        /* ------------------------------------------------------------- */
        <>
          <div className="bg-white rounded-xl border border-slate-200 p-3.5 mb-4 shadow-2xs flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                aria-label="Szukaj czasownika"
                value={verbSearch}
                onChange={(e) => setVerbSearch(e.target.value)}
                placeholder="Szukaj czasownika (EN lub PL)..."
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: "all", label: "Wszystkie (100)" },
                { id: "irregular", label: "Nieregularne" },
                { id: "regular", label: "Regularne" },
                { id: "stative", label: "Statyczne (bez -ing)" }
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setVerbFilter(f.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    verbFilter === f.id
                      ? "bg-indigo-600 text-white shadow-2xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {f.label}
                </button>
              ))}

              <button
                onClick={() => {
                  setHideEnglishInList(!hideEnglishInList);
                  setRevealedListIds({});
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 border ${
                  hideEnglishInList
                    ? "bg-amber-500 text-white border-amber-500 shadow-xs"
                    : "bg-slate-900 text-white border-slate-900 hover:bg-slate-800"
                }`}
              >
                {hideEnglishInList ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>{hideEnglishInList ? "Odkryj cały angielski" : "Zakryj angielski (Powtórka)"}</span>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold  text-slate-500">
                    <th className="py-2.5 px-3 w-10 text-center">#</th>
                    <th className="py-2.5 px-3">Znaczenie (PL)</th>
                    <th className="py-2.5 px-3">V1 (Bezokolicznik)</th>
                    <th className="py-2.5 px-3">V2 (Past Simple)</th>
                    <th className="py-2.5 px-3">V3 (Past Participle)</th>
                    <th className="py-2.5 px-3">-ing</th>
                    <th className="py-2.5 px-3">Dopełnienie</th>
                    <th className="py-2.5 px-3 text-center">Znam</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredVerbs.map((v) => {
                    const isHidden = hideEnglishInList && !revealedListIds[v.id];
                    const isMastered = stats.masteredVerbIds.includes(v.id);

                    return (
                      <tr
                        key={v.id}
                        onClick={() => {
                          if (isHidden) toggleRevealListRow(v.id);
                        }}
                        className={`transition-colors ${
                          isHidden
                            ? "cursor-pointer hover:bg-amber-50/60"
                            : isMastered
                            ? "bg-emerald-50/30 hover:bg-emerald-50/60"
                            : "hover:bg-indigo-50/40"
                        }`}
                      >
                        <td className="py-2 px-3 text-center text-xs text-slate-500">{v.id}</td>
                        <td className="py-2 px-3 font-bold text-slate-800">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span>{v.pl}</span>
                            {v.irregular && (
                              <span className="text-xs font-semibold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                                niereg.
                              </span>
                            )}
                            {(v.stative || v.mixed) && (
                              <span className="text-xs font-semibold px-1.5 py-0.5 rounded bg-purple-100 text-purple-800">
                                {v.mixed ? "czasem statyczny" : "statyczny"}
                              </span>
                            )}
                          </div>
                        </td>

                        {isHidden ? (
                          <td colSpan={5} className="py-2 px-3">
                            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs font-semibold border border-slate-200">
                              <EyeOff className="w-3 h-3" />
                              <span>•••••  Kliknij wiersz, aby odkryć formy angielskie</span>
                            </span>
                          </td>
                        ) : (
                          <>
                            <td className="py-2 px-3 font-bold text-slate-900">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    speak(`${v.v1}, ${v.v2}, ${v.v3}`);
                                  }}
                                  className="text-slate-500 hover:text-indigo-600 transition-colors"
                                  title="Odsłuchaj wymowę (V1, V2, V3)"
                                  aria-label={`Odsłuchaj: ${v.v1}`}
                                >
                                  <Volume2 className="w-3.5 h-3.5" />
                                </button>
                                <span>{v.v1}</span>
                              </div>
                            </td>
                            <td className="py-2 px-3 font-medium text-slate-700">{v.v2}</td>
                            <td className="py-2 px-3 font-medium text-slate-700">{v.v3}</td>
                            <td className="py-2 px-3 text-slate-500">{v.ing}</td>
                            <td className="py-2 px-3 text-xs text-slate-500">
                              {v.v1} <strong className="text-slate-700">{v.objEn}</strong> ({v.objPl})
                            </td>
                          </>
                        )}

                        <td className="py-2 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => toggleMasteredVerb(v.id)}
                            className={`p-1 rounded-md transition-colors ${
                              isMastered
                                ? "text-emerald-600 bg-emerald-100/70"
                                : "text-slate-300 hover:text-slate-500"
                            }`}
                            title={isMastered ? "Oznaczono jako opanowany" : "Oznacz jako opanowany"}
                            aria-label={`Znam: ${v.v1}`}
                            aria-pressed={isMastered}
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
