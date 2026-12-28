import React from "react";
import { parseSentence } from "../lib/lesson.js";

const TONE = { verb: "bg-tense", add: "bg-extra", both: "bg-both" };

// Zdanie z zaznaczonym czasem (żółty) i dodatkiem (różowy)
export function Marked({ parts, text }) {
  return (parts ?? parseSentence(text)).map((p, i) =>
    typeof p === "string" ? <React.Fragment key={i}>{p}</React.Fragment> : <mark key={i} className={`rounded px-1 text-inherit ${TONE[p.k]}`}>{p.form}</mark>);
}

export const Chip = ({ tone = "bg-extra", children, className = "" }) => <span className={`rounded-md px-2.5 ${tone} ${className}`}>{children}</span>;

const LINKERS = /(\bas soon as\b|\bbecause\b(?! of\b)|\balthough\b|\bhowever\b|\bunless\b|\bwhen\b|\band\b|\bbut\b|\bor\b|\bif\b|(?<!\ba )\bwhile\b|(?<=, )so\b(?! (?:much|many|far)\b)|\b(?:before|after|until)\b(?= (?:I|you|he|she|it|we|they)\b))/gi;
export const splitLinkers = text => text.split(LINKERS).map((t, i) => (i % 2 ? { linker: t } : t));
