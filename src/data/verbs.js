// 100 podstawowych czasowników. stative = nie łączy się z -ing, mixed = zależy od znaczenia
export const VERBS_DATA = [
  { id: 1, v1: "be", sForm: "is", ing: "being", v2: "was", v3: "been", pl: "być", objEn: "happy", objPl: "szczęśliwy/a", irregular: true, stative: true },
  { id: 2, v1: "have", sForm: "has", ing: "having", v2: "had", v3: "had", pl: "mieć / jeść (posiłek)", objEn: "breakfast", objPl: "śniadanie", irregular: true, stative: false, mixed: true },
  { id: 3, v1: "do", sForm: "does", ing: "doing", v2: "did", v3: "done", pl: "robić", objEn: "homework", objPl: "pracę domową", irregular: true, stative: false },
  { id: 4, v1: "say", sForm: "says", ing: "saying", v2: "said", v3: "said", pl: "powiedzieć", objEn: "hello", objPl: "„cześć”", irregular: true, stative: false },
  { id: 5, v1: "go", sForm: "goes", ing: "going", v2: "went", v3: "gone", pl: "iść / jechać", objEn: "to work", objPl: "do pracy", irregular: true, stative: false },
  { id: 6, v1: "get", sForm: "gets", ing: "getting", v2: "got", v3: "got", pl: "dostać", objEn: "a message", objPl: "wiadomość", irregular: true, stative: false },
  { id: 7, v1: "make", sForm: "makes", ing: "making", v2: "made", v3: "made", pl: "robić / tworzyć", objEn: "coffee", objPl: "kawę", irregular: true, stative: false },
  { id: 8, v1: "know", sForm: "knows", ing: "knowing", v2: "knew", v3: "known", pl: "wiedzieć / znać", objEn: "the answer", objPl: "odpowiedź", irregular: true, stative: true },
  { id: 9, v1: "think", sForm: "thinks", ing: "thinking", v2: "thought", v3: "thought", pl: "myśleć / uważać", objEn: "about the future", objPl: "o przyszłości", irregular: true, stative: false, mixed: true },
  { id: 10, v1: "take", sForm: "takes", ing: "taking", v2: "took", v3: "taken", pl: "brać / robić", objEn: "a photo", objPl: "zdjęcie", irregular: true, stative: false },
  { id: 11, v1: "see", sForm: "sees", ing: "seeing", v2: "saw", v3: "seen", pl: "widzieć", objEn: "a rainbow", objPl: "tęczę", irregular: true, stative: true },
  { id: 12, v1: "come", sForm: "comes", ing: "coming", v2: "came", v3: "come", pl: "przychodzić", objEn: "home early", objPl: "wcześnie do domu", irregular: true, stative: false },
  { id: 13, v1: "want", sForm: "wants", ing: "wanting", v2: "wanted", v3: "wanted", pl: "chcieć", objEn: "a new laptop", objPl: "nowy laptop", irregular: false, stative: true },
  { id: 14, v1: "look", sForm: "looks", ing: "looking", v2: "looked", v3: "looked", pl: "patrzeć", objEn: "at the sky", objPl: "w niebo", irregular: false, stative: false },
  { id: 15, v1: "use", sForm: "uses", ing: "using", v2: "used", v3: "used", pl: "używać", objEn: "a computer", objPl: "komputera", irregular: false, stative: false },
  { id: 16, v1: "find", sForm: "finds", ing: "finding", v2: "found", v3: "found", pl: "znaleźć", objEn: "the keys", objPl: "klucze", irregular: true, stative: false },
  { id: 17, v1: "give", sForm: "gives", ing: "giving", v2: "gave", v3: "given", pl: "dać", objEn: "a gift", objPl: "prezent", irregular: true, stative: false },
  { id: 18, v1: "tell", sForm: "tells", ing: "telling", v2: "told", v3: "told", pl: "opowiedzieć", objEn: "a story", objPl: "historię", irregular: true, stative: false },
  { id: 19, v1: "work", sForm: "works", ing: "working", v2: "worked", v3: "worked", pl: "pracować", objEn: "in an office", objPl: "w biurze", irregular: false, stative: false },
  { id: 20, v1: "call", sForm: "calls", ing: "calling", v2: "called", v3: "called", pl: "dzwonić", objEn: "a friend", objPl: "do przyjaciela", irregular: false, stative: false },
  { id: 21, v1: "try", sForm: "tries", ing: "trying", v2: "tried", v3: "tried", pl: "próbować", objEn: "a new recipe", objPl: "nowego przepisu", irregular: false, stative: false },
  { id: 22, v1: "ask", sForm: "asks", ing: "asking", v2: "asked", v3: "asked", pl: "pytać", objEn: "a question", objPl: "o coś", irregular: false, stative: false },
  { id: 23, v1: "need", sForm: "needs", ing: "needing", v2: "needed", v3: "needed", pl: "potrzebować", objEn: "help", objPl: "pomocy", irregular: false, stative: true },
  { id: 24, v1: "feel", sForm: "feels", ing: "feeling", v2: "felt", v3: "felt", pl: "czuć się", objEn: "much better", objPl: "znacznie lepiej", irregular: true, stative: false },
  { id: 25, v1: "become", sForm: "becomes", ing: "becoming", v2: "became", v3: "become", pl: "zostać", objEn: "a doctor", objPl: "lekarzem", irregular: true, stative: false },
  { id: 26, v1: "leave", sForm: "leaves", ing: "leaving", v2: "left", v3: "left", pl: "wyjść / opuścić", objEn: "the house", objPl: "dom", irregular: true, stative: false },
  { id: 27, v1: "put", sForm: "puts", ing: "putting", v2: "put", v3: "put", pl: "położyć", objEn: "the book here", objPl: "książkę tutaj", irregular: true, stative: false },
  { id: 28, v1: "mean", sForm: "means", ing: "meaning", v2: "meant", v3: "meant", pl: "znaczyć", objEn: "the same thing", objPl: "to samo", irregular: true, stative: true },
  { id: 29, v1: "keep", sForm: "keeps", ing: "keeping", v2: "kept", v3: "kept", pl: "dotrzymywać", objEn: "a secret", objPl: "tajemnicy", irregular: true, stative: false },
  { id: 30, v1: "let", sForm: "lets", ing: "letting", v2: "let", v3: "let", pl: "pozwolić", objEn: "the dog out", objPl: "psu wyjść", irregular: true, stative: false },
  { id: 31, v1: "begin", sForm: "begins", ing: "beginning", v2: "began", v3: "begun", pl: "zaczynać", objEn: "the lesson", objPl: "lekcję", irregular: true, stative: false },
  { id: 32, v1: "seem", sForm: "seems", ing: "seeming", v2: "seemed", v3: "seemed", pl: "wydawać się", objEn: "very tired", objPl: "bardzo zmęczony/a", irregular: false, stative: true },
  { id: 33, v1: "help", sForm: "helps", ing: "helping", v2: "helped", v3: "helped", pl: "pomagać", objEn: "my parents", objPl: "rodzicom", irregular: false, stative: false },
  { id: 34, v1: "talk", sForm: "talks", ing: "talking", v2: "talked", v3: "talked", pl: "rozmawiać", objEn: "to the teacher", objPl: "z nauczycielem", irregular: false, stative: false },
  { id: 35, v1: "turn", sForm: "turns", ing: "turning", v2: "turned", v3: "turned", pl: "skręcić", objEn: "left here", objPl: "tutaj w lewo", irregular: false, stative: false },
  { id: 36, v1: "start", sForm: "starts", ing: "starting", v2: "started", v3: "started", pl: "rozpocząć", objEn: "a new project", objPl: "nowy projekt", irregular: false, stative: false },
  { id: 37, v1: "show", sForm: "shows", ing: "showing", v2: "showed", v3: "shown", pl: "pokazać", objEn: "the way", objPl: "drogę", irregular: true, stative: false },
  { id: 38, v1: "hear", sForm: "hears", ing: "hearing", v2: "heard", v3: "heard", pl: "słyszeć", objEn: "a strange noise", objPl: "dziwny dźwięk", irregular: true, stative: true },
  { id: 39, v1: "play", sForm: "plays", ing: "playing", v2: "played", v3: "played", pl: "grać", objEn: "tennis", objPl: "w tenisa", irregular: false, stative: false },
  { id: 40, v1: "run", sForm: "runs", ing: "running", v2: "ran", v3: "run", pl: "biegać", objEn: "in the park", objPl: "w parku", irregular: true, stative: false },
  { id: 41, v1: "move", sForm: "moves", ing: "moving", v2: "moved", v3: "moved", pl: "przeprowadzić się", objEn: "to London", objPl: "do Londynu", irregular: false, stative: false },
  { id: 42, v1: "like", sForm: "likes", ing: "liking", v2: "liked", v3: "liked", pl: "lubić", objEn: "Italian food", objPl: "włoskie jedzenie", irregular: false, stative: true },
  { id: 43, v1: "live", sForm: "lives", ing: "living", v2: "lived", v3: "lived", pl: "mieszkać", objEn: "in Poland", objPl: "w Polsce", irregular: false, stative: false },
  { id: 44, v1: "believe", sForm: "believes", ing: "believing", v2: "believed", v3: "believed", pl: "wierzyć", objEn: "in magic", objPl: "w magię", irregular: false, stative: true },
  { id: 45, v1: "hold", sForm: "holds", ing: "holding", v2: "held", v3: "held", pl: "trzymać", objEn: "the umbrella", objPl: "parasol", irregular: true, stative: false },
  { id: 46, v1: "bring", sForm: "brings", ing: "bringing", v2: "brought", v3: "brought", pl: "przynieść", objEn: "snacks", objPl: "przekąski", irregular: true, stative: false },
  { id: 47, v1: "happen", sForm: "happens", ing: "happening", v2: "happened", v3: "happened", pl: "zdarzyć się", objEn: "very often", objPl: "bardzo często", irregular: false, stative: false },
  { id: 48, v1: "write", sForm: "writes", ing: "writing", v2: "wrote", v3: "written", pl: "pisać", objEn: "an email", objPl: "e-maila", irregular: true, stative: false },
  { id: 49, v1: "provide", sForm: "provides", ing: "providing", v2: "provided", v3: "provided", pl: "zapewniać", objEn: "useful info", objPl: "przydatne informacje", irregular: false, stative: false },
  { id: 50, v1: "sit", sForm: "sits", ing: "sitting", v2: "sat", v3: "sat", pl: "siedzieć", objEn: "on the sofa", objPl: "na kanapie", irregular: true, stative: false },
  { id: 51, v1: "stand", sForm: "stands", ing: "standing", v2: "stood", v3: "stood", pl: "stać", objEn: "near the door", objPl: "obok drzwi", irregular: true, stative: false },
  { id: 52, v1: "lose", sForm: "loses", ing: "losing", v2: "lost", v3: "lost", pl: "przegrać / zgubić", objEn: "the game", objPl: "grę", irregular: true, stative: false },
  { id: 53, v1: "pay", sForm: "pays", ing: "paying", v2: "paid", v3: "paid", pl: "płacić", objEn: "the bill", objPl: "rachunek", irregular: true, stative: false },
  { id: 54, v1: "meet", sForm: "meets", ing: "meeting", v2: "met", v3: "met", pl: "spotkać", objEn: "new people", objPl: "nowych ludzi", irregular: true, stative: false },
  { id: 55, v1: "include", sForm: "includes", ing: "including", v2: "included", v3: "included", pl: "zawierać", objEn: "breakfast", objPl: "śniadanie", irregular: false, stative: true },
  { id: 56, v1: "continue", sForm: "continues", ing: "continuing", v2: "continued", v3: "continued", pl: "kontynuować", objEn: "the journey", objPl: "podróż", irregular: false, stative: false },
  { id: 57, v1: "set", sForm: "sets", ing: "setting", v2: "set", v3: "set", pl: "ustawić", objEn: "the alarm", objPl: "budzik", irregular: true, stative: false },
  { id: 58, v1: "learn", sForm: "learns", ing: "learning", v2: "learned", v3: "learned", pl: "uczyć się", objEn: "English", objPl: "angielskiego", irregular: false, stative: false },
  { id: 59, v1: "change", sForm: "changes", ing: "changing", v2: "changed", v3: "changed", pl: "zmienić", objEn: "the password", objPl: "hasło", irregular: false, stative: false },
  { id: 60, v1: "lead", sForm: "leads", ing: "leading", v2: "led", v3: "led", pl: "prowadzić", objEn: "the team", objPl: "zespół", irregular: true, stative: false },
  { id: 61, v1: "understand", sForm: "understands", ing: "understanding", v2: "understood", v3: "understood", pl: "rozumieć", objEn: "the rules", objPl: "zasady", irregular: true, stative: true },
  { id: 62, v1: "watch", sForm: "watches", ing: "watching", v2: "watched", v3: "watched", pl: "oglądać", objEn: "TV", objPl: "telewizję", irregular: false, stative: false },
  { id: 63, v1: "follow", sForm: "follows", ing: "following", v2: "followed", v3: "followed", pl: "przestrzegać", objEn: "the instructions", objPl: "instrukcji", irregular: false, stative: false },
  { id: 64, v1: "stop", sForm: "stops", ing: "stopping", v2: "stopped", v3: "stopped", pl: "zatrzymać", objEn: "the car", objPl: "samochód", irregular: false, stative: false },
  { id: 65, v1: "create", sForm: "creates", ing: "creating", v2: "created", v3: "created", pl: "tworzyć", objEn: "a website", objPl: "stronę www", irregular: false, stative: false },
  { id: 66, v1: "speak", sForm: "speaks", ing: "speaking", v2: "spoke", v3: "spoken", pl: "mówić", objEn: "Spanish", objPl: "po hiszpańsku", irregular: true, stative: false },
  { id: 67, v1: "read", sForm: "reads", ing: "reading", v2: "read", v3: "read", pl: "czytać", objEn: "a book", objPl: "książkę", irregular: true, stative: false },
  { id: 68, v1: "allow", sForm: "allows", ing: "allowing", v2: "allowed", v3: "allowed", pl: "pozwalać", objEn: "pets inside", objPl: "na obecność zwierząt", irregular: false, stative: false },
  { id: 69, v1: "add", sForm: "adds", ing: "adding", v2: "added", v3: "added", pl: "dodać", objEn: "sugar", objPl: "cukier", irregular: false, stative: false },
  { id: 70, v1: "spend", sForm: "spends", ing: "spending", v2: "spent", v3: "spent", pl: "spędzać", objEn: "time outside", objPl: "czas na dworze", irregular: true, stative: false },
  { id: 71, v1: "grow", sForm: "grows", ing: "growing", v2: "grew", v3: "grown", pl: "uprawiać", objEn: "fresh herbs", objPl: "świeże zioła", irregular: true, stative: false },
  { id: 72, v1: "open", sForm: "opens", ing: "opening", v2: "opened", v3: "opened", pl: "otworzyć", objEn: "the window", objPl: "okno", irregular: false, stative: false },
  { id: 73, v1: "walk", sForm: "walks", ing: "walking", v2: "walked", v3: "walked", pl: "iść pieszo", objEn: "to school", objPl: "do szkoły", irregular: false, stative: false },
  { id: 74, v1: "win", sForm: "wins", ing: "winning", v2: "won", v3: "won", pl: "wygrać", objEn: "the prize", objPl: "nagrodę", irregular: true, stative: false },
  { id: 75, v1: "offer", sForm: "offers", ing: "offering", v2: "offered", v3: "offered", pl: "zaoferować", objEn: "a cup of tea", objPl: "filiżankę herbaty", irregular: false, stative: false },
  { id: 76, v1: "remember", sForm: "remembers", ing: "remembering", v2: "remembered", v3: "remembered", pl: "pamiętać", objEn: "your name", objPl: "twoje imię", irregular: false, stative: true },
  { id: 77, v1: "love", sForm: "loves", ing: "loving", v2: "loved", v3: "loved", pl: "uwielbiać", objEn: "good music", objPl: "dobrą muzykę", irregular: false, stative: true },
  { id: 78, v1: "consider", sForm: "considers", ing: "considering", v2: "considered", v3: "considered", pl: "rozważać", objEn: "this option", objPl: "tę opcję", irregular: false, stative: false },
  { id: 79, v1: "appear", sForm: "appears", ing: "appearing", v2: "appeared", v3: "appeared", pl: "pojawić się", objEn: "on stage", objPl: "na scenie", irregular: false, stative: false },
  { id: 80, v1: "buy", sForm: "buys", ing: "buying", v2: "bought", v3: "bought", pl: "kupić", objEn: "fresh bread", objPl: "świeży chleb", irregular: true, stative: false },
  { id: 81, v1: "wait", sForm: "waits", ing: "waiting", v2: "waited", v3: "waited", pl: "czekać", objEn: "for the bus", objPl: "na autobus", irregular: false, stative: false },
  { id: 82, v1: "serve", sForm: "serves", ing: "serving", v2: "served", v3: "served", pl: "podawać", objEn: "dinner early", objPl: "wcześnie kolację", irregular: false, stative: false },
  { id: 83, v1: "die", sForm: "dies", ing: "dying", v2: "died", v3: "died", pl: "rozładować się", objEn: "quickly", objPl: "szybko", irregular: false, stative: false },
  { id: 84, v1: "send", sForm: "sends", ing: "sending", v2: "sent", v3: "sent", pl: "wysłać", objEn: "a letter", objPl: "list", irregular: true, stative: false },
  { id: 85, v1: "expect", sForm: "expects", ing: "expecting", v2: "expected", v3: "expected", pl: "oczekiwać", objEn: "good news", objPl: "dobrych wieści", irregular: false, stative: false, mixed: true },
  { id: 86, v1: "build", sForm: "builds", ing: "building", v2: "built", v3: "built", pl: "budować", objEn: "a house", objPl: "dom", irregular: true, stative: false },
  { id: 87, v1: "stay", sForm: "stays", ing: "staying", v2: "stayed", v3: "stayed", pl: "zostać / zatrzymać się", objEn: "at a hotel", objPl: "w hotelu", irregular: false, stative: false },
  { id: 88, v1: "fall", sForm: "falls", ing: "falling", v2: "fell", v3: "fallen", pl: "zasnąć / spaść", objEn: "asleep fast", objPl: "szybko", irregular: true, stative: false },
  { id: 89, v1: "cut", sForm: "cuts", ing: "cutting", v2: "cut", v3: "cut", pl: "ciąć / kroić", objEn: "the paper", objPl: "papier", irregular: true, stative: false },
  { id: 90, v1: "reach", sForm: "reaches", ing: "reaching", v2: "reached", v3: "reached", pl: "dotrzeć", objEn: "the top", objPl: "na szczyt", irregular: false, stative: false },
  { id: 91, v1: "kill", sForm: "kills", ing: "killing", v2: "killed", v3: "killed", pl: "zabijać", objEn: "time", objPl: "czas", irregular: false, stative: false },
  { id: 92, v1: "remain", sForm: "remains", ing: "remaining", v2: "remained", v3: "remained", pl: "pozostać", objEn: "calm", objPl: "spokojnym", irregular: false, stative: true },
  { id: 93, v1: "suggest", sForm: "suggests", ing: "suggesting", v2: "suggested", v3: "suggested", pl: "sugerować", objEn: "a new plan", objPl: "nowy plan", irregular: false, stative: false },
  { id: 94, v1: "raise", sForm: "raises", ing: "raising", v2: "raised", v3: "raised", pl: "podnosić / wychowywać", objEn: "the flag", objPl: "flagę", irregular: false, stative: false },
  { id: 95, v1: "pass", sForm: "passes", ing: "passing", v2: "passed", v3: "passed", pl: "zdać / mijać", objEn: "the exam", objPl: "egzamin", irregular: false, stative: false },
  { id: 96, v1: "sell", sForm: "sells", ing: "selling", v2: "sold", v3: "sold", pl: "sprzedawać", objEn: "old books", objPl: "stare książki", irregular: true, stative: false },
  { id: 97, v1: "require", sForm: "requires", ing: "requiring", v2: "required", v3: "required", pl: "wymagać", objEn: "more time", objPl: "więcej czasu", irregular: false, stative: true },
  { id: 98, v1: "report", sForm: "reports", ing: "reporting", v2: "reported", v3: "reported", pl: "zgłaszać / relacjonować", objEn: "the problem", objPl: "problem", irregular: false, stative: false },
  { id: 99, v1: "decide", sForm: "decides", ing: "deciding", v2: "decided", v3: "decided", pl: "zdecydować", objEn: "very quickly", objPl: "bardzo szybko", irregular: false, stative: false },
  { id: 100, v1: "pull", sForm: "pulls", ing: "pulling", v2: "pulled", v3: "pulled", pl: "ciągnąć", objEn: "the door", objPl: "drzwi", irregular: false, stative: false }
];

export const HAVE_GOT_OBJECTS = [
  { en: "a new car", pl: "nowy samochód" },
  { en: "two sisters", pl: "dwie siostry" },
  { en: "blue eyes", pl: "niebieskie oczy" },
  { en: "a headache", pl: "ból głowy" },
  { en: "enough time", pl: "wystarczająco czasu" },
  { en: "a good idea", pl: "dobry pomysł" },
  { en: "a big dog", pl: "dużego psa" },
  { en: "a laptop", pl: "laptopa" },
  { en: "the tickets", pl: "bilety" },
  { en: "a question", pl: "pytanie" },
  { en: "free time", pl: "wolny czas" },
  { en: "a flat in Warsaw", pl: "mieszkanie w Warszawie" }
];

export const PASSIVE_TEMPLATES = [
  { subjEn: "The email", subjPl: "E-mail", plural: false, v1: "write", v3: "written", plPart: "pisany / napisany" },
  { subjEn: "The emails", subjPl: "E-maile", plural: true, v1: "send", v3: "sent", plPart: "wysyłane / wysłane" },
  { subjEn: "Coffee", subjPl: "Kawa", plural: false, v1: "make", v3: "made", plPart: "robiona / zrobiona" },
  { subjEn: "The house", subjPl: "Dom", plural: false, v1: "build", v3: "built", plPart: "budowany / zbudowany" },
  { subjEn: "The windows", subjPl: "Okna", plural: true, v1: "open", v3: "opened", plPart: "otwierane / otwarte" },
  { subjEn: "The rules", subjPl: "Zasady", plural: true, v1: "follow", v3: "followed", plPart: "przestrzegane" },
  { subjEn: "Dinner", subjPl: "Kolacja", plural: false, v1: "serve", v3: "served", plPart: "podawana / podana" },
  { subjEn: "The car", subjPl: "Samochód", plural: false, v1: "stop", v3: "stopped", plPart: "zatrzymywany / zatrzymany" },
  { subjEn: "The keys", subjPl: "Klucze", plural: true, v1: "find", v3: "found", plPart: "znajdowane / znalezione" },
  { subjEn: "A photo", subjPl: "Zdjęcie", plural: false, v1: "take", v3: "taken", plPart: "robione / zrobione" },
  { subjEn: "The bill", subjPl: "Rachunek", plural: false, v1: "pay", v3: "paid", plPart: "płacony / zapłacony" },
  { subjEn: "English", subjPl: "Angielski", plural: false, v1: "speak", v3: "spoken", plPart: "używany (mówiony)" },
  { subjEn: "The books", subjPl: "Książki", plural: true, v1: "read", v3: "read", plPart: "czytane / przeczytane" },
  { subjEn: "The password", subjPl: "Hasło", plural: false, v1: "change", v3: "changed", plPart: "zmieniane / zmienione" },
  { subjEn: "The website", subjPl: "Strona www", plural: false, v1: "create", v3: "created", plPart: "tworzona / stworzona" },
  { subjEn: "Fresh bread", subjPl: "Świeży chleb", plural: false, v1: "buy", v3: "bought", plPart: "kupowany / kupiony" }
];

export const CONDITIONAL_CLAUSES = [
  { condEn: "it rains", condPl: "będzie padać", zeroCondEn: "you work hard", zeroCondPl: "ciężko pracujesz" },
  { condEn: "I have time", condPl: "będę mieć czas", zeroCondEn: "you study every day", zeroCondPl: "uczysz się codziennie" },
  { condEn: "she calls me", condPl: "ona zadzwoni", zeroCondEn: "people exercise", zeroCondPl: "ludzie ćwiczą" },
  { condEn: "we hurry up", condPl: "pośpieszymy się", zeroCondEn: "you sleep well", zeroCondPl: "dobrze śpisz" },
  { condEn: "he asks for help", condPl: "on poprosi o pomoc", zeroCondEn: "it gets cold", zeroCondPl: "robi się zimno" }
];

// Kontrastowe pary dla zakładek VS
export const PS_PC_CONTRAST_PAIRS = [
  {
    subEn: "He", subPl: "On", isThird: true, be: "is",
    habitEn: "usually works from home", habitPl: "zazwyczaj pracuje z domu",
    nowEn: "is working in the office", nowPl: "pracuje w biurze",
    habitV: "work", nowV: "work"
  },
  {
    subEn: "She", subPl: "Ona", isThird: true, be: "is",
    habitEn: "usually reads books", habitPl: "zazwyczaj czyta książki",
    nowEn: "is writing an email", nowPl: "pisze e-maila",
    habitV: "read", nowV: "write"
  },
  {
    subEn: "I", subPl: "Ja", isThird: false, be: "am",
    habitEn: "usually walk to work", habitPl: "zazwyczaj chodzę pieszo do pracy",
    nowEn: "am taking the bus", nowPl: "jadę autobusem",
    habitV: "walk", nowV: "take"
  },
  {
    subEn: "They", subPl: "Oni", isThird: false, be: "are",
    habitEn: "often play tennis", habitPl: "często grają w tenisa",
    nowEn: "are watching TV", nowPl: "oglądają telewizję",
    habitV: "play", nowV: "watch"
  },
  {
    subEn: "We", subPl: "My", isThird: false, be: "are",
    habitEn: "always buy fresh bread", habitPl: "zawsze kupujemy świeży chleb",
    nowEn: "are making coffee", nowPl: "robimy kawę",
    habitV: "buy", nowV: "make"
  },
  {
    subEn: "He", subPl: "On", isThird: true, be: "is",
    habitEn: "usually sells old books", habitPl: "zazwyczaj sprzedaje stare książki",
    nowEn: "is reading a book", nowPl: "czyta książkę",
    habitV: "sell", nowV: "read"
  }
];

export const PAST_VS_INTERRUPTIONS = [
  {
    bgV: { v1: "walk", ing: "walking" }, bgObj: "home",
    intEn: "it started to rain", intPl: "zaczęło padać",
    bgPl: "szedł/szła do domu"
  },
  {
    bgV: { v1: "make", ing: "making" }, bgObj: "coffee",
    intEn: "the phone rang", intPl: "zadzwonił telefon",
    bgPl: "robił/a kawę"
  },
  {
    bgV: { v1: "sit", ing: "sitting" }, bgObj: "on the sofa",
    intEn: "the alarm went off", intPl: "zadzwonił budzik",
    bgPl: "siedział/a na kanapie"
  },
  {
    bgV: { v1: "run", ing: "running" }, bgObj: "in the park",
    intEn: "she saw a friend", intPl: "zobaczyła przyjaciela",
    bgPl: "biegał/a w parku"
  },
  {
    bgV: { v1: "read", ing: "reading" }, bgObj: "a book",
    intEn: "he came home", intPl: "przyszedł do domu",
    bgPl: "czytał/a książkę"
  },
  {
    bgV: { v1: "watch", ing: "watching" }, bgObj: "TV",
    intEn: "the lights went out", intPl: "zgasło światło",
    bgPl: "oglądał/a telewizję"
  },
  {
    bgV: { v1: "learn", ing: "learning" }, bgObj: "English",
    intEn: "my friend called me", intPl: "zadzwonił mój przyjaciel",
    bgPl: "uczył/a się angielskiego"
  }
];

export const SUBJECTS = [
  { id: "I", en: "I", pl: "Ja", isThird: false, bePres: "am", bePast: "was", have: "have" },
  { id: "You", en: "You", pl: "Ty", isThird: false, bePres: "are", bePast: "were", have: "have" },
  { id: "He", en: "He", pl: "On", isThird: true, bePres: "is", bePast: "was", have: "has" },
  { id: "She", en: "She", pl: "Ona", isThird: true, bePres: "is", bePast: "was", have: "has" },
  { id: "We", en: "We", pl: "My", isThird: false, bePres: "are", bePast: "were", have: "have" },
  { id: "They", en: "They", pl: "Oni", isThird: false, bePres: "are", bePast: "were", have: "have" }
];

// Pełny zwrot po polsku tam, gdzie samo "pl + objPl" brzmiałoby źle
const CUES = {
  have: "jeść śniadanie", say: "mówić „cześć”", go: "iść do pracy", make: "robić kawę", know: "znać odpowiedź",
  think: "myśleć o przyszłości", take: "robić zdjęcie", ask: "zadać pytanie", leave: "wychodzić z domu",
  mean: "mieć na myśli to samo", let: "wypuścić psa", seem: "wydawać się bardzo zmęczonym",
  stay: "zatrzymać się w hotelu", lose: "przegrać grę", fall: "szybko zasnąć", cut: "ciąć papier",
  raise: "podnosić flagę", pass: "zdać egzamin", report: "zgłaszać problem", come: "przychodzić wcześnie do domu"
};
// Po przeczeniu dopełniacz: "nie znać odpowiedzi"
const NEG_CUES = {
  know: "nie znać odpowiedzi", see: "nie widzieć tęczy", want: "nie chcieć nowego laptopa", need: "nie potrzebować pomocy",
  mean: "nie mieć na myśli tego samego", seem: "nie wydawać się bardzo zmęczonym", hear: "nie słyszeć dziwnego dźwięku",
  understand: "nie rozumieć zasad", remember: "nie pamiętać twojego imienia"
};
// Dodatkowe poprawne formy w teście czasowników
const ALTS = { be: { v2: ["were", "was/were"] }, show: { v3: ["showed"] } };
for (const v of VERBS_DATA) {
  v.cue = CUES[v.v1] ?? `${v.pl} ${v.objPl}`;
  if (NEG_CUES[v.v1]) v.negCue = NEG_CUES[v.v1];
  if (ALTS[v.v1]) v.alt = ALTS[v.v1];
}

const without = (list, names) => list.filter(v => !names.includes(v.v1));
const only = names => VERBS_DATA.filter(v => names.includes(v.v1));

// Pule czasowników: każda struktura losuje tylko z tych, z którymi zdanie jest poprawne i ma sens
export const ACTION_VERBS = without(VERBS_DATA, ["be", "happen", "die", "include"]);
export const DYNAMIC_VERBS = ACTION_VERBS.filter(v => !v.stative);
export const HABIT_VERBS = without(ACTION_VERBS, ["become", "move", "reach", "pass", "build", "remain", "decide"]);
export const NOW_VERBS = without(DYNAMIC_VERBS, ["become", "find", "decide", "reach", "lose", "win", "appear", "let", "allow", "pass", "fall", "live", "grow"]);
export const MODAL_VERBS = without(ACTION_VERBS, ["seem", "mean", "require", "expect", "need", "want", "like", "love", "live"]);
export const EVENT_VERBS = only(["get", "see", "come", "find", "give", "tell", "call", "ask", "leave", "begin", "start", "hear", "bring", "lose", "stop", "open", "win", "send", "fall", "raise", "report", "pull", "suggest", "offer", "appear"]);
export const STATIVE_VERBS = only(["know", "see", "want", "need", "mean", "seem", "hear", "understand", "remember"]);
export const IRREGULAR_VERBS = VERBS_DATA.filter(v => v.irregular);
