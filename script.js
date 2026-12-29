const tasks = JSON.parse(localStorage.getItem('tasks')) ?? ['Chess.com - Daily puzzle', 'Chess Tactics Pro puzzles', 'Duolingo'];

const taskList = document.querySelector('#task-list');
const taskForm = document.querySelector('#task-form');
const taskInput = document.querySelector('#task-input');

const currentDate = document.querySelector('#current-date');
currentDate.textContent = new Date().toLocaleDateString('en-GB', { 
  weekday: 'long',
  day: 'numeric',
  month: 'long'
});

const today = new Date().toDateString();

if (localStorage.getItem('lastDate') !== today) {
  for (const task of tasks) {
    localStorage.removeItem(task);
  }
  localStorage.setItem('lastDate', today);

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (localStorage.getItem('lastDone') !== yesterday.toDateString()) {
    localStorage.setItem('streak', 0);
  }
}

function saveTasks() {
  localStorage.setItem('tasks', JSON.stringify(tasks));
}

function showStreak() {
  const streak = Number(localStorage.getItem('streak'));
  document.querySelector('#streak').textContent = `🔥 Streak: ${streak}`;
}

function updateCount() {
  const total = taskList.querySelectorAll('li').length;
  const done = taskList.querySelectorAll('input:checked').length;
  document.querySelector('#task-count').textContent = `${done} of ${total} done`;
  const progressBar = document.querySelector('#progress-bar');
  progressBar.max = total;
  progressBar.value = done;
  document.querySelector('#done-message').hidden = total === 0 || done < total;

  if (total > 0 && done === total && localStorage.getItem('lastDone') !== today) {
    localStorage.setItem('streak', Number(localStorage.getItem('streak')) + 1);
    localStorage.setItem('lastDone', today);
    showStreak();
  }
}

function animateMove(change) {
  const items = [...taskList.children];
  const oldTops = items.map((li) => li.getBoundingClientRect().top);

  change();

  items.forEach((li, index) => {
    const distance = oldTops[index] - li.getBoundingClientRect().top;
    if (distance && !li.classList.contains('dragging')) {
      li.animate([{ translate: `0 ${distance}px` }, { translate: '0 0' }], 200);
    }
  });
}

function renderTask(task) {
  const item = document.createElement('li');
  item.innerHTML = `<span class="drag-handle">☰</span> <label><input type="checkbox"></label> <button type="button" class="edit-button">✎</button> <button type="button" class="delete-button">✕</button>`;
  item.querySelector('label').append(task);
  taskList.append(item);

  const checkbox = item.querySelector('input');
  checkbox.checked = localStorage.getItem(task) === 'true';

  checkbox.addEventListener('change', () => {
    localStorage.setItem(task, checkbox.checked);
    updateCount();
  });

  item.querySelector('.drag-handle').addEventListener('pointerdown', (event) => {
    event.preventDefault();
    item.classList.add('dragging');
    const grabOffset = event.clientY - item.offsetTop;

      const move = (moveEvent) => {
      const target = document.elementFromPoint(moveEvent.clientX, moveEvent.clientY)?.closest('li');
      
      if (target && target !== item && !target.getAnimations().length) {
        const box = target.getBoundingClientRect();
        const isAbove = moveEvent.clientY < box.top + box.height / 2;
        animateMove(() => (isAbove ? target.before(item) : target.after(item)));
      }
      item.style.translate = `0 ${moveEvent.clientY - grabOffset - item.offsetTop}px`;
    };

    const stop = () => {
      item.animate([{ translate: item.style.translate || '0 0' }, { translate: '0 0' }], 200);
      item.style.translate = '';
      item.classList.remove('dragging');

      const names = [...taskList.querySelectorAll('label')].map((label) => label.lastChild.textContent);
      tasks.splice(0, tasks.length, ...names);
      saveTasks();

      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', stop);
      document.removeEventListener('pointercancel', stop);
    };

    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', stop);
    document.addEventListener('pointercancel', stop);
  });

  item.querySelector('.edit-button').addEventListener('click', () => {
    const newName = prompt('Edit task:', task)?.trim();
    if (!newName || tasks.includes(newName)) return;

    tasks[tasks.indexOf(task)] = newName;
    saveTasks();
    item.querySelector('label').lastChild.textContent = newName;
    localStorage.setItem(newName, checkbox.checked);
    localStorage.removeItem(task);
    task = newName;
  });

  item.querySelector('.delete-button').addEventListener('click', () => {
    if (!confirm(`Delete "${task}"?`)) return;
    tasks.splice(tasks.indexOf(task), 1);
    saveTasks();
    localStorage.removeItem(task);
    item.remove();
    updateCount();
  });
}

for (const task of tasks) {
  renderTask(task);
}

updateCount();
showStreak();

taskForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const newTask = taskInput.value.trim();
  if (!newTask) return;
  if (tasks.includes(newTask)) {
    taskInput.setCustomValidity('This task is already on your list');
    taskInput.reportValidity();
    return;
  }
  tasks.push(newTask);
  saveTasks();
  renderTask(newTask);
  updateCount();
  taskForm.reset();
});

taskInput.addEventListener ('input', () => {
  taskInput.setCustomValidity('');
});

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && localStorage.getItem('lastDate') !== new Date().toDateString()) {
    location.reload();
  }
});

if (location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js');
}
