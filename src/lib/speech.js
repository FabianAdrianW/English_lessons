// Lektor: głos Claude w artefakcie, a gdy go nie ma, głos przeglądarki.
import { getClaude, hideTts } from "./claude.js";

let run = 0;
let release = null;

export function stopSpeech() {
  run++;
  release?.();
  release = null;
  getClaude().tts?.stop?.();
  window.speechSynthesis?.cancel();
}

function browserVoice(lines, rate, id, onLine) {
  return new Promise(resolve => {
    const synth = window.speechSynthesis;
    if (!synth) return resolve();
    const voice = synth.getVoices().find(v => v.lang === "en-GB") ?? synth.getVoices().find(v => v.lang.startsWith("en"));
    release = resolve;
    lines.forEach((text, i) => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = voice?.lang ?? "en-GB";
      if (voice) u.voice = voice;
      u.rate = rate;
      u.onstart = () => id === run && onLine?.(i);
      if (i === lines.length - 1) u.onend = u.onerror = () => resolve();
      synth.speak(u);
    });
  });
}

// Czyta tekst albo listę akapitów. Obietnica kończy się po ostatnim słowie lub po przerwaniu.
export async function speak(text, { rate = 0.95, onLine } = {}) {
  stopSpeech();
  const id = run;
  const lines = Array.isArray(text) ? text : [text];
  const { tts } = getClaude();
  if (tts) {
    try {
      for (let i = 0; i < lines.length; i++) {
        if (id !== run) return;
        onLine?.(i);
        await tts.speak(lines[i], { language: "en", rate });
      }
      return;
    } catch (e) {
      if (id !== run || e?.code === "viewer_stopped" || e?.code === "cancelled") return;
      if (e?.code === "not_granted") hideTts();
    }
  }
  if (id === run) await browserVoice(lines, rate, id, onLine);
}
