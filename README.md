# EngMaster 100

Aplikacja do ćwiczenia angielskiego dla Polaków, poziomy A1–B2. Interfejs po polsku.

| Zakładka | Co robi |
| --- | --- |
| Zestawy | 18 struktur gramatycznych, losowane arkusze po 25 lub 30 zadań, ściągawki |
| Czytanki | 92 dłuższe teksty (A1 ok. 230 słów, B1 ok. 440) przypisane do struktury i poziomu: czytanie z tłumaczeniem słówek po dotknięciu, podświetlanie form, luki akapit po akapicie, prawda/fałsz, pisanie |
| Czasowniki | test i tabela 100 czasowników (V1, V2, V3, -ing) |
| Przymiotniki | 108 par przeciwieństw: test, łączenie w pary, lista |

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
