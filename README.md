# OPR Quest AI Controller

Kontroler misji i przeciwników AI dla **Grimdark Future: Star Quest (v2.1.0)** oraz **Age of Fantasy: Quest (v2.1.1)** — jedno standalone narzędzie webowe z autozapisem w przeglądarce (`localStorage`).

## Funkcje
- **Dwa systemy w jednej aplikacji:** przełącznik `Star Quest (Sci-Fi)` / `AOF: Quest (Fantasy)` z auto-wykrywaniem z nagłówków ArmyForge (`[GFSQ]`/`[GFSQAI]` vs `[AOFQ]`/`[AOFQAI]`).
- **Import Drużyny Bohaterów i Kolekcji Wrogów z ArmyForge** + zapisywanie presetów w `localStorage`.
- **Campaign Builder v2.1.0:** losowanie Primary (1–6) i Secondary Objectives (1–6), Search Tokens (`D3+X`) z tabelą Hidden Treasure, automatyczne dobieranie fal `Sentries` i `Reinforcements` wyłącznie z wolnych modeli w kolekcji (zniszczone wracają do puli).
- **Kompaktowa mapa stołu 2×2:** Ćwiartki `Q1–Q4`, Narożniki `C1–C4`, Środek, klikalne Search Tokens, cele misji i punkty wejścia fal.
- **Inteligentna Karta Aktywacji AI (tryb hybrydowy):** aktywacja najbliższego wroga (oficjalne zasady) lub losowanie kolejnego AI (`🎲 Losuj następnego AI`), automatyczne zasięgi (`Fast`/`Slow`/`Immobile`/`Bad Weather`), porównanie Strzał vs Szarża, obsługa `Shaken` / `Tough(9+)`, `Caster`, broni `Limited` (checkbox) i aktualnego `AI Goal`.
- **Pełne karty Bohaterów:** licznik HP, Power, `Rest`, `Revive`, `Status Conditions`, klikalne `Consumables` i `Skills`.

## Uruchomienie i testy
```powershell
node --test tests/*.test.ts
node scripts/build.ts
```
Wygenerowany plik `index.html` działa całkowicie offline bez zewnętrznych zależności.
