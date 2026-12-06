// Lista zadań: dodawanie, edycja, odhaczanie, usuwanie, filtrowanie.
// Kod jest podzielony na warstwy: dane (model i localStorage), logika (operacje na zadaniach),
// widok (rysowanie listy) i zdarzenia. Opis w docs/architektura.md.

const STORAGE_KEY = "lista-zadan";
const MAX_TEXT_LENGTH = 200;

// ===== Elementy strony =====

const form = document.getElementById("todo-form");
const input = document.getElementById("todo-input");
const list = document.getElementById("todo-list");
const empty = document.getElementById("empty");
const counter = document.getElementById("counter");
const clearDoneBtn = document.getElementById("clear-done");
const filterButtons = document.querySelectorAll(".filter");
const message = document.getElementById("message");
const exportBtn = document.getElementById("export-btn");
const importBtn = document.getElementById("import-btn");
const importFile = document.getElementById("import-file");

const EXPORT_FORMAT = "lista-zadan";
const EXPORT_VERSION = 1;

// ===== Stan aplikacji =====

let todos = [];
let currentFilter = "all";
let messageTimer = null;

// ===== Dane: model i localStorage =====

function createId() {
  return Date.now() + Math.random();
}

function cleanText(text) {
  return typeof text === "string" ? text.trim().slice(0, MAX_TEXT_LENGTH) : "";
}

// Sprawdza dane z zewnątrz (localStorage, import pliku) i zwraca tylko poprawne zadania.
// Nigdy nie rzuca wyjątku: błędne elementy są pomijane.
function normalizeTodos(raw) {
  if (!Array.isArray(raw)) return [];

  const seenIds = new Set();
  const result = [];

  for (const item of raw) {
    if (!item || typeof item !== "object") continue;

    const text = cleanText(item.text);
    if (!text) continue;

    let id = typeof item.id === "number" && Number.isFinite(item.id) ? item.id : createId();
    if (seenIds.has(id)) id = createId();
    seenIds.add(id);

    result.push({ id, text, done: item.done === true });
  }

  return result;
}

function loadTodos() {
  let raw;
  try {
    raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    // uszkodzony JSON albo brak dostępu do localStorage
    showMessage("Zapisane dane były uszkodzone, lista zaczyna się od nowa.", "error");
    return [];
  }

  const loaded = normalizeTodos(raw);
  if (Array.isArray(raw) && raw.length > loaded.length) {
    showMessage(`Pominięto błędne zadania z zapisu: ${raw.length - loaded.length}.`, "error");
  }
  return loaded;
}

function saveTodos() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    return true;
  } catch {
    // np. tryb prywatny albo brak miejsca: aplikacja działa dalej, tylko bez zapisu
    showMessage("Nie udało się zapisać zadań w przeglądarce.", "error");
    return false;
  }
}

// ===== Logika: operacje na zadaniach =====

function findTodo(id) {
  return todos.find((t) => t.id === id);
}

// zapis + odświeżenie widoku po każdej zmianie
function persist() {
  saveTodos();
  render();
}

function addTodo(text) {
  const clean = cleanText(text);
  if (!clean) return null;

  const todo = { id: createId(), text: clean, done: false };
  todos.push(todo);
  persist();
  return todo;
}

function editTodo(id, text) {
  const todo = findTodo(id);
  const clean = cleanText(text);
  if (!todo || !clean) return false;

  todo.text = clean;
  persist();
  return true;
}

function toggleTodo(id) {
  const todo = findTodo(id);
  if (!todo) return false;

  todo.done = !todo.done;
  persist();
  return true;
}

function deleteTodo(id) {
  const before = todos.length;
  todos = todos.filter((t) => t.id !== id);
  if (todos.length === before) return false;

  persist();
  return true;
}

function clearDone() {
  const before = todos.length;
  todos = todos.filter((t) => !t.done);
  persist();
  return before - todos.length;
}

function visibleTodos() {
  if (currentFilter === "active") return todos.filter((t) => !t.done);
  if (currentFilter === "done") return todos.filter((t) => t.done);
  return todos;
}

// ===== Eksport i import JSON =====

// odmiana: 1 zadanie, 2–4 zadania, 5+ zadań (12–14 też „zadań”)
function plural(n) {
  if (n === 1) return "zadanie";
  const lastDigit = n % 10;
  const lastTwo = n % 100;
  if (lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14)) return "zadania";
  return "zadań";
}

function exportTodos() {
  const data = {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    todos,
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = `lista-zadan-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  showMessage(`Wyeksportowano ${todos.length} ${plural(todos.length)}.`, "success");
}

// Zamienia treść pliku na listę zadań. Przyjmuje plik z eksportu albo samą tablicę zadań.
// Przy złym pliku rzuca błąd z komunikatem dla użytkownika.
function parseImport(json) {
  let data;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error("To nie jest poprawny plik JSON.");
  }

  const raw = Array.isArray(data) ? data : data && data.todos;
  if (!Array.isArray(raw)) {
    throw new Error("W pliku nie ma listy zadań.");
  }

  const imported = normalizeTodos(raw);
  if (imported.length === 0) {
    throw new Error("Plik nie zawiera żadnych poprawnych zadań.");
  }

  return { imported, skipped: raw.length - imported.length };
}

async function importTodos(file) {
  try {
    const { imported, skipped } = parseImport(await file.text());

    if (todos.length > 0) {
      const ok = confirm(
        `Zastąpić obecną listę (${todos.length} ${plural(todos.length)}) ` +
          `zadaniami z pliku (${imported.length})?`
      );
      if (!ok) return;
    }

    todos = imported;
    persist();

    let text = `Zaimportowano ${imported.length} ${plural(imported.length)}.`;
    if (skipped > 0) text += ` Pominięto błędne: ${skipped}.`;
    showMessage(text, "success");
  } catch (err) {
    showMessage(err.message, "error");
  }
}

// ===== Widok =====

function showMessage(text, type = "info") {
  message.textContent = text;
  message.className = "message " + type;
  message.hidden = false;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => (message.hidden = true), 4000);
}

function startEdit(li, todo) {
  const field = document.createElement("input");
  field.type = "text";
  field.className = "edit-input";
  field.value = todo.text;
  field.maxLength = MAX_TEXT_LENGTH;
  field.setAttribute("aria-label", "Edytuj treść zadania");

  li.querySelector(".text").replaceWith(field);
  li.classList.add("editing");
  field.focus();
  field.select();

  let finished = false;
  const finish = (save) => {
    if (finished) return;
    finished = true;
    // pusty tekst albo Escape: wracamy do poprzedniej treści
    if (!save || !editTodo(todo.id, field.value)) render();
  };

  field.addEventListener("keydown", (e) => {
    if (e.key === "Enter") finish(true);
    if (e.key === "Escape") finish(false);
  });
  field.addEventListener("blur", () => finish(true));
}

function createItem(todo) {
  const li = document.createElement("li");
  li.className = "todo-item" + (todo.done ? " done" : "");

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = todo.done;
  checkbox.setAttribute("aria-label", "Oznacz jako zrobione");
  checkbox.addEventListener("change", () => toggleTodo(todo.id));

  const text = document.createElement("span");
  text.className = "text";
  text.textContent = todo.text; // textContent, nie innerHTML: tekst użytkownika nie jest wykonywany jako HTML
  text.title = "Kliknij dwukrotnie, aby edytować";
  text.addEventListener("dblclick", () => startEdit(li, todo));

  const edit = document.createElement("button");
  edit.type = "button";
  edit.className = "edit";
  edit.textContent = "✎";
  edit.setAttribute("aria-label", "Edytuj zadanie");
  edit.addEventListener("click", () => startEdit(li, todo));

  const del = document.createElement("button");
  del.type = "button";
  del.className = "delete";
  del.textContent = "×";
  del.setAttribute("aria-label", "Usuń zadanie");
  del.addEventListener("click", () => deleteTodo(todo.id));

  li.append(checkbox, text, edit, del);
  return li;
}

function render() {
  list.innerHTML = "";
  visibleTodos().forEach((todo) => list.appendChild(createItem(todo)));

  const left = todos.filter((t) => !t.done).length;
  counter.textContent = `Do zrobienia: ${left}`;

  empty.hidden = visibleTodos().length > 0;
  clearDoneBtn.hidden = !todos.some((t) => t.done);
}

// ===== Zdarzenia =====

form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (addTodo(input.value)) {
    input.value = "";
  }
  input.focus();
});

clearDoneBtn.addEventListener("click", clearDone);

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    currentFilter = btn.dataset.filter;
    filterButtons.forEach((b) => b.classList.toggle("active", b === btn));
    render();
  });
});

exportBtn.addEventListener("click", exportTodos);

importBtn.addEventListener("click", () => importFile.click());

importFile.addEventListener("change", async () => {
  const file = importFile.files[0];
  if (file) await importTodos(file);
  importFile.value = ""; // pozwala wczytać ten sam plik jeszcze raz
});

// zmiana w innej karcie z tą samą aplikacją: wczytaj dane na nowo
window.addEventListener("storage", (e) => {
  if (e.key !== STORAGE_KEY) return;
  todos = loadTodos();
  render();
});

// ===== Start =====

todos = loadTodos();
render();
