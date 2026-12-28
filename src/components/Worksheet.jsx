import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle, ArrowLeftRight, Check, CheckCircle2, ChevronDown, ChevronUp, Clock, Compass, Eye, FileText, HelpCircle,
  Layers, Menu, RefreshCw, RotateCcw, ShieldCheck, Shuffle, Sparkles, Target, Volume2, X, XCircle, Zap, History
} from "lucide-react";
import { GRAMMAR_STRUCTURES, structById } from "../data/grammar.js";
import { generateWorksheet, getBlockMeta } from "../lib/generator.js";
import { isAnswerCorrect } from "../lib/answers.js";
import { askJson, explainPrompt, useClaude } from "../lib/claude.js";
import { readLocal, writeLocal } from "../lib/store.js";
import { speak } from "../lib/speech.js";
import { Notice } from "./ui.jsx";

const ICONS = { AlertTriangle, ArrowLeftRight, CheckCircle2, Clock, Compass, HelpCircle, History, Layers, ShieldCheck, Shuffle, Sparkles, Target, Zap };
const DRAFT = "engmaster_worksheet_v1";

export default function Worksheet({ stats, updateStats, openReadings }) {
  const ai = useClaude();
  const draft = useRef(readLocal(DRAFT)).current;
  const [selectedStructure, setSelectedStructure] = useState(draft?.structure ?? "present_simple");
  const [questionCount, setQuestionCount] = useState(draft?.exercises?.length === 30 ? 30 : 25);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showCheatsheet, setShowCheatsheet] = useState(false);
  const [exercises, setExercises] = useState(() => draft?.exercises ?? generateWorksheet("present_simple", 25));
  const [answers, setAnswers] = useState(draft?.answers ?? {});
  const [checked, setChecked] = useState(draft?.checked ?? false);
  const [revealed, setRevealed] = useState(draft?.revealed ?? false);
  const [counted, setCounted] = useState(draft?.counted ?? false);
  const [notes, setNotes] = useState(draft?.notes ?? {}); // uwagi Claude: { [id]: { answer, ok, why } }
  const [explaining, setExplaining] = useState(false);
  const [aiError, setAiError] = useState("");
  const inputRefs = useRef({});
  const sheetRef = useRef(0);

  // Rozpoczęty arkusz przetrwa odświeżenie strony
  useEffect(() => {
    writeLocal(DRAFT, { structure: selectedStructure, exercises, answers, checked, revealed, counted, notes });
  }, [selectedStructure, exercises, answers, checked, revealed, counted, notes]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const close = e => e.key === "Escape" && setMobileMenuOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [mobileMenuOpen]);

  const isRight = ex =>
    isAnswerCorrect(answers[ex.id], ex.accepted) || (notes[ex.id]?.ok === true && notes[ex.id].answer === answers[ex.id]);

  const loadNewWorksheet = (structId = selectedStructure, count = questionCount) => {
    sheetRef.current++;
    setExercises(generateWorksheet(structId, count));
    setAnswers({});
    setChecked(false);
    setRevealed(false);
    setCounted(false);
    setNotes({});
    setExplaining(false);
    setAiError("");
  };

  const handleStructureChange = id => {
    setSelectedStructure(id);
    setMobileMenuOpen(false);
    loadNewWorksheet(id, questionCount);
  };

  const handleCountChange = newCount => {
    setQuestionCount(newCount);
    loadNewWorksheet(selectedStructure, newCount);
  };

  const handleAnswerChange = (id, val) => {
    setAnswers(prev => ({ ...prev, [id]: val }));
    if (checked) setChecked(false);
  };

  const handleKeyDown = (e, currentIdx) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    for (let i = currentIdx + 1; i < exercises.length; i++) {
      const next = exercises[i];
      if (next.inputType !== "choice" && inputRefs.current[next.id]) return inputRefs.current[next.id].focus();
    }
    handleCheckAll();
  };

  const filledCount = exercises.filter(ex => (answers[ex.id] || "").trim()).length;
  const correctCount = exercises.filter(isRight).length;

  const saveScore = right => {
    if (revealed) return; // po podejrzeniu odpowiedzi wynik się nie liczy
    const pct = Math.round((right / exercises.length) * 100);
    updateStats(prev => ({
      ...prev,
      completedSets: prev.completedSets + (counted ? 0 : 1),
      bestByStructure: { ...prev.bestByStructure, [selectedStructure]: Math.max(prev.bestByStructure[selectedStructure] ?? -1, pct) }
    }));
    setCounted(true);
  };

  const handleCheckAll = () => {
    setChecked(true);
    saveScore(correctCount);
  };

  const handleRetryWrong = () => {
    const kept = {};
    let firstWrongId = null;
    exercises.forEach(ex => {
      if (isRight(ex)) kept[ex.id] = answers[ex.id];
      else if (!firstWrongId && ex.inputType !== "choice") firstWrongId = ex.id;
    });
    setAnswers(kept);
    setChecked(false);
    setRevealed(false);
    if (firstWrongId) setTimeout(() => inputRefs.current[firstWrongId]?.focus(), 30);
  };

  const handleRevealAll = () => {
    setRevealed(true);
    setChecked(true);
  };

  const handleClear = () => {
    setAnswers({});
    setChecked(false);
    setRevealed(false);
  };

  // Claude ocenia tylko błędne, wypełnione odpowiedzi. Poprawny wariant spoza klucza zostaje zaliczony.
  const explainMistakes = async () => {
    const wrong = exercises.filter(ex => !isRight(ex) && (answers[ex.id] || "").trim());
    if (!wrong.length) return setAiError("Nie ma czego wyjaśniać: puste pola uzupełnij najpierw samodzielnie.");
    const sheet = sheetRef.current;
    setExplaining(true);
    setAiError("");
    try {
      const list = await askJson(explainPrompt(wrong, answers));
      if (sheet !== sheetRef.current) return;
      const next = { ...notes };
      for (const item of Array.isArray(list) ? list : []) {
        const ex = wrong.find(x => x.num === Number(item?.num));
        if (!ex) continue;
        // w zadaniach z gotowymi opcjami klucz jest ostateczny
        next[ex.id] = { answer: answers[ex.id], ok: item.ok === true && ex.inputType !== "choice", why: String(item.why ?? "") };
      }
      setNotes(next);
      const extra = wrong.filter(ex => next[ex.id]?.ok).length;
      if (extra) saveScore(correctCount + extra);
    } catch (e) {
      if (sheet === sheetRef.current) setAiError(e.message);
    } finally {
      if (sheet === sheetRef.current) setExplaining(false);
    }
  };

  const currentStructInfo = structById(selectedStructure);
  const structBest = stats.bestByStructure[selectedStructure] ?? null;
  const blockMeta = useMemo(() => getBlockMeta(selectedStructure), [selectedStructure]);
  const groupedExercises = useMemo(() => {
    const groups = { block1: [], block2: [], block3: [], block4: [], block5: [] };
    exercises.forEach((ex, idx) => groups[ex.block].push({ ...ex, globalIndex: idx }));
    return groups;
  }, [exercises]);

  return (
    <div className="flex-1 max-w-7xl w-full mx-auto flex relative">
      {/* PANEL BOCZNY ZE STRUKTURAMI GRAMATYCZNYMI */}
      <aside
        className={`${
          mobileMenuOpen ? "fixed inset-y-0 left-0 z-50 w-72 shadow-2xl" : "hidden"
        } lg:block lg:static lg:w-68 bg-white border-r border-slate-200 flex-shrink-0 overflow-y-auto`}
      >
        <div className="p-2.5">
          <div className="flex items-center justify-between lg:hidden mb-2 pb-2 border-b border-slate-100">
            <span className="font-bold text-sm text-slate-900">18 Struktur gramatycznych</span>
            <button onClick={() => setMobileMenuOpen(false)} aria-label="Zamknij listę struktur" className="p-1 rounded hover:bg-slate-100">
              <X className="w-4 h-4 text-slate-500" />
            </button>
          </div>

          <div className="space-y-1">
            {GRAMMAR_STRUCTURES.map((g) => {
              const isActive = selectedStructure === g.id;
              const best = stats.bestByStructure[g.id] ?? null;
              const IconComponent = ICONS[g.icon] || Clock;

              return (
                <button
                  key={g.id}
                  onClick={() => handleStructureChange(g.id)}
                  className={`w-full text-left px-2.5 py-2 rounded-lg transition-all flex items-center justify-between gap-2 ${
                    isActive
                      ? "bg-indigo-600 text-white shadow-xs"
                      : g.isVs
                      ? "bg-indigo-50/40 text-slate-700 hover:bg-indigo-50 border border-indigo-100"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <div className="flex items-start gap-2 min-w-0">
                    <IconComponent
                      className={`w-3.5 h-3.5 mt-0.5 flex-shrink-0 ${
                        isActive ? "text-indigo-200" : g.isVs ? "text-indigo-600" : "text-slate-500"
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold truncate">{g.name}</span>
                        {g.isVs && (
                          <span
                            className={`text-xs font-extrabold px-1 py-0.2 rounded  flex-shrink-0 ${
                              isActive
                                ? "bg-amber-400 text-slate-900"
                                : "bg-indigo-600 text-white"
                            }`}
                          >
                            VS
                          </span>
                        )}
                      </div>
                      <span
                        className={`block text-xs truncate ${
                          isActive ? "text-indigo-200" : "text-slate-500"
                        }`}
                      >
                        {g.subtitle}
                      </span>
                    </div>
                  </div>

                  {best !== null && (
                    <span
                      className={`text-xs px-1.5 py-0.5 rounded font-bold flex-shrink-0 ${
                        isActive
                          ? "bg-indigo-500 text-white"
                          : best >= 80
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {best}%
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-slate-900/40 z-40 lg:hidden"
        />
      )}

      {/* GŁÓWNA KOLUMNA ARKUSZA */}
      <main className="flex-1 min-w-0 flex flex-col">
        {/* PRZYKLEJONY (STICKY) PASEK NARZĘDZI ARKUSZA */}
        <div className="lg:sticky lg:top-14 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-3 sm:px-5 py-2.5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-bold text-sm sm:text-base text-slate-900 flex items-center gap-1.5">
                <button
                  onClick={() => setMobileMenuOpen(true)}
                  className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white"
                >
                  <Menu className="w-4 h-4" />
                  <span>{currentStructInfo.name}</span>
                </button>
                <span className="hidden lg:inline">{currentStructInfo.name}</span>
                {currentStructInfo.isVs && (
                  <span className="text-xs font-extrabold px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 border border-indigo-200">
                    VS
                  </span>
                )}
              </h2>

              <button
                onClick={() => setShowCheatsheet(!showCheatsheet)}
                className={`px-2 py-0.5 rounded-md text-xs font-semibold border transition-all flex items-center gap-1 ${
                  showCheatsheet
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100"
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Ściągawka</span>
                {showCheatsheet ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>

              <button
                onClick={() => openReadings(selectedStructure)}
                className="px-2 py-0.5 rounded-md text-xs font-semibold border bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50 transition-all flex items-center gap-1"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Czytanki do tej struktury</span>
              </button>

              <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                {filledCount}/{exercises.length}
              </span>

              {checked && (
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-md border ${
                    correctCount / exercises.length >= 0.8
                      ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                      : correctCount / exercises.length >= 0.5
                      ? "bg-amber-100 text-amber-800 border-amber-200"
                      : "bg-rose-100 text-rose-800 border-rose-200"
                  }`}
                >
                  Wynik: {correctCount}/{exercises.length} ({Math.round((correctCount / exercises.length) * 100)}%)
                </span>
              )}

              {structBest !== null && !checked && (
                <span className="hidden xl:inline text-xs text-slate-500">
                  Rekord: {structBest}%
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {/* Przełącznik 25 / 30 zadań */}
              <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 mr-1">
                {[25, 30].map(cnt => (
                  <button
                    key={cnt}
                    onClick={() => handleCountChange(cnt)}
                    className={`px-2 py-1 rounded-md text-xs font-bold transition-all ${
                      questionCount === cnt ? "bg-white text-indigo-700 shadow-xs" : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {cnt} zadań
                  </button>
                ))}
              </div>

              <button
                onClick={handleCheckAll}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-all flex items-center gap-1"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Sprawdź wszystko</span>
              </button>

              {checked && correctCount < exercises.length && (
                <button
                  onClick={handleRetryWrong}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold shadow-xs transition-all flex items-center gap-1"
                  title="Wyczyść tylko błędne odpowiedzi i popraw je od razu"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Powtórz błędne</span>
                </button>
              )}

              {checked && !revealed && correctCount < exercises.length && ai.sample && (
                <button
                  onClick={explainMistakes}
                  disabled={explaining}
                  className="px-2.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white text-xs font-semibold shadow-xs transition-all flex items-center gap-1"
                  title="Claude sprawdzi błędne odpowiedzi i wyjaśni, co poszło nie tak"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{explaining ? "Claude czyta…" : "Wyjaśnij błędy"}</span>
                </button>
              )}

              <button
                onClick={handleRevealAll}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-all flex items-center gap-1"
                title="Pokaż wszystkie poprawne odpowiedzi"
              >
                <Eye className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Pokaż odpowiedzi</span>
              </button>

              <button
                onClick={handleClear}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-all flex items-center gap-1"
                title="Wyczyść wpisane odpowiedzi"
                aria-label="Wyczyść wpisane odpowiedzi"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => loadNewWorksheet()}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-all flex items-center gap-1"
                title="Wylosuj nowy zestaw zadań z bazy 100 czasowników"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Nowy zestaw</span>
              </button>
            </div>
          </div>
        </div>

        {/* TREŚĆ ARKUSZA */}
        <div className="p-3 sm:p-5 space-y-4">
          {aiError && <Notice onClose={() => setAiError("")}>{aiError}</Notice>}
          {/* ROZWIJANA ŚCIĄGAWKA GRAMATYCZNA (Standardowa lub 2-kolumnowa dla VS) */}
          {showCheatsheet && (
            <div className="bg-white rounded-xl border border-indigo-200 overflow-hidden shadow-xs">
              <div className="px-4 py-2 bg-indigo-50 border-b border-indigo-100 flex items-center justify-between">
                <span className="text-xs font-bold text-indigo-950">
                  Ściągawka gramatyczna: {currentStructInfo.name}
                </span>
                <button
                  onClick={() => setShowCheatsheet(false)}
                  aria-label="Zamknij ściągawkę"
                  className="text-indigo-500 hover:text-indigo-800 p-0.5"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {currentStructInfo.isVs ? (
                <div className="p-3.5 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="bg-emerald-50/60 border border-emerald-200 rounded-lg p-3 space-y-1.5">
                    <span className="font-bold text-emerald-900 text-sm block">{currentStructInfo.vsLeft.title}</span>
                    <code className="block bg-white px-2 py-1 rounded border border-emerald-100 text-emerald-950 font-semibold">
                      {currentStructInfo.vsLeft.form}
                    </code>
                    <p className="text-slate-700 leading-relaxed">
                      <strong>Kiedy używamy:</strong> {currentStructInfo.vsLeft.when}
                    </p>
                    <div className="flex items-center gap-1 flex-wrap pt-0.5">
                      <span className="font-bold text-emerald-800">Słowa-klucze:</span>
                      {currentStructInfo.vsLeft.keywords.map((kw, i) => (
                        <span key={i} className="px-1.5 py-0.5 bg-white border border-emerald-200 rounded text-xs font-medium text-emerald-900">
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="bg-sky-50/60 border border-sky-200 rounded-lg p-3 space-y-1.5">
                    <span className="font-bold text-sky-900 text-sm block">{currentStructInfo.vsRight.title}</span>
                    <code className="block bg-white px-2 py-1 rounded border border-sky-100 text-sky-950 font-semibold">
                      {currentStructInfo.vsRight.form}
                    </code>
                    <p className="text-slate-700 leading-relaxed">
                      <strong>Kiedy używamy:</strong> {currentStructInfo.vsRight.when}
                    </p>
                    <div className="flex items-center gap-1 flex-wrap pt-0.5">
                      <span className="font-bold text-sky-800">Słowa-klucze:</span>
                      {currentStructInfo.vsRight.keywords.map((kw, i) => (
                        <span key={i} className="px-1.5 py-0.5 bg-white border border-sky-200 rounded text-xs font-medium text-sky-900">
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="md:col-span-2 flex items-center gap-2 text-amber-900 bg-amber-50 px-3 py-2 rounded-lg border border-amber-200">
                    <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                    <span><strong>Pułapki i wyjątki:</strong> {currentStructInfo.traps}</span>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                  <div className="bg-emerald-50/60 border border-emerald-100 rounded-lg p-2.5">
                    <span className="font-bold text-emerald-800 block mb-0.5">+ Twierdzenie</span>
                    <code className="text-emerald-950 font-semibold">{currentStructInfo.pos}</code>
                  </div>
                  <div className="bg-rose-50/60 border border-rose-100 rounded-lg p-2.5">
                    <span className="font-bold text-rose-800 block mb-0.5">- Przeczenie</span>
                    <code className="text-rose-950 font-semibold">{currentStructInfo.neg}</code>
                  </div>
                  <div className="bg-sky-50/60 border border-sky-100 rounded-lg p-2.5">
                    <span className="font-bold text-sky-800 block mb-0.5">? Pytanie</span>
                    <code className="text-sky-950 font-semibold">{currentStructInfo.ques}</code>
                  </div>
                  <div className="md:col-span-3 flex flex-wrap items-center justify-between gap-2 pt-1 text-slate-600">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-slate-500">Słowa-klucze:</span>
                      {currentStructInfo.keywords.map((kw, i) => (
                        <span key={i} className="px-2 py-0.5 bg-slate-100 rounded text-xs font-medium text-slate-700">
                          {kw}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5 text-amber-800 bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200/70">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                      <span><strong>Pułapka:</strong> {currentStructInfo.traps}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 5 KOMPAKTOWYCH BLOKÓW ZADAŃ */}
          {Object.entries(groupedExercises).map(([blockKey, items]) => {
            const meta = blockMeta[blockKey];
            return (
              <section key={blockKey} className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
                <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded border ${meta.color}`}>
                      {meta.title}
                    </span>
                    <span className="text-xs text-slate-500 hidden sm:inline">{meta.subtitle}</span>
                  </div>
                  <span className="text-xs font-semibold text-slate-500">
                    {items.length} zadań
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {items.map((ex) => {
                    const userVal = answers[ex.id] || "";
                    const note = notes[ex.id];
                    const isCorrect = checked && isRight(ex);
                    const isWrong = checked && !isCorrect;

                    return (
                      <div
                        key={ex.id}
                        className={`px-3 sm:px-4 py-2 flex flex-col lg:flex-row lg:flex-wrap lg:items-center justify-between gap-2 transition-colors ${
                          isCorrect
                            ? "bg-emerald-50/40"
                            : isWrong
                            ? "bg-rose-50/40"
                            : "hover:bg-slate-50/70"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 flex-wrap flex-1 min-w-0 text-sm">
                          <span className="w-6 text-right text-xs font-bold text-slate-500 flex-shrink-0">
                            {ex.num}.
                          </span>

                          {selectedStructure === "mix" && (
                            <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100 flex-shrink-0">
                              {ex.structureName}
                            </span>
                          )}

                          {ex.inputType === "gap" && (
                            <div className="flex items-center flex-wrap gap-1.5 flex-1">
                              {ex.prefix && <span className="font-semibold text-slate-800">{ex.prefix}</span>}
                              <input
                                ref={el => (inputRefs.current[ex.id] = el)}
                                type="text"
                                value={userVal}
                                onChange={(e) => handleAnswerChange(ex.id, e.target.value)}
                                onKeyDown={(e) => handleKeyDown(e, ex.globalIndex)}
                                aria-label={`Zadanie ${ex.num}`}
                                autoCapitalize="off" autoComplete="off" autoCorrect="off" spellCheck={false}
                                placeholder="…"
                                className={`w-40 sm:w-48 px-2.5 py-1 text-sm font-semibold rounded-md border transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
                                  isCorrect
                                    ? "border-emerald-400 bg-white text-emerald-800"
                                    : isWrong
                                    ? "border-rose-400 bg-white text-rose-800"
                                    : "border-slate-300 bg-white text-slate-900 focus:border-indigo-500"
                                }`}
                              />
                              <span className={`text-slate-700 ${/^[.,?]/.test(ex.suffix) ? "-ml-1.5" : ""}`}>{ex.suffix}</span>
                              <span className="text-xs text-slate-500 font-medium">{ex.hint}</span>
                            </div>
                          )}

                          {ex.inputType === "choice" && (
                            <div className="flex items-center flex-wrap gap-1.5 flex-1">
                              <span className="font-semibold text-slate-800">{ex.prefix}</span>
                              <div className="inline-flex items-center gap-1 flex-wrap">
                                {ex.options.map((opt, oIdx) => {
                                  const isSelected = userVal === opt;
                                  const isOptCorrect = opt === ex.displayAnswer;
                                  let btnClass = "bg-slate-100 text-slate-700 border-slate-200 hover:bg-indigo-50 hover:border-indigo-300";
                                  if (checked) {
                                    if (isOptCorrect) {
                                      btnClass = "bg-emerald-600 text-white border-emerald-600 font-bold";
                                    } else if (isSelected && !isOptCorrect) {
                                      btnClass = "bg-rose-500 text-white border-rose-500 line-through";
                                    } else {
                                      btnClass = "bg-slate-50 text-slate-500 border-slate-200";
                                    }
                                  } else if (isSelected) {
                                    btnClass = "bg-indigo-600 text-white border-indigo-600 font-bold shadow-2xs";
                                  }

                                  return (
                                    <button
                                      key={oIdx}
                                      type="button"
                                      onClick={() => handleAnswerChange(ex.id, opt)}
                                      className={`px-2.5 py-0.5 rounded-full text-xs font-medium border transition-all ${btnClass}`}
                                    >
                                      {opt}
                                    </button>
                                  );
                                })}
                              </div>
                              <span className={`text-slate-700 ${/^[.,?]/.test(ex.suffix) ? "-ml-1.5" : ""}`}>{ex.suffix}</span>
                            </div>
                          )}

                          {ex.inputType === "translate" && (
                            <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 flex-1">
                              <span className="text-slate-700 font-medium min-w-[230px]">
                                {ex.promptPl} <span className="text-xs text-slate-500">{ex.hint}</span>
                              </span>
                              <input
                                ref={el => (inputRefs.current[ex.id] = el)}
                                type="text"
                                value={userVal}
                                onChange={(e) => handleAnswerChange(ex.id, e.target.value)}
                                onKeyDown={(e) => handleKeyDown(e, ex.globalIndex)}
                                aria-label={`Zadanie ${ex.num}: zdanie po angielsku`}
                                autoCapitalize="off" autoComplete="off" autoCorrect="off" spellCheck={false}
                                placeholder="Wpisz zdanie po angielsku..."
                                className={`flex-1 max-w-md px-2.5 py-1 text-sm font-semibold rounded-md border transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
                                  isCorrect
                                    ? "border-emerald-400 bg-white text-emerald-800"
                                    : isWrong
                                    ? "border-rose-400 bg-white text-rose-800"
                                    : "border-slate-300 bg-white text-slate-900 focus:border-indigo-500"
                                }`}
                              />
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 pl-8 lg:pl-0 flex-shrink-0">
                          {checked && isCorrect && (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                              <span className="hidden xl:inline">OK</span>
                            </span>
                          )}

                          {(isWrong || revealed) && (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 bg-rose-100/80 px-2 py-0.5 rounded border border-rose-200">
                              {!revealed && <XCircle className="w-3.5 h-3.5 text-rose-600 flex-shrink-0" />}
                              <span>{ex.displayAnswer}</span>
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => speak(ex.fullSentence)}
                            className="p-1 rounded-md text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                            title="Odsłuchaj poprawne zdanie po angielsku"
                            aria-label="Odsłuchaj poprawne zdanie"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                        </div>
                        {checked && note && (
                          <p className={`lg:basis-full pl-8 text-sm ${note.ok ? "text-emerald-800" : "text-slate-700"}`}>
                            <Sparkles className="inline w-3.5 h-3.5 mr-1 text-violet-600" />
                            {note.ok ? "Zaliczone: " : ""}{note.why}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}

          {/* Dolny pasek akcji */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
            <span className="text-xs text-slate-500">
              Wskazówka: naciśnij <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-300 rounded text-xs font-bold">Enter</kbd> w polu tekstowym, aby od razu przejść do kolejnego zadania.
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCheckAll}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Sprawdź wszystko</span>
              </button>
              <button
                onClick={() => {
                  loadNewWorksheet();
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1.5"
              >
                <Shuffle className="w-4 h-4" />
                <span>Nowy zestaw</span>
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
