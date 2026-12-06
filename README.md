# Lista zadań (TODO)

Projekt zespołowy z laboratorium GitHub, przedmiot: Zarządzanie cyfrowym miejscem pracy.

## Opis

Prosta aplikacja webowa: lista zadań z dodawaniem, odhaczaniem, usuwaniem i filtrami. Działa w całości w przeglądarce, dane są zapisywane w `localStorage`. Projekt jest prototypem demonstracyjnym, a głównym celem laboratorium jest praca zespołowa w GitHubie (Issues, gałęzie, pull requesty, review).

## Zespół i role

| Osoba | Rola |
|---|---|
| Przemysław Papała | Leader Projektu |
| Damian Nowak | Deweloper Front-End / UI Designer |
| Rafał Siwy | Deweloper Back-End |
| Dawid Mędrecki | Tester / DevOps |

## Technologie

- HTML, CSS, JavaScript (bez frameworka, bez backendu i bazy danych)
- Dane: `localStorage` w przeglądarce
- CI: GitHub Actions

## Uruchomienie

```bash
git clone https://github.com/PrzemyslawPapala1992/zarzadzanie-cyfrowym-miejscem-pracy.git
cd zarzadzanie-cyfrowym-miejscem-pracy
```

Następnie otwórz plik `index.html` w przeglądarce. Nie jest potrzebna instalacja ani serwer.

## Struktura repozytorium

```
index.html        struktura strony
style.css         wygląd aplikacji
script.js         logika i zapis w localStorage
docs/             dokumentacja, projekt UI, testy
.github/          konfiguracja CI
```

## Zasady pracy

- Główna gałąź to `master`, nikt nie pushuje na nią bezpośrednio.
- Każde zadanie to Issue, każda zmiana to pull request z przeglądem drugiej osoby.
- Gałęzie nazywamy `rola/krotki-opis`, np. `front/formularz-logowania`.
- Commity piszemy po polsku, w trybie rozkazującym.
