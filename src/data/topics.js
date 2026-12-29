// Tematy do minuty mówienia: [pytanie po angielsku, po polsku]
const PRESENT = [
  ["What is a normal day like for you?", "Jak wygląda twój zwykły dzień?"], ["What do you do when it rains?", "Co robisz, kiedy pada?"], ["Who is the funniest person in your family?", "Kto jest najzabawniejszy w twojej rodzinie?"],
  ["What do you like and hate about school or work?", "Co lubisz, a czego nie znosisz w szkole albo pracy?"], ["What food do you love?", "Jakie jedzenie uwielbiasz?"], ["Describe your room.", "Opisz swój pokój."],
  ["Is it better to live in a town or in the country?", "Lepiej mieszkać w mieście czy na wsi?"], ["What do you do with your phone all day?", "Co robisz przez cały dzień z telefonem?"]
];
const NOW = [
  ["What is happening around you right now?", "Co się teraz dzieje wokół ciebie?"], ["You are on the phone in a crowded station. What can you see?", "Rozmawiasz przez telefon na zatłoczonym dworcu. Co widzisz?"], ["What are your family doing at the moment?", "Co robi teraz twoja rodzina?"],
  ["You are a sports commentator. Describe the match.", "Jesteś komentatorem sportowym. Opisz mecz."], ["What are you learning these days?", "Czego się ostatnio uczysz?"], ["Look out of the window. What are people doing?", "Wyjrzyj przez okno. Co robią ludzie?"]
];
const PAST = [
  ["What did you do last weekend?", "Co robiłeś w ostatni weekend?"], ["Tell a story about a trip that went wrong.", "Opowiedz o wyjeździe, który się nie udał."], ["What was your best birthday?", "Jakie były twoje najlepsze urodziny?"],
  ["Tell a story about an animal.", "Opowiedz historię o zwierzęciu."], ["When were you really scared?", "Kiedy naprawdę się bałeś?"], ["What was your first day at school like?", "Jaki był twój pierwszy dzień w szkole?"], ["Tell me about a film you saw.", "Opowiedz o filmie, który widziałeś."]
];
const STORY = [
  ["The lights went out. What were people doing?", "Zgasło światło. Co ludzie wtedy robili?"], ["You lost something important. Tell the story.", "Zgubiłeś coś ważnego. Opowiedz tę historię."], ["Something strange happened on the way home.", "W drodze do domu stało się coś dziwnego."],
  ["You were late for something important. Explain why.", "Spóźniłeś się na coś ważnego. Wyjaśnij dlaczego."], ["You were a witness. What did you see?", "Byłeś świadkiem. Co widziałeś?"]
];
const LIFE = [
  ["What interesting places have you been to?", "W jakich ciekawych miejscach byłeś?"], ["What have you done this week?", "Co zrobiłeś w tym tygodniu?"], ["What have you never tried, but want to?", "Czego nigdy nie próbowałeś, a chcesz?"],
  ["How has your town changed?", "Jak zmieniło się twoje miasto?"], ["What is the best thing you have ever eaten?", "Co najlepszego w życiu jadłeś?"]
];
const FUTURE = [
  ["What are your plans for the weekend?", "Jakie masz plany na weekend?"], ["Where will you be in ten years?", "Gdzie będziesz za dziesięć lat?"], ["You have won a million zlotys. What now?", "Wygrałeś milion złotych. Co teraz?"],
  ["Plan a trip for your friends.", "Zaplanuj wyjazd dla znajomych."], ["How will people live in 2100?", "Jak ludzie będą żyć w 2100 roku?"], ["You are organising a party. What is the plan?", "Organizujesz imprezę. Jaki jest plan?"]
];
const RULES = [
  ["What are the rules in your house?", "Jakie zasady obowiązują u ciebie w domu?"], ["Give advice to a new student at your school.", "Doradź nowemu uczniowi w twojej szkole."], ["What can you do well? What can't you do?", "Co umiesz robić dobrze, a czego nie umiesz?"],
  ["Your friend wants to buy a dog. Give advice.", "Znajomy chce kupić psa. Doradź mu."], ["You are the president for a day. What must change?", "Jesteś prezydentem przez jeden dzień. Co musi się zmienić?"]
];
export const TOPICS = {
  present_simple: PRESENT, have_got: PRESENT, passive: PRESENT, present_continuous: NOW, ps_vs_pc: [...PRESENT, ...NOW], past_simple: PAST, past_continuous: STORY, past_perfect: STORY, past_s_vs_c: [...PAST, ...STORY],
  present_perfect: LIFE, future_simple: FUTURE, going_to: FUTURE, conditionals: FUTURE, can_could: RULES, must_have_to: RULES, should: RULES, would_like_to: FUTURE, mix: [...PRESENT, ...PAST, ...FUTURE, ...LIFE]
};
