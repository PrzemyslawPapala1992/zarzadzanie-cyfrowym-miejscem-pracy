# Architektura aplikacji i model danych

Aplikacja to lista zadań działająca w całości w przeglądarce. Nie ma serwera ani bazy danych: dane są zapisywane w `localStorage`, a kopię można wyeksportować do pliku JSON i wczytać z powrotem.

## Pliki

| Plik | Rola |
|---|---|
| `index.html` | struktura strony: formularz, filtry, lista, stopka, przyciski eksportu i importu |
| `style.css` | wygląd (kolory w zmiennych CSS na początku pliku) |
| `script.js` | cała logika: dane, operacje na zadaniach, rysowanie widoku, obsługa zdarzeń |

## Model danych

Jedno zadanie to obiekt:

```json
{ "id": 1765036800000.123, "text": "Kupić mleko", "done": false }
```

| Pole | Typ | Zasady |
|---|---|---|
| `id` | liczba | unikalny identyfikator, tworzony z `Date.now() + Math.random()` |
| `text` | tekst | treść zadania, od 1 do 200 znaków, bez spacji na początku i końcu |
| `done` | wartość logiczna | `true`, gdy zadanie jest zrobione |

Stan aplikacji to tablica takich obiektów (`todos`) i aktualny filtr (`all`, `active` albo `done`).

### Zapis w localStorage

- Klucz: `todos`.
- Wartość: tablica zadań zapisana jako JSON, np. `[{"id":1,"text":"Kupić mleko","done":false}]`.
- Zapis następuje po każdej zmianie (dodanie, edycja, odhaczenie, usunięcie, import).

### Plik eksportu

```json
{
  "format": "lista-zadan",
  "version": 1,
  "exportedAt": "2026-12-06T16:30:00.000Z",
  "todos": [
    { "id": 1, "text": "Kupić mleko", "done": false }
  ]
}
```

Import przyjmuje taki plik albo samą tablicę zadań.

## Walidacja danych

Dane z zewnątrz (z `localStorage` i z importowanego pliku) przechodzą przez funkcję `normalizeTodos`, zanim trafią do aplikacji:

- jeśli to nie jest tablica, wynikiem jest pusta lista,
- pomijane są elementy, które nie są obiektami albo nie mają niepustego tekstu,
- tekst jest przycinany ze spacji i skracany do 200 znaków,
- `done` jest `true` tylko wtedy, gdy w danych jest dokładnie `true`,
- brakujące albo powtórzone `id` dostaje nową wartość.

Funkcja nigdy nie rzuca wyjątku. Uszkodzony JSON w `localStorage` daje pustą listę zamiast błędu na stronie.

## Warstwy w `script.js`

```
Zdarzenia (formularz, przyciski, klawiatura, zmiany w innej karcie)
   │ wywołują
   ▼
Logika (addTodo, editTodo, toggleTodo, deleteTodo, clearDone, importTodos)
   │ zmienia tablicę todos, potem persist()
   ▼
Dane (normalizeTodos, loadTodos, saveTodos)  ──►  localStorage
   │
   ▼
Widok (render, createItem): rysuje listę na nowo z tablicy todos
```

Widok nie zmienia danych bezpośrednio, tylko wywołuje funkcje logiki. Po każdej zmianie `persist()` zapisuje dane i rysuje widok od nowa.

## Funkcje

### Dane

| Funkcja | Parametry | Wynik |
|---|---|---|
| `normalizeTodos(raw)` | dowolna wartość | tablica poprawnych zadań |
| `loadTodos()` | brak | tablica zadań z `localStorage` (pusta przy braku danych lub błędzie) |
| `saveTodos()` | brak | `true`, gdy zapis się udał; `false` np. w trybie prywatnym lub przy braku miejsca |

### Logika

| Funkcja | Parametry | Wynik |
|---|---|---|
| `addTodo(text)` | treść zadania | nowe zadanie albo `null`, gdy tekst jest pusty |
| `editTodo(id, text)` | id, nowa treść | `true`, gdy zmieniono; `false`, gdy brak zadania lub pusty tekst |
| `toggleTodo(id)` | id | `true`, gdy znaleziono zadanie |
| `deleteTodo(id)` | id | `true`, gdy usunięto |
| `clearDone()` | brak | liczba usuniętych zadań |
| `visibleTodos()` | brak | zadania pasujące do aktualnego filtra |
| `exportTodos()` | brak | pobranie pliku `lista-zadan-RRRR-MM-DD.json` |
| `parseImport(json)` | treść pliku | `{ imported, skipped }` albo błąd z komunikatem |
| `importTodos(file)` | plik z `<input type="file">` | zastępuje listę zadaniami z pliku (po potwierdzeniu) |

### Widok

| Funkcja | Opis |
|---|---|
| `render()` | rysuje listę, licznik, pusty stan i przycisk „Usuń zrobione” |
| `createItem(todo)` | tworzy element `<li>` z checkboxem, tekstem i przyciskami edycji i usuwania |
| `startEdit(li, todo)` | zamienia tekst na pole edycji (Enter zapisuje, Escape anuluje) |
| `showMessage(text, type)` | pokazuje krótki komunikat pod listą (informacja, sukces, błąd) |

## Bezpieczeństwo

Tekst zadań jest wstawiany przez `textContent`, nigdy przez `innerHTML`, więc wpisany HTML (np. `<script>`) wyświetla się jako zwykły tekst i nie jest wykonywany. Dotyczy to też zadań z importowanego pliku.

## Synchronizacja między kartami

Gdy aplikacja jest otwarta w kilku kartach, zmiana w jednej z nich wywołuje w pozostałych zdarzenie `storage`. Pozostałe karty wczytują wtedy dane na nowo i odświeżają widok.
