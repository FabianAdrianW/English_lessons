import React from "react";
import { X } from "lucide-react";

export function Notice({ children, onClose }) {
  return (
    <div role="alert" className="flex items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <span>{children}</span>
      {onClose && (
        <button onClick={onClose} aria-label="Zamknij komunikat" className="p-1 -m-1 rounded hover:bg-amber-100">
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

const TONES = {
  main: "bg-indigo-600 hover:bg-indigo-700 text-white",
  go: "bg-emerald-700 hover:bg-emerald-800 text-white",
  ai: "bg-violet-600 hover:bg-violet-700 text-white",
  retry: "bg-amber-500 hover:bg-amber-400 text-slate-900",
  soft: "bg-slate-100 hover:bg-slate-200 text-slate-700"
};
export function Btn({ tone = "soft", icon: Icon, children, className = "", ...rest }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors disabled:opacity-60 ${TONES[tone]} ${className}`}
      {...rest}
    >
      {Icon && <Icon className="w-4 h-4 shrink-0" />}
      {children}
    </button>
  );
}

export function Segmented({ options, value, onChange, label }) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5">
      {options.map(([id, text]) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={`rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ${value === id ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600 hover:text-slate-900"}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

const LEVEL_TONE = {
  A1: "bg-emerald-100 text-emerald-800 border-emerald-200",
  A2: "bg-sky-100 text-sky-800 border-sky-200",
  B1: "bg-amber-100 text-amber-900 border-amber-200",
  B2: "bg-rose-100 text-rose-800 border-rose-200"
};
export const LevelTag = ({ level }) => (
  <span className={`inline-block rounded border px-1.5 text-xs font-bold ${LEVEL_TONE[level]}`}>{level}</span>
);

export const Score = ({ got, max }) => {
  const pct = max ? got / max : 0;
  const tone = pct >= 0.8 ? "bg-emerald-100 text-emerald-800 border-emerald-200" : pct >= 0.5 ? "bg-amber-100 text-amber-900 border-amber-200" : "bg-rose-100 text-rose-800 border-rose-200";
  return <span role="status" className={`rounded-md border px-2.5 py-1 text-sm font-bold ${tone}`}>Wynik: {got}/{max}</span>;
};

export const fieldClass = state =>
  `rounded-md border px-2.5 py-1 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
    state === "ok" ? "border-emerald-500 bg-emerald-50 text-emerald-800" : state === "bad" ? "border-rose-400 bg-rose-50 text-rose-800" : "border-slate-300 bg-white text-slate-900 focus:border-indigo-500"
  }`;

export const plainInput = { type: "text", autoCapitalize: "off", autoComplete: "off", autoCorrect: "off", spellCheck: false };
