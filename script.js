// Lista zadań: dodawanie, odhaczanie, usuwanie, filtrowanie.
// Zadania zapisują się w localStorage przeglądarki, więc zostają po odświeżeniu strony.

const STORAGE_KEY = "todos";
const RING_LENGTH = 97.4; // obwód pierścienia postępu (2 * PI * 15.5), taki sam jak w CSS

const form = document.getElementById("todo-form");
const input = document.getElementById("todo-input");
const list = document.getElementById("todo-list");
const empty = document.getElementById("empty");
const emptyTitle = document.getElementById("empty-title");
const emptyText = document.getElementById("empty-text");
const counter = document.getElementById("counter");
const clearDoneBtn = document.getElementById("clear-done");
const filterButtons = document.querySelectorAll(".filter");
const progressRing = document.getElementById("progress-ring");
const ringFg = document.getElementById("ring-fg");
const progressPercent = document.getElementById("progress-percent");
const progressText = document.getElementById("progress-text");

const EMPTY_MESSAGES = {
  all: ["Brak zadań", "Dodaj pierwsze zadanie powyżej."],
  active: ["Wszystko zrobione!", "Nie masz zadań do zrobienia."],
  done: ["Nic jeszcze nie zrobione", "Odhacz zadanie, żeby pojawiło się tutaj."],
};

let todos = loadTodos();
let currentFilter = "all";
let newTodoId = null; // id ostatnio dodanego zadania, żeby je zanimować

// ===== Dane =====

function loadTodos() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function addTodo(text) {
  const todo = { id: Date.now() + Math.random(), text, done: false };
  todos.push(todo);
  newTodoId = todo.id;
  saveTodos();
  render();
}

function toggleTodo(id) {
  const todo = todos.find((t) => t.id === id);
  if (todo) {
    todo.done = !todo.done;
    saveTodos();
    render();
  }
}

function deleteTodo(id, li) {
  // najpierw animacja wyjścia, potem faktyczne usunięcie
  li.classList.add("leave");
  setTimeout(() => {
    todos = todos.filter((t) => t.id !== id);
    saveTodos();
    render();
  }, 200);
}

function clearDone() {
  todos = todos.filter((t) => !t.done);
  saveTodos();
  render();
}

function visibleTodos() {
  if (currentFilter === "active") return todos.filter((t) => !t.done);
  if (currentFilter === "done") return todos.filter((t) => t.done);
  return todos;
}

// ===== Pomocnicze =====

// odmiana: 1 zadanie, 2–4 zadania, 5+ zadań (12–14 też „zadań”)
function plural(n) {
  if (n === 1) return "zadanie";
  const lastDigit = n % 10;
  const lastTwo = n % 100;
  if (lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14)) return "zadania";
  return "zadań";
}

function showToday() {
  const today = new Date().toLocaleDateString("pl-PL", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  document.getElementById("today").textContent = today;
}

// ===== Widok =====

function createItem(todo) {
  const li = document.createElement("li");
  li.className = "todo-item" + (todo.done ? " done" : "");
  if (todo.id === newTodoId) li.classList.add("enter");

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = todo.done;
  checkbox.setAttribute("aria-label", "Oznacz jako zrobione");
  checkbox.addEventListener("change", () => toggleTodo(todo.id));

  const text = document.createElement("span");
  text.className = "text";
  text.textContent = todo.text; // textContent, nie innerHTML: tekst użytkownika nie jest wykonywany jako HTML

  const del = document.createElement("button");
  del.type = "button";
  del.className = "delete";
  del.setAttribute("aria-label", "Usuń zadanie");
  del.title = "Usuń";
  del.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>' +
    "</svg>";
  del.addEventListener("click", () => deleteTodo(todo.id, li));

  li.append(checkbox, text, del);
  return li;
}

function renderProgress(total, doneCount) {
  const percent = total === 0 ? 0 : Math.round((doneCount / total) * 100);
  ringFg.style.strokeDashoffset = RING_LENGTH * (1 - percent / 100);
  progressPercent.textContent = percent + "%";
  progressRing.classList.toggle("complete", total > 0 && percent === 100);

  if (total === 0) {
    progressText.textContent = "Zaplanuj swój dzień.";
  } else if (doneCount === total) {
    progressText.textContent = "Wszystko zrobione. Dobra robota!";
  } else {
    // po „z” dopełniacz: „z 1 zadania”, „z 4 zadań”
    progressText.textContent = `Zrobione ${doneCount} z ${total} ${total === 1 ? "zadania" : "zadań"}.`;
  }
}

function render() {
  const total = todos.length;
  const doneCount = todos.filter((t) => t.done).length;
  const left = total - doneCount;
  const visible = visibleTodos();

  list.innerHTML = "";
  visible.forEach((todo) => list.appendChild(createItem(todo)));
  newTodoId = null;

  document.getElementById("count-all").textContent = total;
  document.getElementById("count-active").textContent = left;
  document.getElementById("count-done").textContent = doneCount;

  empty.hidden = visible.length > 0;
  [emptyTitle.textContent, emptyText.textContent] = EMPTY_MESSAGES[currentFilter];

  counter.textContent = left === 0 ? "Brak zadań do zrobienia" : `Zostało: ${left} ${plural(left)}`;
  clearDoneBtn.hidden = doneCount === 0;

  renderProgress(total, doneCount);
}

// ===== Zdarzenia =====

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  addTodo(text);
  input.value = "";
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

showToday();
render();
