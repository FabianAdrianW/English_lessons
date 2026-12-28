export const GRAMMAR_STRUCTURES = [
  {
    id: "present_simple",
    name: "Present Simple",
    subtitle: "Nawyki, fakty, rutyna",
    isVs: false,
    icon: "Clock",
    pos: "Osoba + V1 (He/She/It + -s/-es)",
    neg: "Osoba + don't / doesn't + V1",
    ques: "Do / Does + Osoba + V1?",
    keywords: ["always", "usually", "often", "every day", "never"],
    traps: "Po 'doesn't' i w pytaniach z 'Does' czasownik ZAWSZE wraca do formy podstawowej (bez -s!)."
  },
  {
    id: "present_continuous",
    name: "Present Continuous",
    subtitle: "Teraz, sytuacje tymczasowe",
    isVs: false,
    icon: "Zap",
    pos: "Osoba + am / is / are + V-ing",
    neg: "Osoba + am not / isn't / aren't + V-ing",
    ques: "Am / Is / Are + Osoba + V-ing?",
    keywords: ["now", "at the moment", "right now", "currently"],
    traps: "Nie zapominaj o operatorze 'be' (am/is/are) przed czasownikiem z końcówką -ing!"
  },
  {
    id: "ps_vs_pc",
    name: "Present Simple vs Continuous",
    subtitle: "Kontrast: nawyki vs chwila obecna",
    isVs: true,
    icon: "ArrowLeftRight",
    vsLeft: {
      title: "Present Simple (Stałe / Rutyna)",
      form: "V1 / V1+s  •  don't / doesn't  •  Do / Does",
      when: "Czynności powtarzalne, nawyki, rozkłady jazdy, stałe fakty oraz czasowniki statyczne (know, want, understand, like, need).",
      keywords: ["always", "usually", "often", "every day", "never"]
    },
    vsRight: {
      title: "Present Continuous (Teraz / Tymczasowo)",
      form: "am / is / are + V-ing",
      when: "Czynności dziejące się w tej chwili, sytuacje tymczasowe (today, this week) oraz plany osobiste.",
      keywords: ["now", "right now", "at the moment", "today", "this week"]
    },
    traps: "Czasowniki statyczne (know, understand, want, need, believe, remember, like) NIE przyjmują -ing nawet ze słowem 'now'!"
  },
  {
    id: "past_simple",
    name: "Past Simple",
    subtitle: "Zakończone czynności w przeszłości",
    isVs: false,
    icon: "History",
    pos: "Osoba + V2 (regularne -ed / II kolumna)",
    neg: "Osoba + didn't + V1",
    ques: "Did + Osoba + V1?",
    keywords: ["yesterday", "last week", "two days ago", "in 2022"],
    traps: "W przeczeniach (didn't) i pytaniach (Did) używamy V1, np. 'didn't go' (NIE 'didn't went')."
  },
  {
    id: "past_continuous",
    name: "Past Continuous",
    subtitle: "Czynności w tle w przeszłości",
    isVs: false,
    icon: "Layers",
    pos: "Osoba + was / were + V-ing",
    neg: "Osoba + wasn't / weren't + V-ing",
    ques: "Was / Were + Osoba + V-ing?",
    keywords: ["at 5 pm yesterday", "while", "when", "all evening"],
    traps: "I / He / She / It -> WAS. You / We / They -> WERE. Zawsze z końcówką -ing."
  },
  {
    id: "past_s_vs_c",
    name: "Past Simple vs Continuous",
    subtitle: "Kontrast: tło vs nagłe przerwanie",
    isVs: true,
    icon: "ArrowLeftRight",
    vsLeft: {
      title: "Past Simple (Krótkie / Zakończone)",
      form: "V2 (-ed / II kolumna)  •  didn't + V1  •  Did + V1",
      when: "Nagłe zdarzenie, które przerwało dłuższą czynność (często po 'when'), lub kolejne czynności następujące jedna po drugiej.",
      keywords: ["when", "yesterday", "suddenly", "then", "last night"]
    },
    vsRight: {
      title: "Past Continuous (Długie tło)",
      form: "was / were + V-ing",
      when: "Dłuższa czynność trwająca w tle w określonym momencie w przeszłości lub dwie czynności równoległe (często po 'while').",
      keywords: ["while", "as", "at 8 pm yesterday", "all day"]
    },
    traps: "Schemat klasyczny: 'I was walking (tło) when it started (przerwanie) to rain.' Czasowniki statyczne (know, want) zostają w Past Simple!"
  },
  {
    id: "present_perfect",
    name: "Present Perfect",
    subtitle: "Doświadczenia i skutki teraz",
    isVs: false,
    icon: "Sparkles",
    pos: "Osoba + have / has + V3 (III kolumna)",
    neg: "Osoba + haven't / hasn't + V3",
    ques: "Have / Has + Osoba + V3?",
    keywords: ["already", "just", "yet", "ever", "never", "since", "for"],
    traps: "Uważaj na różnicę między V2 a V3 (went -> gone, saw -> seen) oraz for (okres) vs since (punkt w czasie)."
  },
  {
    id: "past_perfect",
    name: "Past Perfect",
    subtitle: "Zaprzeszły — przed innym zdarzeniem",
    isVs: false,
    icon: "Compass",
    pos: "Osoba + had + V3 (III kolumna)",
    neg: "Osoba + hadn't + V3",
    ques: "Had + Osoba + V3?",
    keywords: ["before", "after", "by the time", "already", "never"],
    traps: "Past Perfect (had + V3) opisuje czynność wcześniejszą niż inne wydarzenie w Past Simple (np. 'Before he arrived, I had finished')."
  },
  {
    id: "future_simple",
    name: "Future Simple — will",
    subtitle: "Decyzje spontaniczne, prognozy",
    isVs: false,
    icon: "Zap",
    pos: "Osoba + will ('ll) + V1",
    neg: "Osoba + won't + V1",
    ques: "Will + Osoba + V1?",
    keywords: ["tomorrow", "next week", "I think", "probably", "soon"],
    traps: "Po 'will' i 'won't' ZAWSZE stawiamy bezokolicznik bez 'to' (will go, NIE will to go)."
  },
  {
    id: "going_to",
    name: "Be going to",
    subtitle: "Plany i zamiary",
    isVs: false,
    icon: "Target",
    pos: "Osoba + am / is / are + going to + V1",
    neg: "Osoba + am not / isn't / aren't + going to + V1",
    ques: "Am / Is / Are + Osoba + going to + V1?",
    keywords: ["tonight", "this weekend", "next summer", "plan", "intend"],
    traps: "Nie zapominaj o czasowniku 'be' (am/is/are) przed 'going to' (He is going to buy, NIE He going to buy)."
  },
  {
    id: "can_could",
    name: "Can / Could",
    subtitle: "Umiejętności, prośby, możliwości",
    isVs: false,
    icon: "ShieldCheck",
    pos: "Osoba + can / could + V1",
    neg: "Osoba + can't / couldn't + V1",
    ques: "Can / Could + Osoba + V1?",
    keywords: ["umieć", "móc", "mógłbym", "uprzejma prośba"],
    traps: "Czasowniki modalne nie mają końcówki -s (He can, NIE He cans) i nie łączą się z 'to'."
  },
  {
    id: "must_have_to",
    name: "Must / Have to",
    subtitle: "Przymus, obowiązek, zakaz",
    isVs: false,
    icon: "AlertTriangle",
    pos: "Osoba + must + V1  |  have to / has to + V1",
    neg: "Osoba + mustn't + V1 (zakaz)  |  don't/doesn't have to + V1 (brak przymusu)",
    ques: "Do / Does + Osoba + have to + V1?",
    keywords: ["obowiązek", "zakaz", "przymus", "nie wolno", "nie trzeba"],
    traps: "'Mustn't' to ZAKAZ (nie wolno), a 'don't have to' oznacza brak konieczności (nie musisz)."
  },
  {
    id: "should",
    name: "Should",
    subtitle: "Rady i zalecenia",
    isVs: false,
    icon: "HelpCircle",
    pos: "Osoba + should + V1",
    neg: "Osoba + shouldn't + V1",
    ques: "Should + Osoba + V1?",
    keywords: ["powinien", "rada", "sugestia", "warto"],
    traps: "Po 'should' zawsze stawiamy sam bezokolicznik bez 'to' (should go, NIE should to go)."
  },
  {
    id: "have_got",
    name: "Have got",
    subtitle: "Posiadanie i cechy",
    isVs: false,
    icon: "CheckCircle2",
    pos: "Osoba + have got / has got + rzeczownik",
    neg: "Osoba + haven't got / hasn't got + rzeczownik",
    ques: "Have / Has + Osoba + got + rzeczownik?",
    keywords: ["posiadać", "mieć", "I've got", "She's got"],
    traps: "Nie używamy 'do/does' w pytaniach z have got! Poprawnie: 'Have you got...?' (NIE 'Do you have got...?')."
  },
  {
    id: "would_like_to",
    name: "Would like to",
    subtitle: "Uprzejme pragnienia i propozycje",
    isVs: false,
    icon: "Sparkles",
    pos: "Osoba + would like to ('d like to) + V1",
    neg: "Osoba + wouldn't like to + V1",
    ques: "Would + Osoba + like to + V1?",
    keywords: ["chciałbym", "uprzejma propozycja", "marzenie"],
    traps: "Zawsze pamiętaj o 'to' przed czasownikiem: 'would like to go' (NIE 'would like go' ani 'would like going')."
  },
  {
    id: "conditionals",
    name: "Conditionals 0 & 1",
    subtitle: "Okresy warunkowe 0 i 1",
    isVs: false,
    icon: "ArrowLeftRight",
    pos: "0: If + Present Simple, Present Simple  |  1: If + Present Simple, will + V1",
    neg: "0: If + don't/doesn't..., don't/doesn't...  |  1: If + Present Simple, won't + V1",
    ques: "1: If + Present Simple, will + Osoba + V1?",
    keywords: ["if", "unless", "when", "fakty (0)", "realna przyszłość (1)"],
    traps: "Po 'if' NIE używamy 'will'! Poprawnie: 'If it rains, I will stay' (NIE 'If it will rain...')."
  },
  {
    id: "passive",
    name: "Passive Voice",
    subtitle: "Strona bierna: Present & Past",
    isVs: false,
    icon: "Layers",
    pos: "Present: am/is/are + V3  |  Past: was/were + V3",
    neg: "Present: isn't/aren't + V3  |  Past: wasn't/weren't + V3",
    ques: "Is/Are + Podmiot + V3?  |  Was/Were + Podmiot + V3?",
    keywords: ["every day (Present)", "yesterday (Past)", "by..."],
    traps: "Strona bierna ZAWSZE wymaga czasownika 'be' (is/are/was/were) + III formy (V3)!"
  },
  {
    id: "mix",
    name: "Mega Mix",
    subtitle: "Wszystkie struktury razem",
    isVs: false,
    icon: "Shuffle",
    pos: "Wszystkie 17 struktur gramatycznych w jednym zestawie",
    neg: "Mieszanka operatorów: don't, didn't, hadn't, haven't, isn't, can't, won't...",
    ques: "Szybkie przełączanie kontekstów, czasów, kontrastów VS i stron",
    keywords: ["wszystkie czasy", "kontrasty VS", "modalne", "strona bierna"],
    traps: "Zwracaj uwagę na tag struktury przy każdym zadaniu — to najlepszy trening płynności!"
  }
];

export const CONCRETE_IDS = GRAMMAR_STRUCTURES.filter(g => g.id !== "mix").map(g => g.id);
export const structById = id => GRAMMAR_STRUCTURES.find(g => g.id === id) || GRAMMAR_STRUCTURES[0];
