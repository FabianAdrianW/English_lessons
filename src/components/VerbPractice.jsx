import React, { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { verbsLesson } from "../lib/lesson.js";
import { Block } from "./Lesson.jsx";

// Ta sama lista co w lekcji, otwierana prosto z czytanki
export function VerbsPage({ reading, verbs, banks }) {
  const [lesson, setLesson] = useState(() => verbsLesson(reading, verbs, banks));
  const step = lesson.steps[0];
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 space-y-3 p-4 sm:p-6">
      <a href={`#r-${reading.id}`} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-indigo-700 hover:underline"><ArrowLeft className="h-4 w-4" />Wróć do czytanki</a>
      <Block lesson={lesson} update={setLesson} step={step} block={step.blocks[0]} next={() => { window.location.hash = `r-${reading.id}`; }} nextName="czytanka" verbs={verbs} />
    </main>
  );
}
