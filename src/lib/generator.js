import {
  SUBJECTS, HAVE_GOT_OBJECTS, PASSIVE_TEMPLATES, CONDITIONAL_CLAUSES, PS_PC_CONTRAST_PAIRS, PAST_VS_INTERRUPTIONS,
  ACTION_VERBS, HABIT_VERBS, NOW_VERBS, MODAL_VERBS, EVENT_VERBS, STATIVE_VERBS
} from "../data/verbs.js";
import { GRAMMAR_STRUCTURES, CONCRETE_IDS } from "../data/grammar.js";

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function cap(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function subLower(s) {
  return s.en === "I" ? "I" : s.en.toLowerCase();
}

// Opcje do wyboru: poprawna + dwie różne od niej (dla czasowników typu put/put/put część "błędnych" form jest poprawna)
function makeOptions(correct, wrongs, fallbacks = []) {
  const wrong = [...new Set([...wrongs, ...fallbacks])].filter(o => o !== correct).slice(0, 2);
  return shuffleArray([correct, ...wrong]);
}

// Typowy błąd ucznia: końcówka -ed przy czasowniku nieregularnym
function falseEd(v) {
  return v.v1.endsWith("e") ? `${v.v1}d` : `${v.v1}ed`;
}

const POOLS = {
  present_simple: HABIT_VERBS,
  present_continuous: NOW_VERBS,
  past_continuous: NOW_VERBS,
  future_simple: MODAL_VERBS,
  going_to: MODAL_VERBS,
  can_could: MODAL_VERBS,
  must_have_to: MODAL_VERBS,
  should: MODAL_VERBS,
  would_like_to: MODAL_VERBS,
  conditionals: MODAL_VERBS
};

// Dedykowany generator dla zakładki: Present Simple vs Present Continuous
function buildPsVsPcExercise(index, blockType, dynVerb, statVerb, subject) {
  const structName = "Present Simple vs Continuous";
  const v = dynVerb;
  const sv = statVerb;
  const s = subject;
  const pair = PS_PC_CONTRAST_PAIRS[index % PS_PC_CONTRAST_PAIRS.length];
  const isNow = index % 2 === 0;

  // BLOK 1: Określniki czasu (Usually / Every day vs Now / At the moment)
  if (blockType === "block1") {
    if (isNow) {
      const timeMarker = index % 4 === 0 ? "right now" : "at the moment";
      const ans = `${s.bePres} ${v.ing}`;
      return {
        id: `q-${index}`, num: index + 1, block: blockType, inputType: "gap",
        structureId: "ps_vs_pc", structureName: structName,
        prefix: `Look! ${s.en}`,
        suffix: `${v.objEn} ${timeMarker}.`,
        hint: `(${v.v1} — teraz)`,
        accepted: [ans], displayAnswer: ans,
        fullSentence: `Look! ${s.en} ${ans} ${v.objEn} ${timeMarker}.`
      };
    } else {
      const timeMarker = index % 4 === 1 ? "usually" : "always";
      const ans = s.isThird ? v.sForm : v.v1;
      return {
        id: `q-${index}`, num: index + 1, block: blockType, inputType: "gap",
        structureId: "ps_vs_pc", structureName: structName,
        prefix: `${s.en} ${timeMarker}`,
        suffix: `${v.objEn} before noon.`,
        hint: `(${v.v1} — nawyk)`,
        accepted: [ans], displayAnswer: ans,
        fullSentence: `${s.en} ${timeMarker} ${ans} ${v.objEn} before noon.`
      };
    }
  }

  // BLOK 2: Czasowniki statyczne vs dynamiczne (State vs Action verbs)
  if (blockType === "block2") {
    const useStative = index % 3 !== 0; // 2/3 to czasowniki statyczne (pułapka z "now"), 1/3 to dynamiczne
    if (useStative) {
      const ans = s.isThird ? sv.sForm : sv.v1;
      return {
        id: `q-${index}`, num: index + 1, block: blockType, inputType: "gap",
        structureId: "ps_vs_pc", structureName: structName,
        prefix: `${s.en}`,
        suffix: `${sv.objEn} right now.`,
        hint: `(${sv.v1} — czasownik statyczny!)`,
        accepted: [ans], displayAnswer: ans,
        fullSentence: `${s.en} ${ans} ${sv.objEn} right now.`
      };
    } else {
      const ans = `${s.bePres} ${v.ing}`;
      return {
        id: `q-${index}`, num: index + 1, block: blockType, inputType: "gap",
        structureId: "ps_vs_pc", structureName: structName,
        prefix: `Be quiet, ${subLower(s)}`,
        suffix: `${v.objEn} at the moment.`,
        hint: `(${v.v1} — czynność w toku)`,
        accepted: [ans], displayAnswer: ans,
        fullSentence: `Be quiet, ${subLower(s)} ${ans} ${v.objEn} at the moment.`
      };
    }
  }

  // BLOK 3: Pytania i przeczenia w kontekście (Do/Does vs Am/Is/Are)
  if (blockType === "block3") {
    const sl = subLower(s);
    if (index % 3 === 0) {
      // Pytanie Present Continuous
      const aux = cap(s.bePres);
      const ans = `${aux} ${sl} ${v.ing}`;
      return {
        id: `q-${index}`, num: index + 1, block: blockType, inputType: "gap",
        structureId: "ps_vs_pc", structureName: structName,
        prefix: "", suffix: `${v.objEn} right now?`,
        hint: `(?: ${s.en} / ${v.v1} — teraz)`,
        accepted: [ans], displayAnswer: ans,
        fullSentence: `${ans} ${v.objEn} right now?`
      };
    } else if (index % 3 === 1) {
      // Pytanie Present Simple
      const aux = s.isThird ? "Does" : "Do";
      const ans = `${aux} ${sl} ${v.v1}`;
      return {
        id: `q-${index}`, num: index + 1, block: blockType, inputType: "gap",
        structureId: "ps_vs_pc", structureName: structName,
        prefix: "", suffix: `${v.objEn} every weekend?`,
        hint: `(?: ${s.en} / ${v.v1} — rutyna)`,
        accepted: [ans], displayAnswer: ans,
        fullSentence: `${ans} ${v.objEn} every weekend?`
      };
    } else {
      // Przeczenie statyczne lub dynamiczne
      const neg = s.isThird ? "doesn't" : "don't";
      const ans = `${neg} ${sv.v1}`;
      return {
        id: `q-${index}`, num: index + 1, block: blockType, inputType: "gap",
        structureId: "ps_vs_pc", structureName: structName,
        prefix: `Sorry, ${subLower(s)}`, suffix: `${sv.objEn} now.`,
        hint: `(not / ${sv.v1} — statyczny)`,
        accepted: [ans], displayAnswer: ans,
        fullSentence: `Sorry, ${subLower(s)} ${ans} ${sv.objEn} now.`
      };
    }
  }

  // BLOK 4: Szybki wybór (Pułapki gramatyczne)
  if (blockType === "block4") {
    let prefix = `${s.en}`;
    let suffix = "";
    let correctOpt = "";
    let wrongOpts = [];
    let fallbackOpts = [];

    if (index % 3 === 0) {
      // Pułapka statyczna: knows vs is knowing
      correctOpt = s.isThird ? sv.sForm : sv.v1;
      wrongOpts = [`${s.bePres} ${sv.ing}`, s.isThird ? sv.v1 : sv.sForm];
      suffix = `${sv.objEn} at the moment.`;
    } else if (index % 3 === 1) {
      // Kontrast nawyk vs dziś
      const habitForm = s.isThird ? v.sForm : v.v1;
      prefix = `${s.en} ${s.isThird ? "doesn't" : "don't"} usually ${v.v1} ${v.objEn}, but today ${subLower(s)}`;
      correctOpt = `${s.bePres} ${v.ing}`;
      wrongOpts = [habitForm, `${v.ing}`];
      suffix = `${v.objEn}.`;
    } else {
      // Rutyna: every day
      correctOpt = s.isThird ? v.sForm : v.v1;
      wrongOpts = [`${s.bePres} ${v.ing}`, `${v.ing}`];
      suffix = `${v.objEn} every morning.`;
    }

    return {
      id: `q-${index}`, num: index + 1, block: blockType, inputType: "choice",
      structureId: "ps_vs_pc", structureName: structName,
      prefix, suffix,
      options: makeOptions(correctOpt, wrongOpts, fallbackOpts),
      accepted: [correctOpt], displayAnswer: correctOpt,
      fullSentence: `${prefix} ${correctOpt} ${suffix}`.replace(/\s+/g, " ")
    };
  }

  // BLOK 5: Tłumaczenia PL -> EN
  if (index % 2 === 0) {
    const promptPl = `${pair.subPl} ${pair.habitPl}, ale dziś ${pair.nowPl}.`;
    const ans = `${pair.subEn} ${pair.habitEn}, but today ${pair.subEn === "I" ? "I" : pair.subEn.toLowerCase()} ${pair.nowEn}.`;
    return {
      id: `q-${index}`, num: index + 1, block: blockType, inputType: "translate",
      structureId: "ps_vs_pc", structureName: structName,
      promptPl,
      hint: `(${pair.habitV} / ${pair.nowV})`,
      accepted: [ans], displayAnswer: ans,
      fullSentence: ans
    };
  } else {
    const neg = s.isThird ? "doesn't" : "don't";
    const sf = s.isThird ? sv.sForm : sv.v1;
    const promptPl = `${s.pl} · ${sv.negCue} · teraz (czasownik statyczny)`;
    const ans = `${s.en} ${neg} ${sv.v1} ${sv.objEn} now.`;
    return {
      id: `q-${index}`, num: index + 1, block: blockType, inputType: "translate",
      structureId: "ps_vs_pc", structureName: structName,
      promptPl,
      hint: `(not ${sv.v1} + ${sv.objEn})`,
      accepted: [ans, `${s.en} ${neg} ${sv.v1} ${sv.objEn} right now.`],
      displayAnswer: ans,
      fullSentence: ans
    };
  }
}

// Dedykowany generator dla zakładki: Past Simple vs Past Continuous
function buildPastSVsCExercise(index, blockType, dynVerb, statVerb, subject, eventVerb) {
  const structName = "Past Simple vs Continuous";
  const v = dynVerb;
  const sv = statVerb;
  const s = subject;
  const ev = eventVerb;
  const inter = PAST_VS_INTERRUPTIONS[index % PAST_VS_INTERRUPTIONS.length];
  

  // BLOK 1: Długie tło i nagłe przerwanie (When / While)
  if (blockType === "block1") {
    if (index % 2 === 0) {
      // Luka na długie tło (Past Continuous)
      const ans = `${s.bePast} ${inter.bgV.ing}`;
      return {
        id: `q-${index}`, num: index + 1, block: blockType, inputType: "gap",
        structureId: "past_s_vs_c", structureName: structName,
        prefix: `${s.en}`,
        suffix: `${inter.bgObj} when ${inter.intEn}.`,
        hint: `(${inter.bgV.v1} — tło czynności)`,
        accepted: [ans], displayAnswer: ans,
        fullSentence: `${s.en} ${ans} ${inter.bgObj} when ${inter.intEn}.`
      };
    } else {
      // Luka na nagłe przerwanie po 'when' (Past Simple)
      const ans = ev.v2;
      return {
        id: `q-${index}`, num: index + 1, block: blockType, inputType: "gap",
        structureId: "past_s_vs_c", structureName: structName,
        prefix: `We were sitting at home when ${subLower(s)}`,
        suffix: `${ev.objEn}.`,
        hint: `(${ev.v1} — nagłe przerwanie)`,
        accepted: [ans], displayAnswer: ans,
        fullSentence: `We were sitting at home when ${subLower(s)} ${ans} ${ev.objEn}.`
      };
    }
  }

  // BLOK 2: Czynności równoległe (While) vs sekwencja zdarzeń (Past Simple)
  if (blockType === "block2") {
    if (index % 2 === 0) {
      // While + Past Continuous
      const ans = `${s.bePast} ${v.ing}`;
      return {
        id: `q-${index}`, num: index + 1, block: blockType, inputType: "gap",
        structureId: "past_s_vs_c", structureName: structName,
        prefix: `While ${subLower(s)}`,
        suffix: `${v.objEn}, I was making coffee.`,
        hint: `(while + ${v.v1} — równolegle)`,
        accepted: [ans], displayAnswer: ans,
        fullSentence: `While ${subLower(s)} ${ans} ${v.objEn}, I was making coffee.`
      };
    } else {
      // Sekwencja dwóch czynności w Past Simple
      const ans = ev.v2;
      return {
        id: `q-${index}`, num: index + 1, block: blockType, inputType: "gap",
        structureId: "past_s_vs_c", structureName: structName,
        prefix: `${s.en} ${v.v2} ${v.objEn} and then`,
        suffix: `${ev.objEn}.`,
        hint: `(${ev.v1} — kolejna czynność)`,
        accepted: [ans], displayAnswer: ans,
        fullSentence: `${s.en} ${v.v2} ${v.objEn} and then ${ans} ${ev.objEn}.`
      };
    }
  }

  // BLOK 3: Pytania i przeczenia (Did vs Was/Were)
  if (blockType === "block3") {
    const sl = subLower(s);
    if (index % 3 === 0) {
      const aux = cap(s.bePast);
      const ans = `${aux} ${sl} ${v.ing}`;
      return {
        id: `q-${index}`, num: index + 1, block: blockType, inputType: "gap",
        structureId: "past_s_vs_c", structureName: structName,
        prefix: "", suffix: `${v.objEn} at 8 pm yesterday?`,
        hint: `(${s.en} / ${v.v1} — w tamtym momencie)`,
        accepted: [ans], displayAnswer: ans,
        fullSentence: `${ans} ${v.objEn} at 8 pm yesterday?`
      };
    } else if (index % 3 === 1) {
      const neg = s.bePast === "was" ? "wasn't" : "weren't";
      const ans = `${neg} ${v.ing}`;
      return {
        id: `q-${index}`, num: index + 1, block: blockType, inputType: "gap",
        structureId: "past_s_vs_c", structureName: structName,
        prefix: `${s.en}`, suffix: `${v.objEn} when you called.`,
        hint: `(not / ${v.v1} — w tle)`,
        accepted: [ans], displayAnswer: ans,
        fullSentence: `${s.en} ${ans} ${v.objEn} when you called.`
      };
    } else {
      const ans = `Did ${sl} ${v.v1}`;
      return {
        id: `q-${index}`, num: index + 1, block: blockType, inputType: "gap",
        structureId: "past_s_vs_c", structureName: structName,
        prefix: "", suffix: `${v.objEn} last night?`,
        hint: `(?: ${s.en} / ${v.v1} — zakończone)`,
        accepted: [ans], displayAnswer: ans,
        fullSentence: `${ans} ${v.objEn} last night?`
      };
    }
  }

  // BLOK 4: Szybki wybór (Pułapki gramatyczne)
  if (blockType === "block4") {
    let prefix = `${s.en}`;
    let suffix = "";
    let correctOpt = "";
    let wrongOpts = [];
    let fallbackOpts = [];

    if (index % 3 === 0) {
      // Tło vs przerwanie
      correctOpt = `${s.bePast} ${v.ing}`;
      wrongOpts = [v.v2, `${s.bePast === "was" ? "were" : "was"} ${v.ing}`];
      suffix = `${v.objEn} when the phone rang.`;
    } else if (index % 3 === 1) {
      // Czasownik statyczny w przeszłości (knew vs was knowing)
      correctOpt = sv.v2;
      wrongOpts = [`${s.bePast} ${sv.ing}`, sv.v1];
      suffix = `${sv.objEn} yesterday.`;
    } else {
      // Nagłe przerwanie po when
      prefix = `I was sleeping when ${subLower(s)}`;
      correctOpt = ev.v2;
      wrongOpts = [`${s.bePast} ${ev.ing}`, `${s.bePast} ${ev.v1}`];
      suffix = `${ev.objEn}.`;
    }

    return {
      id: `q-${index}`, num: index + 1, block: blockType, inputType: "choice",
      structureId: "past_s_vs_c", structureName: structName,
      prefix, suffix,
      options: makeOptions(correctOpt, wrongOpts, fallbackOpts),
      accepted: [correctOpt], displayAnswer: correctOpt,
      fullSentence: `${prefix} ${correctOpt} ${suffix}`.replace(/\s+/g, " ")
    };
  }

  // BLOK 5: Tłumaczenia PL -> EN
  if (index % 2 === 0) {
    const promptPl = `Kiedy zadzwoniłeś: ${s.pl} · ${v.cue} (tło)`;
    const ans = `When you called, ${subLower(s)} ${s.bePast} ${v.ing} ${v.objEn}.`;
    return {
      id: `q-${index}`, num: index + 1, block: blockType, inputType: "translate",
      structureId: "past_s_vs_c", structureName: structName,
      promptPl,
      hint: `(call / ${v.v1} + ${v.objEn})`,
      accepted: [ans, `${s.en} ${s.bePast} ${v.ing} ${v.objEn} when you called.`],
      displayAnswer: ans,
      fullSentence: ans
    };
  } else {
    const promptPl = `Pytanie: ${s.pl} · ${v.cue} · gdy to się stało?`;
    const ans = `${cap(s.bePast)} ${subLower(s)} ${v.ing} ${v.objEn} when it happened?`;
    return {
      id: `q-${index}`, num: index + 1, block: blockType, inputType: "translate",
      structureId: "past_s_vs_c", structureName: structName,
      promptPl,
      hint: `(${v.v1} + ${v.objEn} / happen)`,
      accepted: [ans],
      displayAnswer: ans,
      fullSentence: ans
    };
  }
}

// Generuje pojedyncze zadanie dla dowolnej z 18 struktur. takeVerb(pula) oddaje kolejny niepowtórzony czasownik
function buildSingleExercise(index, blockIndex, structureId, takeVerb, subject, hgObj) {
  const actualStruct = structureId === "mix" ? pickRandom(CONCRETE_IDS) : structureId;

  if (actualStruct === "ps_vs_pc") {
    return buildPsVsPcExercise(index, `block${blockIndex + 1}`, takeVerb(NOW_VERBS), blockIndex > 0 ? takeVerb(STATIVE_VERBS) : null, subject);
  }
  if (actualStruct === "past_s_vs_c") {
    return buildPastSVsCExercise(index, `block${blockIndex + 1}`, takeVerb(NOW_VERBS), takeVerb(STATIVE_VERBS), subject, takeVerb(EVENT_VERBS));
  }

  const standardBlocks = ["positive", "negative", "question", "choice", "translate"];
  const blockType = standardBlocks[blockIndex];
  const structName = GRAMMAR_STRUCTURES.find(g => g.id === actualStruct)?.name || "";
  const v = takeVerb(POOLS[actualStruct] ?? ACTION_VERBS);
  const s = subject;
  const hg = hgObj;
  const pass = passiveOrder[index % passiveOrder.length];
  const cond = CONDITIONAL_CLAUSES[index % CONDITIONAL_CLAUSES.length];

  const useCould = index % 2 === 1;
  const useHaveTo = index % 2 === 1;
  const usePastPassive = index % 2 === 1;
  const useZeroCond = index % 2 === 1;

  // -------------------------------------------------------------------------
  // BLOK 1: TWIERDZENIA (+)
  // -------------------------------------------------------------------------
  if (blockType === "positive") {
    let prefix = `${s.en}`;
    let suffix = `${v.objEn}.`;
    let hint = `(${v.v1} — ${v.pl})`;
    let accepted = [];
    let fullSentence = "";

    switch (actualStruct) {
      case "present_simple": {
        const ans = s.isThird ? v.sForm : v.v1;
        accepted = [ans];
        suffix = `${v.objEn} every day.`;
        fullSentence = `${s.en} ${ans} ${v.objEn} every day.`;
        break;
      }
      case "present_continuous": {
        const ans = `${s.bePres} ${v.ing}`;
        accepted = [ans];
        suffix = `${v.objEn} right now.`;
        fullSentence = `${s.en} ${ans} ${v.objEn} right now.`;
        break;
      }
      case "past_simple": {
        const ans = v.v2;
        accepted = [ans];
        suffix = `${v.objEn} yesterday.`;
        fullSentence = `${s.en} ${ans} ${v.objEn} yesterday.`;
        break;
      }
      case "past_continuous": {
        const ans = `${s.bePast} ${v.ing}`;
        accepted = [ans];
        suffix = `${v.objEn} at 6 pm.`;
        fullSentence = `${s.en} ${ans} ${v.objEn} at 6 pm.`;
        break;
      }
      case "present_perfect": {
        const ans = `${s.have} ${v.v3}`;
        accepted = [ans];
        suffix = `${v.objEn} recently.`;
        fullSentence = `${s.en} ${ans} ${v.objEn} recently.`;
        break;
      }
      case "past_perfect": {
        const ans = `had ${v.v3}`;
        accepted = [ans];
        suffix = `${v.objEn} before he arrived.`;
        hint = `(had + V3: ${v.v1})`;
        fullSentence = `${s.en} ${ans} ${v.objEn} before he arrived.`;
        break;
      }
      case "future_simple": {
        const ans = `will ${v.v1}`;
        accepted = [ans];
        hint = `(will + ${v.v1} — ${v.pl})`;
        suffix = `${v.objEn} tomorrow.`;
        fullSentence = `${s.en} ${ans} ${v.objEn} tomorrow.`;
        break;
      }
      case "going_to": {
        const ans = `${s.bePres} going to ${v.v1}`;
        accepted = [ans];
        hint = `(going to + ${v.v1} — zamierza ${v.pl})`;
        suffix = `${v.objEn} tonight.`;
        fullSentence = `${s.en} ${ans} ${v.objEn} tonight.`;
        break;
      }
      case "can_could": {
        const mod = useCould ? "could" : "can";
        const ans = `${mod} ${v.v1}`;
        accepted = [ans];
        hint = `(${mod} + ${v.v1})`;
        fullSentence = `${s.en} ${ans} ${v.objEn}.`;
        break;
      }
      case "must_have_to": {
        if (useHaveTo) {
          const ht = s.isThird ? "has to" : "have to";
          accepted = [`${ht} ${v.v1}`];
          hint = `(have to + ${v.v1})`;
        } else {
          accepted = [`must ${v.v1}`];
          hint = `(must + ${v.v1})`;
        }
        fullSentence = `${s.en} ${accepted[0]} ${v.objEn}.`;
        break;
      }
      case "should": {
        accepted = [`should ${v.v1}`];
        hint = `(should + ${v.v1})`;
        fullSentence = `${s.en} should ${v.v1} ${v.objEn}.`;
        break;
      }
      case "have_got": {
        const ans = `${s.have} got`;
        accepted = [ans];
        hint = `(have got — mieć)`;
        suffix = `${hg.en}.`;
        fullSentence = `${s.en} ${ans} ${hg.en}.`;
        break;
      }
      case "would_like_to": {
        const ans = `would like to ${v.v1}`;
        accepted = [ans, `'d like to ${v.v1}`];
        hint = `(would like to + ${v.v1})`;
        fullSentence = `${s.en} ${ans} ${v.objEn}.`;
        break;
      }
      case "conditionals": {
        if (useZeroCond) {
          const vf = s.isThird ? v.sForm : v.v1;
          prefix = `If ${cond.zeroCondEn}, ${subLower(s)}`;
          accepted = [vf];
          hint = `(0 Cond: ${v.v1})`;
          fullSentence = `${prefix} ${vf} ${v.objEn}.`;
        } else {
          prefix = `If ${cond.condEn}, ${subLower(s)}`;
          accepted = [`will ${v.v1}`];
          hint = `(1 Cond: will + ${v.v1})`;
          fullSentence = `${prefix} will ${v.v1} ${v.objEn}.`;
        }
        break;
      }
      case "passive": {
        prefix = pass.subjEn;
        if (usePastPassive) {
          const be = pass.plural ? "were" : "was";
          accepted = [`${be} ${pass.v3}`];
          suffix = "yesterday.";
          hint = `(Past Passive: ${pass.v1})`;
        } else {
          const be = pass.plural ? "are" : "is";
          accepted = [`${be} ${pass.v3}`];
          suffix = "every day.";
          hint = `(Present Passive: ${pass.v1})`;
        }
        fullSentence = `${prefix} ${accepted[0]} ${suffix}`;
        break;
      }
      default:
        accepted = [v.v1];
        fullSentence = `${s.en} ${v.v1} ${v.objEn}.`;
    }

    return {
      id: `q-${index}`, num: index + 1, block: `block${blockIndex + 1}`, inputType: "gap",
      structureId: actualStruct, structureName: structName,
      prefix, suffix, hint, accepted, displayAnswer: accepted[0], fullSentence
    };
  }

  // -------------------------------------------------------------------------
  // BLOK 2: PRZECZENIA (-)
  // -------------------------------------------------------------------------
  if (blockType === "negative") {
    let prefix = `${s.en}`;
    let suffix = `${v.objEn}.`;
    let hint = `(not / ${v.v1})`;
    let accepted = [];
    let fullSentence = "";

    switch (actualStruct) {
      case "present_simple": {
        const neg = s.isThird ? "doesn't" : "don't";
        accepted = [`${neg} ${v.v1}`];
        suffix = `${v.objEn} often.`;
        fullSentence = `${s.en} ${accepted[0]} ${v.objEn} often.`;
        break;
      }
      case "present_continuous": {
        const neg = s.bePres === "am" ? "am not" : s.bePres === "is" ? "isn't" : "aren't";
        accepted = [`${neg} ${v.ing}`];
        suffix = `${v.objEn} now.`;
        fullSentence = `${s.en} ${accepted[0]} ${v.objEn} now.`;
        break;
      }
      case "past_simple": {
        accepted = [`didn't ${v.v1}`];
        suffix = `${v.objEn} yesterday.`;
        fullSentence = `${s.en} ${accepted[0]} ${v.objEn} yesterday.`;
        break;
      }
      case "past_continuous": {
        const neg = s.bePast === "was" ? "wasn't" : "weren't";
        accepted = [`${neg} ${v.ing}`];
        suffix = `${v.objEn} then.`;
        fullSentence = `${s.en} ${accepted[0]} ${v.objEn} then.`;
        break;
      }
      case "present_perfect": {
        const neg = s.isThird ? "hasn't" : "haven't";
        accepted = [`${neg} ${v.v3}`];
        suffix = `${v.objEn} yet.`;
        fullSentence = `${s.en} ${accepted[0]} ${v.objEn} yet.`;
        break;
      }
      case "past_perfect": {
        accepted = [`hadn't ${v.v3}`];
        suffix = `${v.objEn} before that.`;
        hint = `(hadn't + V3: ${v.v1})`;
        fullSentence = `${s.en} ${accepted[0]} ${v.objEn} before that.`;
        break;
      }
      case "future_simple": {
        accepted = [`won't ${v.v1}`];
        hint = `(won't + ${v.v1})`;
        suffix = `${v.objEn} tomorrow.`;
        fullSentence = `${s.en} ${accepted[0]} ${suffix}`;
        break;
      }
      case "going_to": {
        const neg = s.bePres === "am" ? "am not" : s.bePres === "is" ? "isn't" : "aren't";
        accepted = [`${neg} going to ${v.v1}`];
        hint = `(not going to + ${v.v1})`;
        suffix = `${v.objEn} tonight.`;
        fullSentence = `${s.en} ${accepted[0]} ${suffix}`;
        break;
      }
      case "can_could": {
        const mod = useCould ? "couldn't" : "can't";
        accepted = [`${mod} ${v.v1}`];
        hint = `(${mod} + ${v.v1})`;
        fullSentence = `${s.en} ${accepted[0]} ${v.objEn}.`;
        break;
      }
      case "must_have_to": {
        if (useHaveTo) {
          const d = s.isThird ? "doesn't" : "don't";
          accepted = [`${d} have to ${v.v1}`];
          hint = `(not have to + ${v.v1} — nie musi)`;
        } else {
          accepted = [`mustn't ${v.v1}`];
          hint = `(mustn't + ${v.v1} — nie wolno)`;
        }
        fullSentence = `${s.en} ${accepted[0]} ${v.objEn}.`;
        break;
      }
      case "should": {
        accepted = [`shouldn't ${v.v1}`];
        hint = `(shouldn't + ${v.v1})`;
        fullSentence = `${s.en} shouldn't ${v.v1} ${v.objEn}.`;
        break;
      }
      case "have_got": {
        const neg = s.isThird ? "hasn't got" : "haven't got";
        accepted = [neg];
        hint = `(not have got)`;
        suffix = `${hg.en}.`;
        fullSentence = `${s.en} ${neg} ${hg.en}.`;
        break;
      }
      case "would_like_to": {
        accepted = [`wouldn't like to ${v.v1}`];
        hint = `(not would like to + ${v.v1})`;
        fullSentence = `${s.en} ${accepted[0]} ${v.objEn}.`;
        break;
      }
      case "conditionals": {
        if (useZeroCond) {
          const neg = s.isThird ? "doesn't" : "don't";
          prefix = `If ${cond.zeroCondEn}, ${subLower(s)}`;
          accepted = [`${neg} ${v.v1}`];
          hint = `(0 Cond: not ${v.v1})`;
        } else {
          prefix = `If ${cond.condEn}, ${subLower(s)}`;
          accepted = [`won't ${v.v1}`];
          hint = `(1 Cond: won't + ${v.v1})`;
        }
        fullSentence = `${prefix} ${accepted[0]} ${v.objEn}.`;
        break;
      }
      case "passive": {
        prefix = pass.subjEn;
        if (usePastPassive) {
          const neg = pass.plural ? "weren't" : "wasn't";
          accepted = [`${neg} ${pass.v3}`];
          suffix = "yesterday.";
          hint = `(Past Passive neg: ${pass.v1})`;
        } else {
          const neg = pass.plural ? "aren't" : "isn't";
          accepted = [`${neg} ${pass.v3}`];
          suffix = "every day.";
          hint = `(Present Passive neg: ${pass.v1})`;
        }
        fullSentence = `${prefix} ${accepted[0]} ${suffix}`;
        break;
      }
      default:
        accepted = [`don't ${v.v1}`];
        fullSentence = `${s.en} don't ${v.v1} ${v.objEn}.`;
    }

    return {
      id: `q-${index}`, num: index + 1, block: `block${blockIndex + 1}`, inputType: "gap",
      structureId: actualStruct, structureName: structName,
      prefix, suffix, hint, accepted, displayAnswer: accepted[0], fullSentence
    };
  }

  // -------------------------------------------------------------------------
  // BLOK 3: PYTANIA (?)
  // -------------------------------------------------------------------------
  if (blockType === "question") {
    let prefix = "";
    let suffix = `${v.objEn}?`;
    let hint = `(${s.en} / ${v.v1}?)`;
    let accepted = [];
    let fullSentence = "";
    const sl = subLower(s);

    switch (actualStruct) {
      case "present_simple": {
        const aux = s.isThird ? "Does" : "Do";
        accepted = [`${aux} ${sl} ${v.v1}`];
        suffix = `${v.objEn} every day?`;
        fullSentence = `${accepted[0]} ${suffix}`;
        break;
      }
      case "present_continuous": {
        const aux = cap(s.bePres);
        accepted = [`${aux} ${sl} ${v.ing}`];
        suffix = `${v.objEn} now?`;
        fullSentence = `${accepted[0]} ${suffix}`;
        break;
      }
      case "past_simple": {
        accepted = [`Did ${sl} ${v.v1}`];
        suffix = `${v.objEn} yesterday?`;
        fullSentence = `${accepted[0]} ${suffix}`;
        break;
      }
      case "past_continuous": {
        const aux = cap(s.bePast);
        accepted = [`${aux} ${sl} ${v.ing}`];
        suffix = `${v.objEn} at 5 pm?`;
        fullSentence = `${accepted[0]} ${suffix}`;
        break;
      }
      case "present_perfect": {
        const aux = cap(s.have);
        accepted = [`${aux} ${sl} ${v.v3}`];
        suffix = `${v.objEn} yet?`;
        fullSentence = `${accepted[0]} ${suffix}`;
        break;
      }
      case "past_perfect": {
        accepted = [`Had ${sl} ${v.v3}`];
        suffix = `${v.objEn} before?`;
        fullSentence = `${accepted[0]} ${suffix}`;
        break;
      }
      case "future_simple": {
        accepted = [`Will ${sl} ${v.v1}`];
        suffix = `${v.objEn} tomorrow?`;
        fullSentence = `${accepted[0]} ${suffix}`;
        break;
      }
      case "going_to": {
        const aux = cap(s.bePres);
        accepted = [`${aux} ${sl} going to ${v.v1}`];
        suffix = `${v.objEn} tonight?`;
        fullSentence = `${accepted[0]} ${suffix}`;
        break;
      }
      case "can_could": {
        const mod = useCould ? "Could" : "Can";
        accepted = [`${mod} ${sl} ${v.v1}`];
        fullSentence = `${accepted[0]} ${v.objEn}?`;
        break;
      }
      case "must_have_to": {
        const aux = s.isThird ? "Does" : "Do";
        accepted = [`${aux} ${sl} have to ${v.v1}`];
        fullSentence = `${accepted[0]} ${v.objEn}?`;
        break;
      }
      case "should": {
        accepted = [`Should ${sl} ${v.v1}`];
        fullSentence = `${accepted[0]} ${v.objEn}?`;
        break;
      }
      case "have_got": {
        const aux = cap(s.have);
        accepted = [`${aux} ${sl} got`];
        hint = `(have got: ${s.en}?)`;
        suffix = `${hg.en}?`;
        fullSentence = `${accepted[0]} ${hg.en}?`;
        break;
      }
      case "would_like_to": {
        accepted = [`Would ${sl} like to ${v.v1}`];
        fullSentence = `${accepted[0]} ${v.objEn}?`;
        break;
      }
      case "conditionals": {
        prefix = `If ${cond.condEn},`;
        accepted = [`will ${sl} ${v.v1}`];
        fullSentence = `${prefix} ${accepted[0]} ${v.objEn}?`;
        break;
      }
      case "passive": {
        const subjLow = pass.subjEn === "English" ? "English" : pass.subjEn.charAt(0).toLowerCase() + pass.subjEn.slice(1);
        if (usePastPassive) {
          const aux = pass.plural ? "Were" : "Was";
          accepted = [`${aux} ${subjLow} ${pass.v3}`];
          suffix = "yesterday?";
        } else {
          const aux = pass.plural ? "Are" : "Is";
          accepted = [`${aux} ${subjLow} ${pass.v3}`];
          suffix = "every day?";
        }
        fullSentence = `${accepted[0]} ${suffix}`;
        break;
      }
      default:
        accepted = [`Do ${sl} ${v.v1}`];
        fullSentence = `${accepted[0]} ${v.objEn}?`;
    }

    return {
      id: `q-${index}`, num: index + 1, block: `block${blockIndex + 1}`, inputType: "gap",
      structureId: actualStruct, structureName: structName,
      prefix, suffix, hint, accepted, displayAnswer: accepted[0], fullSentence
    };
  }

  // -------------------------------------------------------------------------
  // BLOK 4: PUŁAPKI GRAMATYCZNE (INLINE PILLS)
  // -------------------------------------------------------------------------
  if (blockType === "choice") {
    let prefix = `${s.en}`;
    let suffix = `${v.objEn}.`;
    let correctOpt = "";
    let wrongOpts = [];
    let fallbackOpts = [];
    let fullSentence = "";

    switch (actualStruct) {
      case "present_simple": {
        if (s.isThird) {
          correctOpt = index % 2 === 0 ? `doesn't ${v.v1}` : v.sForm;
          wrongOpts = index % 2 === 0 ? [`doesn't ${v.sForm}`, `don't ${v.v1}`] : [v.v1, `is ${v.v1}`];
        } else {
          correctOpt = `don't ${v.v1}`;
          wrongOpts = [`doesn't ${v.v1}`, `not ${v.v1}`];
        }
        fullSentence = `${s.en} ${correctOpt} ${v.objEn}.`;
        break;
      }
      case "present_continuous": {
        correctOpt = `${s.bePres} ${v.ing}`;
        wrongOpts = [`${v.ing}`, `${s.bePres} ${v.v1}`];
        suffix = `${v.objEn} right now.`;
        fullSentence = `${s.en} ${correctOpt} ${suffix}`;
        break;
      }
      case "past_simple": {
        if (index % 2 === 0) {
          correctOpt = `didn't ${v.v1}`;
          wrongOpts = [`didn't ${v.v2}`, `wasn't ${v.v1}`];
          fallbackOpts = [`didn't ${v.ing}`];
        } else {
          correctOpt = v.v2;
          wrongOpts = [v.irregular ? falseEd(v) : v.v1, `was ${v.v1}`];
          fallbackOpts = [v.v3, v.ing];
        }
        suffix = `${v.objEn} yesterday.`;
        fullSentence = `${s.en} ${correctOpt} ${suffix}`;
        break;
      }
      case "past_continuous": {
        const wrongBe = s.bePast === "was" ? "were" : "was";
        correctOpt = `${s.bePast} ${v.ing}`;
        wrongOpts = [`${wrongBe} ${v.ing}`, `${s.bePast} ${v.v1}`];
        suffix = `${v.objEn} at 7 pm.`;
        fullSentence = `${s.en} ${correctOpt} ${suffix}`;
        break;
      }
      case "present_perfect": {
        if (index % 3 === 0) {
          prefix = `${s.en} ${s.have} lived here`;
          correctOpt = "for 5 years";
          wrongOpts = ["since 5 years", "ago 5 years"];
          suffix = ".";
          fullSentence = `${prefix} ${correctOpt}.`;
        } else {
          const wrongHave = s.have === "has" ? "have" : "has";
          correctOpt = `${s.have} ${v.v3}`;
          wrongOpts = [`${wrongHave} ${v.v3}`, `${s.have} ${v.v1}`];
          fallbackOpts = [`${s.have} ${v.ing}`];
          suffix = `${v.objEn} already.`;
          fullSentence = `${s.en} ${correctOpt} ${suffix}`;
        }
        break;
      }
      case "past_perfect": {
        correctOpt = `had ${v.v3}`;
        wrongOpts = [`had ${v.v2}`, `has ${v.v3}`];
        fallbackOpts = [`had ${v.ing}`];
        suffix = `${v.objEn} before I arrived.`;
        fullSentence = `${s.en} ${correctOpt} ${suffix}`;
        break;
      }
      case "future_simple": {
        correctOpt = `will ${v.v1}`;
        wrongOpts = [`will to ${v.v1}`, `will ${v.ing}`];
        suffix = `${v.objEn} soon.`;
        fullSentence = `${s.en} ${correctOpt} ${suffix}`;
        break;
      }
      case "going_to": {
        correctOpt = `${s.bePres} going to ${v.v1}`;
        wrongOpts = [`going to ${v.v1}`, `${s.bePres} going ${v.v1}`];
        suffix = `${v.objEn} tonight.`;
        fullSentence = `${s.en} ${correctOpt} ${suffix}`;
        break;
      }
      case "can_could": {
        correctOpt = `can ${v.v1}`;
        wrongOpts = [`can to ${v.v1}`, `cans ${v.v1}`];
        fullSentence = `${s.en} ${correctOpt} ${v.objEn}.`;
        break;
      }
      case "must_have_to": {
        const ht = s.isThird ? "has to" : "have to";
        const wrongHt = s.isThird ? "have to" : "has to";
        correctOpt = `${ht} ${v.v1}`;
        wrongOpts = [`${wrongHt} ${v.v1}`, `must to ${v.v1}`];
        fullSentence = `${s.en} ${correctOpt} ${v.objEn}.`;
        break;
      }
      case "should": {
        correctOpt = `should ${v.v1}`;
        wrongOpts = [`should to ${v.v1}`, `shoulds ${v.v1}`];
        fullSentence = `${s.en} ${correctOpt} ${v.objEn}.`;
        break;
      }
      case "have_got": {
        const wrongHave = s.have === "has" ? "have" : "has";
        correctOpt = `${s.have} got`;
        wrongOpts = [`${wrongHave} got`, `got`];
        suffix = `${hg.en}.`;
        fullSentence = `${s.en} ${correctOpt} ${hg.en}.`;
        break;
      }
      case "would_like_to": {
        correctOpt = `would like to ${v.v1}`;
        wrongOpts = [`would like ${v.v1}`, `would like ${v.ing}`];
        fullSentence = `${s.en} ${correctOpt} ${v.objEn}.`;
        break;
      }
      case "conditionals": {
        prefix = "If";
        correctOpt = "it rains";
        wrongOpts = ["it will rain", "it rained"];
        suffix = `, ${subLower(s)} will ${v.v1} ${v.objEn}.`;
        fullSentence = `${prefix} ${correctOpt}${suffix}`;
        break;
      }
      case "passive": {
        prefix = pass.subjEn;
        if (usePastPassive) {
          const be = pass.plural ? "were" : "was";
          const wrongBe = pass.plural ? "was" : "were";
          correctOpt = `${be} ${pass.v3}`;
          wrongOpts = [`${wrongBe} ${pass.v3}`, `${be} ${pass.v1}`];
          fallbackOpts = [`did ${pass.v1}`];
          suffix = "yesterday.";
        } else {
          const be = pass.plural ? "are" : "is";
          const wrongBe = pass.plural ? "is" : "are";
          correctOpt = `${be} ${pass.v3}`;
          wrongOpts = [`${wrongBe} ${pass.v3}`, `${pass.v3}`];
          suffix = "every day.";
        }
        fullSentence = `${prefix} ${correctOpt} ${suffix}`;
        break;
      }
      default:
        correctOpt = v.v1;
        wrongOpts = [v.v2, v.ing];
        fullSentence = `${s.en} ${v.v1} ${v.objEn}.`;
    }

    return {
      id: `q-${index}`, num: index + 1, block: `block${blockIndex + 1}`, inputType: "choice",
      structureId: actualStruct, structureName: structName,
      prefix, suffix, options: makeOptions(correctOpt, wrongOpts, fallbackOpts),
      accepted: [correctOpt], displayAnswer: correctOpt, fullSentence
    };
  }

  // -------------------------------------------------------------------------
  // BLOK 5: TŁUMACZENIE (PL -> EN)
  // -------------------------------------------------------------------------
  let promptPl = "";
  let accepted = [];

  switch (actualStruct) {
    case "present_simple": {
      const vf = s.isThird ? v.sForm : v.v1;
      promptPl = `${s.pl} · ${v.cue} · zazwyczaj`;
      accepted = [`${s.en} usually ${vf} ${v.objEn}.`, `${s.en} ${vf} ${v.objEn}.`, `Usually ${subLower(s)} ${vf} ${v.objEn}.`];
      break;
    }
    case "present_continuous": {
      promptPl = `${s.pl} · ${v.cue} · właśnie teraz`;
      accepted = [`${s.en} ${s.bePres} ${v.ing} ${v.objEn}.`, `${s.en} ${s.bePres} ${v.ing} ${v.objEn} now.`, `${s.en} ${s.bePres} ${v.ing} ${v.objEn} right now.`];
      break;
    }
    case "past_simple": {
      promptPl = `${s.pl} · ${v.cue} · wczoraj`;
      accepted = [`${s.en} ${v.v2} ${v.objEn} yesterday.`, `Yesterday ${subLower(s)} ${v.v2} ${v.objEn}.`, `${s.en} ${v.v2} ${v.objEn}.`];
      break;
    }
    case "past_continuous": {
      promptPl = `${s.pl} · ${v.cue} · w tamtym momencie`;
      accepted = [`${s.en} ${s.bePast} ${v.ing} ${v.objEn}.`, `${s.en} ${s.bePast} ${v.ing} ${v.objEn} at that moment.`, `${s.en} ${s.bePast} ${v.ing} ${v.objEn} then.`];
      break;
    }
    case "present_perfect": {
      promptPl = `${s.pl} · ${v.cue} · już (Present Perfect)`;
      accepted = [`${s.en} ${s.have} already ${v.v3} ${v.objEn}.`, `${s.en} ${s.have} ${v.v3} ${v.objEn}.`, `${s.en} ${s.have} ${v.v3} ${v.objEn} already.`];
      break;
    }
    case "past_perfect": {
      promptPl = `${s.pl} · ${v.cue} · wcześniej (Past Perfect)`;
      accepted = [`${s.en} had ${v.v3} ${v.objEn}.`, `${s.en} had ${v.v3} ${v.objEn} before.`, `${s.en} had ${v.v3} ${v.objEn} earlier.`];
      break;
    }
    case "future_simple": {
      promptPl = `${s.pl} · ${v.cue} · w przyszłości (will)`;
      accepted = [`${s.en} will ${v.v1} ${v.objEn}.`];
      break;
    }
    case "going_to": {
      promptPl = `${s.pl} · ${v.cue} · zamiar (going to)`;
      accepted = [`${s.en} ${s.bePres} going to ${v.v1} ${v.objEn}.`];
      break;
    }
    case "can_could": {
      promptPl = `${s.pl} · ${v.cue} · umieć / móc (can)`;
      accepted = [`${s.en} can ${v.v1} ${v.objEn}.`];
      break;
    }
    case "must_have_to": {
      const ht = s.isThird ? "has to" : "have to";
      promptPl = `${s.pl} · ${v.cue} · musieć (must / have to)`;
      accepted = [`${s.en} must ${v.v1} ${v.objEn}.`, `${s.en} ${ht} ${v.v1} ${v.objEn}.`];
      break;
    }
    case "should": {
      promptPl = `${s.pl} · ${v.cue} · powinien (should)`;
      accepted = [`${s.en} should ${v.v1} ${v.objEn}.`];
      break;
    }
    case "have_got": {
      promptPl = `${s.pl} · mieć ${hg.pl} (have got)`;
      accepted = [`${s.en} ${s.have} got ${hg.en}.`];
      break;
    }
    case "would_like_to": {
      promptPl = `${s.pl} · ${v.cue} · chciałby (would like to)`;
      accepted = [`${s.en} would like to ${v.v1} ${v.objEn}.`];
      break;
    }
    case "conditionals": {
      promptPl = `Jeśli ${cond.condPl}: ${s.pl} · ${v.cue} (will)`;
      accepted = [`If ${cond.condEn}, ${subLower(s)} will ${v.v1} ${v.objEn}.`, `${s.en} will ${v.v1} ${v.objEn} if ${cond.condEn}.`];
      break;
    }
    case "passive": {
      const be = usePastPassive ? (pass.plural ? "were" : "was") : (pass.plural ? "are" : "is");
      const timeEn = usePastPassive ? "yesterday" : "every day";
      promptPl = `${pass.subjPl} · ${pass.plPart} · ${usePastPassive ? "wczoraj" : "codziennie"} (strona bierna)`;
      accepted = [`${pass.subjEn} ${be} ${pass.v3} ${timeEn}.`, `${pass.subjEn} ${be} ${pass.v3}.`];
      break;
    }
    default:
      promptPl = `${s.pl} · ${v.cue}`;
      accepted = [`${s.en} ${v.v1} ${v.objEn}.`];
  }

  return {
    id: `q-${index}`, num: index + 1, block: `block${blockIndex + 1}`, inputType: "translate",
    structureId: actualStruct, structureName: structName,
    promptPl,
    hint:
      actualStruct === "have_got"
        ? `(${hg.en})`
        : actualStruct === "passive"
        ? `(${pass.subjEn} / ${pass.v1})`
        : `(${v.v1} + ${v.objEn})`,
    accepted, displayAnswer: accepted[0], fullSentence: accepted[0]
  };
}

let passiveOrder = PASSIVE_TEMPLATES; // tasowane przy każdym arkuszu, inaczej strona bierna daje zawsze te same zdania

export function generateWorksheet(structureId, count = 25) {
  passiveOrder = shuffleArray(PASSIVE_TEMPLATES);
  const perBlock = count / 5;
  const queue = shuffleArray(ACTION_VERBS);
  const shuffledHg = shuffleArray(HAVE_GOT_OBJECTS);

  const takeVerb = (pool) => {
    const i = queue.findIndex(v => pool.includes(v));
    return i === -1 ? pickRandom(pool) : queue.splice(i, 1)[0];
  };

  return Array.from({ length: count }, (_, idx) =>
    buildSingleExercise(idx, Math.floor(idx / perBlock), structureId, takeVerb, pickRandom(SUBJECTS), shuffledHg[idx % shuffledHg.length])
  );
}

// Dynamiczne nagłówki 5 bloków w zależności od wybranej zakładki
export function getBlockMeta(structureId) {
  if (structureId === "ps_vs_pc") {
    return {
      block1: { title: "1. Określniki czasu", subtitle: "Usually / Every day vs Now / At the moment", color: "bg-emerald-100 text-emerald-800 border-emerald-200" },
      block2: { title: "2. Czasowniki statyczne vs dynamiczne", subtitle: "State verbs (know, want, understand) bez -ing!", color: "bg-rose-100 text-rose-800 border-rose-200" },
      block3: { title: "3. Pytania i przeczenia w kontekście", subtitle: "Do / Does vs Am / Is / Are", color: "bg-sky-100 text-sky-800 border-sky-200" },
      block4: { title: "4. Szybki wybór (Pułapki)", subtitle: "Kliknij poprawną formę w kontekście", color: "bg-amber-100 text-amber-800 border-amber-200" },
      block5: { title: "5. Zdania kontrastowe (PL → EN)", subtitle: "Nawyk vs chwila obecna", color: "bg-violet-100 text-violet-800 border-violet-200" }
    };
  }
  if (structureId === "past_s_vs_c") {
    return {
      block1: { title: "1. Długie tło i nagłe przerwanie", subtitle: "When / While — tło vs przerwanie", color: "bg-emerald-100 text-emerald-800 border-emerald-200" },
      block2: { title: "2. Równoległe vs sekwencja", subtitle: "While + Past Continuous vs ciąg w Past Simple", color: "bg-rose-100 text-rose-800 border-rose-200" },
      block3: { title: "3. Pytania i przeczenia", subtitle: "Did vs Was / Were w przeszłości", color: "bg-sky-100 text-sky-800 border-sky-200" },
      block4: { title: "4. Szybki wybór (Pułapki)", subtitle: "Kliknij poprawną formę przeszłą", color: "bg-amber-100 text-amber-800 border-amber-200" },
      block5: { title: "5. Zdania kontrastowe (PL → EN)", subtitle: "Czynność w tle vs zdarzenie", color: "bg-violet-100 text-violet-800 border-violet-200" }
    };
  }
  return {
    block1: { title: "1. Twierdzenia (+)", subtitle: "Wpisz poprawną formę w lukę", color: "bg-emerald-100 text-emerald-800 border-emerald-200" },
    block2: { title: "2. Przeczenia (-)", subtitle: "Użyj odpowiedniego operatora przeczącego", color: "bg-rose-100 text-rose-800 border-rose-200" },
    block3: { title: "3. Pytania (?)", subtitle: "Uzupełnij operator, osobę i czasownik", color: "bg-sky-100 text-sky-800 border-sky-200" },
    block4: { title: "4. Pułapki gramatyczne", subtitle: "Kliknij poprawną formę", color: "bg-amber-100 text-amber-800 border-amber-200" },
    block5: { title: "5. Zbuduj zdanie (PL → EN)", subtitle: "Osoba · czynność · czas", color: "bg-violet-100 text-violet-800 border-violet-200" }
  };
}
