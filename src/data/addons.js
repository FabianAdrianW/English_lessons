// Dodatki i słowa na każdym poziomie. Gdy dla czasu jest bank zdań (src/data/lessons), słowa bierzemy z banku.
export const ADDONS = [
  { id: "time", name: "Określenia czasu", words: { A1: ["now", "every day", "today", "before", "after"], A2: ["often", "at the weekend", "when", "until"], B1: ["as soon as", "from time to time", "at the same time", "in the end"], B2: ["in the meantime", "by then", "once", "from now on"] } },
  { id: "conj", name: "Spójniki", words: { A1: ["and", "but", "or", "because", "so"], A2: ["when", "before", "after", "while", "until"], B1: ["however", "although", "as soon as", "unless", "so that"], B2: ["despite", "whereas", "therefore", "as long as", "nevertheless"] } },
  { id: "modal", name: "Can, must, should, would like", words: { A1: ["can", "must", "would like"], A2: ["could", "have to", "should"], B1: ["might", "be able to", "used to"], B2: ["must have", "could have", "should have"] } },
  { id: "cons", name: "If, strona bierna, have got", words: { A1: ["have got"], A2: ["if", "passive"], B1: ["unless", "passive + by"], B2: ["if only", "have something done"] } },
  { id: "talk", name: "Naturalna rozmowa", words: { A1: ["Really?", "Of course", "Well", "Me too"], A2: ["Actually", "By the way", "Unfortunately", "I guess"], B1: ["I mean", "Anyway", "To be honest", "It depends"], B2: ["in other words", "speaking of", "apparently", "fair enough"] } },
  { id: "build", name: "Budowanie wypowiedzi", words: { A1: ["I think", "First"], A2: ["In my opinion", "For example", "First of all", "After that"], B1: ["The thing is", "If you ask me", "Another thing is", "In short"], B2: ["on the one hand", "the way I see it", "to cut a long story short", "all in all"] } },
  { id: "adj", name: "Przymiotniki i przeciwieństwa", words: { A1: ["big – small", "hot – cold", "new – old", "full – empty", "early – late"], A2: ["safe – dangerous", "brave – cowardly", "careful – careless", "noisy – peaceful", "bigger than", "the best"], B1: ["honest – dishonest", "rare – common", "tiny – huge", "as good as"], B2: ["vague – precise", "scarce – abundant", "far better than", "the sooner, the better"] } },
  { id: "prep", name: "Przyimki", words: { A1: ["in", "on", "at", "under", "next to"], A2: ["through", "across", "during", "since", "for"], B1: ["good at", "afraid of", "wait for", "depend on"], B2: ["result in", "capable of", "due to", "apart from"] } },
  { id: "adv", name: "Częstość, ilość, sposób", words: { A1: ["always", "never", "some", "any", "a lot of"], A2: ["much", "many", "a few", "quickly", "well"], B1: ["hardly ever", "too", "enough", "such a"], B2: ["barely", "rather", "hardly", "fairly"] } },
  { id: "func", name: "Zwroty z życia", words: { A1: ["Can I have…?", "Let's…", "How about…?"], A2: ["Could you…?", "Would you like…?", "Shall we…?"], B1: ["I'd rather…", "Would you mind…?", "I'm looking forward to…"], B2: ["I wish…", "You'd better…", "It's no use…"] } },
  { id: "phr", name: "Phrasal verbs", words: { A1: ["get up", "sit down", "turn on", "put on"], A2: ["look for", "pick up", "find out", "take off"], B1: ["give up", "run out of", "look after", "put off"], B2: ["come up with", "put up with", "turn out", "fall through"] } },
  { id: "idiom", name: "Kolokacje i idiomy", words: { A1: ["do homework", "make a cake", "have breakfast", "take a photo"], A2: ["make a mistake", "catch a cold", "have fun", "a piece of cake"], B1: ["make up your mind", "keep in touch", "under the weather"], B2: ["break the ice", "miss the boat", "on the same page"] } }
];
export const addonById = id => ADDONS.find(a => a.id === id);

// Grupy na ekranie „Ułóż lekcję”: [nazwa, [[id struktury, krótka nazwa, od poziomu]]]
export const TENSE_GROUPS = [
  ["Teraźniejsze", [["present_simple", "Present Simple", "A1"], ["present_continuous", "Present Continuous", "A1"], ["present_perfect", "Present Perfect", "A2"]]],
  ["Przeszłe", [["past_simple", "Past Simple", "A1"], ["past_continuous", "Past Continuous", "A2"], ["past_perfect", "Past Perfect", "B1"]]],
  ["Przyszłe", [["future_simple", "Future Simple", "A1"], ["going_to", "Be going to", "A1"]]],
  ["Modalne i zwroty", [["can_could", "Can / Could", "A1"], ["must_have_to", "Must / Have to", "A1"], ["should", "Should", "A2"], ["would_like_to", "Would like to", "A1"]]],
  ["Konstrukcje", [["have_got", "Have got", "A1"], ["conditionals", "Zdania z if", "A2"], ["passive", "Strona bierna", "A2"]]],
  ["Porównania", [["ps_vs_pc", "Present S. czy C.", "A1"], ["past_s_vs_c", "Past S. czy C.", "A2"], ["mix", "Mega Mix", "A1"]]]
];
export const TENSES = TENSE_GROUPS.flatMap(g => g[1].map(([id, name, from]) => ({ id, name, from, group: g[0] })));
export const isModalTense = id => TENSES.find(t => t.id === id)?.group === "Modalne i zwroty";

// Dodatki, które najlepiej pasują do czasu
export const FITS = {
  present_simple: ["adv", "prep"], present_continuous: ["prep", "conj"], present_perfect: ["prep", "adv"], past_simple: ["conj", "phr"],
  past_continuous: ["conj", "prep"], past_perfect: ["conj", "idiom"], future_simple: ["conj", "func"], going_to: ["conj", "phr"], can_could: ["adv", "func"],
  must_have_to: ["conj", "idiom"], should: ["conj", "adj"], would_like_to: ["func", "adj"], have_got: ["adj", "adv"], conditionals: ["conj", "idiom"],
  passive: ["prep", "adj"], ps_vs_pc: ["adv", "conj"], past_s_vs_c: ["conj", "phr"], mix: ["conj", "adj"]
};

// Przykład na podglądzie lekcji, ten sam zapis co w banku zdań
export const EXAMPLES = {
  present_simple: "My dad {drinks|drink} tea, [but] Mum {hates|hate} it.",
  present_continuous: "The baby {is sleeping|sleep}, [so] talk quietly.",
  present_perfect: "I {have lost|lose} my key, [so] I can't get in.",
  past_simple: "Everybody {laughed|laugh} [when] the dog {stole|steal} the sausage.",
  past_continuous: "I {was cooking|cook} [when] the lights went out.",
  past_perfect: "The film {had started|start} [before] we found our seats.",
  future_simple: "I{'ll wait|wait} here [until] you come back.",
  going_to: "We{'re going to paint|paint} the door [before] Grandma comes.",
  can_could: "She {can swim|swim}, [but] she's afraid of the sea.",
  must_have_to: "I {have to wait|wait} [because] the lift is broken.",
  should: "You {should sleep|sleep} more [before] an exam.",
  would_like_to: "I{'d like to try|try} the soup, [but] it's too hot.",
  have_got: "He{'s got|have} a big garden [and] three noisy geese.",
  conditionals: "[If] it {rains|rain}, we{'ll play|play} chess at home.",
  passive: "The cake {was eaten|eat} [before] the party started.",
  ps_vs_pc: "I usually {walk|walk}, [but] today I{'m taking|take} the bus.",
  past_s_vs_c: "I {was sleeping|sleep} [when] you {called|call}.",
  mix: "I {have met|meet} him, [but] I {forgot|forget} his name."
};

// Zwroty, które nie zależą od czasu: jeden bank na poziom (any_a1.txt…)
export const FREE = ["conj", "talk", "build"];
// Struktury, w których dodatek „If, strona bierna, have got” ćwiczyłby to samo co cała lekcja
export const isOwnTopic = (addon, structure) => (addon === "modal" && isModalTense(structure)) || (addon === "cons" && ["have_got", "conditionals", "passive"].includes(structure));
