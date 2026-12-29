# EngMaster 100

Zasady nauczania i układu ćwiczeń: [docs/BIBLE.md](docs/BIBLE.md).

Aplikacja do ćwiczenia angielskiego dla Polaków, poziomy A1–B2. Interfejs po polsku.

| Zakładka | Co robi |
| --- | --- |
| Lekcja | wybierasz poziom, czas i do 3 dodatków (określenia czasu, spójniki, modalne, if, strona bierna, have got, naturalna rozmowa, budowanie wypowiedzi, przeciwieństwa, przyimki, zwroty, phrasal verbs, idiomy…). Czas i każde słowo dostają listę 15 lub 25 losowanych zadań: twierdzenia, przeczenia, pytania, pułapki, z polskiego. Potem czytanka, czasowniki z czytanki, minuta mówienia i podsumowanie |
| Czytanki | 92 teksty przypisane do struktury i poziomu: tłumaczenie po dotknięciu, podświetlanie czasowników i spójników, luki, prawda/fałsz, pisanie, ćwiczenie czasowników z tekstu |
| Słownictwo | test i tabela 100 czasowników, 108 par przymiotników |
| Szybki arkusz | 18 struktur, losowane arkusze po 25 lub 30 zadań do ćwiczenia samych form |

Określenia czasu mają własny bank zdań w 8 czasach (na B2 działają słowa z B1), a porównania i Mega Mix biorą je z tych czasów. To samo dotyczy modalnych, if, strony biernej i have got. Spójniki, zwroty do rozmowy i budowanie wypowiedzi mają wspólny bank na poziom (`any_a1.txt`, `any_a2.txt`, `any_b1.txt`), który działa w każdym czasie. Pozostałe dodatki mają bank dla Past Simple (A1, A2, B1). Resztę zdań układa Claude w artefakcie i zapisuje na koncie.

## Dwa sposoby działania

- **Artefakt na claude.ai** (główny): Claude pisze nowe czytanki na podany temat, wyjaśnia błędy w arkuszu, poprawia teksty i czyta na głos. Postęp zapisuje się na koncie. Zapytania zużywają limit konta osoby, która korzysta.
- **Zwykła strona**: ten sam plik działa bez Claude. Przyciski AI się nie pokazują, czyta głos przeglądarki, a postęp zostaje w przeglądarce.

## Uruchomienie

```bash
npm install
npm run dev     # podgląd
npm test        # generator zadań, czytanki, przymiotniki
npm run build   # jeden plik dist/index.html
```

`dist/index.html` to cały artefakt. Wymaga funkcji `sample`, `tts`, `db` i `user`.

## Dodawanie treści

**Zdania do lekcji** – `src/data/lessons/<struktura>_<poziom>.txt`. Nowy plik sam pojawi się w aplikacji:

```
@ past_simple | A2

## tense
We {found|find} a frog. = Znaleźliśmy żabę.

## conj | when | kiedy, gdy
? Krótka zasada.
! Przykład {shown|show} [when] the block {opened|open}.
The dog {hid|hide} [when] the storm {started|start}. = Pies schował się, kiedy zaczęła się burza. ~ inna poprawna wersja
& The storm started. The dog hid.
~ When the storm started, the dog hid.
```

- `{forma|podpowiedź}` czas, `[słowo]` dodatek, `<got up|get up>` jedno i drugie naraz.
- `## dodatek | słowo | znaczenie`. Id dodatków są w `src/data/addons.js`. Słowo potrzebuje co najmniej 12 zdań: twierdzeń, przeczeń i pytań.
- `kwestia rozmówcy >> odpowiedź ucznia = tłumaczenie odpowiedzi` to zadanie w rozmowie.
- `x zdanie z błędem` pod zdaniem to gotowe zadanie „popraw błąd”.
- Strona bierna: `<is made|make (passive)>`, modalne złożone: `<will have to wait|have to + wait>`.
- `=` tłumaczenie, `~` inna poprawna odpowiedź, `&` zdania do połączenia w jedno.
- Luki, rozsypanka, tłumaczenie, wybór, „popraw błąd”, zamiana na przeczenie i pytanie powstają same z jednego zdania.

**Czasownik** – `src/data/verbs-extra.txt`: `bite bit bitten = gryźć`, regularne `bake = piec`.

**Czytanka** – `src/data/readings.txt`:

```
@ present_simple | A1 | Zwierzęta | Max the farm dog
Max {lives|live} on a small farm. The sheep {don't like|not like} him!
# farm=farma; sheep=owca
+ Max lives on a farm.
- Max likes the city.
> Napisz 3–5 zdań o swoim zwierzaku.
```

- Nagłówek: id struktury (z `src/data/grammar.js`), poziom, temat, tytuł.
- `{forma|podpowiedź}` daje podświetlenie i lukę. `{is reading|read|c}` ma drugi kolor (Continuous w zakładkach VS, `will` w okresach warunkowych).
- `#` słowniczek (nieregularną formę dopisz w nawiasie: `dig (dug)=kopać`), `+` zdanie prawdziwe, `-` fałszywe, `>` zadanie pisemne.

**Para przymiotników** – `src/data/adjectives.txt`:

```
A1|big|duży|small|mały|An elephant is big, but a mouse is ___.|little;large
```

Ostatnie pole to inne poprawne odpowiedzi: najpierw dla przeciwieństwa, po średniku dla pierwszego słowa.

Po zmianach uruchom `npm test`, który wykryje zepsute znaczniki i braki.

## Struktura

- `src/data` – treść
- `src/lib` – generator zadań, sprawdzanie odpowiedzi, zapis postępu, lektor, połączenie z Claude
- `src/components` – widoki
