
document.addEventListener('DOMContentLoaded', () => {
    const todoForm = document.getElementById('todo-form');
    const taskInput = document.getElementById('task-input');
    const todoList = document.getElementById('todo-list');

    // Funkcja do tworzenia nowego elementu listy (zadania)
    function createTaskElement(taskText) {
        const li = document.createElement('li');
        li.classList.add('todo-item');

        const span = document.createElement('span');
        span.classList.add('task-text');
        span.textContent = taskText;

        const deleteBtn = document.createElement('button');
        deleteBtn.classList.add('btn-delete');
        deleteBtn.textContent = 'Usuń';
        deleteBtn.setAttribute('aria-label', `Usuń zadanie ${taskText}`);

        // Nasłuchiwanie kliknięcia na przycisk usuwania
        deleteBtn.addEventListener('click', () => {
            li.remove();
            // Można tu dodać logikę aktualizacji dla czytników ekranu
        });

        li.appendChild(span);
        li.appendChild(deleteBtn);
        return li;
    }

    // Obsługa przesyłania formularza
    todoForm.addEventListener('submit', (e) => {
        e.preventDefault(); // Zapobiega przeładowaniu strony
        
        const newTaskText = taskInput.value.trim();
        if (newTaskText !== '') {
            const newTaskElement = createTaskElement(newTaskText);
            todoList.appendChild(newTaskElement);
            taskInput.value = ''; // Wyczyszczenie pola po dodaniu
            taskInput.focus(); // Ustawienie ostrości z powrotem na pole
        }
    });

    // Delegowanie zdarzeń (alternatywne rozwiązanie dla przycisków "Usuń")
    // todoList.addEventListener('click', (e) => {
    //     if (e.target.classList.contains('btn-delete')) {
    //         e.target.closest('li').remove();
    //     }
    // });
});
