const toggleBtn = document.getElementById('toggle-btn');
const sidebar = document.getElementById('sidebar');

function isMobileNav() {
  return window.matchMedia('(max-width: 768px)').matches;
}

function syncMobileMenuBtn(isOpen) {
  const mobileBtn = document.getElementById('mobile-menu-btn');
  if (!mobileBtn) return;
  mobileBtn.textContent = isOpen ? '✕' : '☰';
  mobileBtn.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
  mobileBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
}

function closeMobileMenu() {
  if (!sidebar) return;
  sidebar.classList.remove('menu-open');
  document.body.classList.remove('nav-open');
  const overlay = document.getElementById('nav-overlay');
  if (overlay) {
    overlay.classList.remove('visible');
    overlay.setAttribute('aria-hidden', 'true');
  }
  syncMobileMenuBtn(false);
}

function openMobileMenu() {
  if (!sidebar) return;
  sidebar.classList.add('menu-open');
  document.body.classList.add('nav-open');
  const overlay = document.getElementById('nav-overlay');
  if (overlay) {
    overlay.classList.add('visible');
    overlay.setAttribute('aria-hidden', 'false');
  }
  syncMobileMenuBtn(true);
}

function toggleMobileMenu() {
  if (sidebar && sidebar.classList.contains('menu-open')) {
    closeMobileMenu();
  } else {
    openMobileMenu();
  }
}

if (sidebar) {
  let overlay = document.getElementById('nav-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'nav-overlay';
    overlay.className = 'nav-overlay';
    overlay.setAttribute('aria-hidden', 'true');
    document.body.appendChild(overlay);
  }

  let mobileBtn = document.getElementById('mobile-menu-btn');
  if (!mobileBtn) {
    mobileBtn = document.createElement('button');
    mobileBtn.type = 'button';
    mobileBtn.id = 'mobile-menu-btn';
    mobileBtn.className = 'mobile-menu-btn';
    mobileBtn.setAttribute('aria-label', 'Open menu');
    mobileBtn.setAttribute('aria-expanded', 'false');
    mobileBtn.textContent = '☰';
    document.body.appendChild(mobileBtn);
  }

  overlay.addEventListener('click', closeMobileMenu);
  mobileBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleMobileMenu();
  });

  sidebar.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      if (isMobileNav()) closeMobileMenu();
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sidebar.classList.contains('menu-open')) {
      closeMobileMenu();
    }
  });

  window.addEventListener('resize', () => {
    if (!isMobileNav()) closeMobileMenu();
  });
}

if (toggleBtn && sidebar) {
  toggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (isMobileNav()) {
      toggleMobileMenu();
    } else {
      sidebar.classList.toggle('collapsed');
    }
  });
}

// Auto calendar with month/year navigation + todo/deadline connection
const monthLabel = document.getElementById('calendar-month');
const grid = document.getElementById('calendar-grid');
const prevBtn = document.getElementById('prev-month');
const nextBtn = document.getElementById('next-month');
const dayDetailsTitle = document.getElementById('day-details-title');
const dayTodosList = document.getElementById('day-todos');
const dayDeadlinesList = document.getElementById('day-deadlines');

if (monthLabel && grid && prevBtn && nextBtn) {
  const now = new Date();
  let year = now.getFullYear();
  let month = now.getMonth();
  let selectedDate = '';

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  function toDateKey(y, m, d) {
    return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }

  function getLinkedTasks() {
    const todos = JSON.parse(localStorage.getItem('todos') || '[]');
    const deadlines = JSON.parse(localStorage.getItem('deadlineTasks') || '[]');
    return { todos, deadlines };
  }

  function datesWithTasks() {
    const { todos, deadlines } = getLinkedTasks();
    const dates = new Set();
    todos.forEach(t => {
      if (t.due) dates.add(t.due);
    });
    deadlines.forEach(t => {
      if (t.date) {
        dates.add(t.date);
      } else if (t.column === 'today') {
        dates.add(toDateKey(now.getFullYear(), now.getMonth(), now.getDate()));
      }
    });
    return dates;
  }

  function showDayDetails(dateKey) {
    selectedDate = dateKey;
    const { todos, deadlines } = getLinkedTasks();

    if (dayDetailsTitle) {
      dayDetailsTitle.textContent = `Tasks for ${dateKey}`;
    }

    if (dayTodosList) {
      dayTodosList.innerHTML = '';
      const dayTodos = todos.filter(t => t.due === dateKey);
      if (!dayTodos.length) {
        const empty = document.createElement('li');
        empty.textContent = 'No to-dos';
        empty.className = 'empty-note';
        dayTodosList.appendChild(empty);
      } else {
        dayTodos.forEach(t => {
          const li = document.createElement('li');
          li.textContent = `${t.done ? '✓ ' : ''}${t.text}`;
          if (t.done) li.classList.add('done');
          dayTodosList.appendChild(li);
        });
      }
    }

    if (dayDeadlinesList) {
      dayDeadlinesList.innerHTML = '';
      const todayKey = toDateKey(now.getFullYear(), now.getMonth(), now.getDate());
      const dayDeadlines = deadlines.filter(
        t => t.date === dateKey || (!t.date && t.column === 'today' && dateKey === todayKey)
      );
      if (!dayDeadlines.length) {
        const empty = document.createElement('li');
        empty.textContent = 'No deadlines';
        empty.className = 'empty-note';
        dayDeadlinesList.appendChild(empty);
      } else {
        dayDeadlines.forEach(t => {
          const li = document.createElement('li');
          li.textContent = `${t.done ? '✓ ' : ''}${t.text} (${t.column})`;
          if (t.done) li.classList.add('done');
          dayDeadlinesList.appendChild(li);
        });
      }
    }
  }

  function renderCalendar() {
    monthLabel.textContent = `${monthNames[month]} ${year}`;
    grid.querySelectorAll('.day').forEach(day => day.remove());

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const markedDates = datesWithTasks();

    for (let i = 0; i < firstDay; i++) {
      const empty = document.createElement('div');
      empty.className = 'day empty';
      grid.appendChild(empty);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const day = document.createElement('div');
      const dateKey = toDateKey(year, month, d);
      day.className = 'day';
      day.textContent = d;
      day.dataset.date = dateKey;

      if (
        d === now.getDate() &&
        month === now.getMonth() &&
        year === now.getFullYear()
      ) {
        day.classList.add('today');
      }

      if (markedDates.has(dateKey)) {
        day.classList.add('has-tasks');
      }

      if (selectedDate === dateKey) {
        day.classList.add('selected');
      }

      day.addEventListener('click', () => {
        showDayDetails(dateKey);
        renderCalendar();
      });

      grid.appendChild(day);
    }
  }

  prevBtn.addEventListener('click', () => {
    month--;
    if (month < 0) {
      month = 11;
      year--;
    }
    renderCalendar();
  });

  nextBtn.addEventListener('click', () => {
    month++;
    if (month > 11) {
      month = 0;
      year++;
    }
    renderCalendar();
  });

  renderCalendar();
  showDayDetails(toDateKey(now.getFullYear(), now.getMonth(), now.getDate()));
}
function getTodayKey() {
  const nowHome = new Date();
  return `${nowHome.getFullYear()}-${String(nowHome.getMonth() + 1).padStart(2, '0')}-${String(nowHome.getDate()).padStart(2, '0')}`;
}

function renderHappeningToday() {
  const happeningToday = document.getElementById('happening-today');
  if (!happeningToday) return;

  const todayKey = getTodayKey();
  const todos = JSON.parse(localStorage.getItem('todos') || '[]');
  const deadlines = JSON.parse(localStorage.getItem('deadlineTasks') || '[]');
  happeningToday.innerHTML = '';

  const todayTodos = todos.filter(t => t.due === todayKey);
  const todayDeadlines = deadlines.filter(
    t => t.date === todayKey || (!t.date && t.column === 'today')
  );

  const items = [
    ...todayTodos.map(t => ({ text: t.text, done: !!t.done, type: 'To-do', due: t.due || '' })),
    ...todayDeadlines.map(t => ({
      text: t.text,
      done: !!t.done,
      type: 'Deadline',
      due: t.date || 'Today'
    }))
  ];

  if (!items.length) {
    const li = document.createElement('li');
    li.textContent = 'Nothing scheduled today';
    li.className = 'empty-note';
    happeningToday.appendChild(li);
    return;
  }

  items.forEach(item => {
    const li = document.createElement('li');
    const dueText = item.due ? ` · ${item.due}` : '';
    li.textContent = `${item.done ? '✓ ' : ''}${item.type}: ${item.text}${dueText}`;
    if (item.done) li.classList.add('done');
    happeningToday.appendChild(li);
  });
}

const todoForm = document.getElementById('todo-form');
const todoInput = document.getElementById('todo-input');
const todoDue = document.getElementById('todo-due');
const todoList = document.getElementById('todo-list');

if (todoForm && todoInput && todoDue && todoList) {
  let todos = JSON.parse(localStorage.getItem('todos') || '[]');

  function saveTodos() {
    localStorage.setItem('todos', JSON.stringify(todos));
    renderHappeningToday();
  }

  function renderTodos() {
    todoList.innerHTML = '';
    const today = new Date().toISOString().slice(0, 10);

    todos.forEach((todo, index) => {
      const li = document.createElement('li');
      li.innerHTML = `
        <input type="checkbox" ${todo.done ? 'checked' : ''}>
        <div class="todo-main">
          <span class="${todo.done ? 'done' : ''}"></span>
        </div>
        <button type="button" class="edit-btn">Edit</button>
        <button type="button" class="delete-btn">Delete</button>
      `;

      const checkbox = li.querySelector('input[type="checkbox"]');
      const span = li.querySelector('span');
      const todoMain = li.querySelector('.todo-main');
      const editBtn = li.querySelector('.edit-btn');
      const deleteBtn = li.querySelector('.delete-btn');

      span.textContent = todo.text;

      if (todo.due) {
        const dueLabel = document.createElement('small');
        dueLabel.className = 'todo-due';
        dueLabel.textContent = `Due: ${todo.due}`;
        if (!todo.done && todo.due < today) {
          dueLabel.classList.add('overdue');
        }
        todoMain.appendChild(dueLabel);
      }

      checkbox.addEventListener('change', () => {
        todos[index].done = checkbox.checked;
        saveTodos();
        renderTodos();
      });

      editBtn.addEventListener('click', () => {
        const next = prompt('Edit task:', todos[index].text);
        if (next === null) return;
        const text = next.trim();
        if (!text) return;

        const nextDue = prompt('Due date (YYYY-MM-DD):', todos[index].due || '');
        if (nextDue === null) return;

        todos[index].text = text;
        todos[index].due = nextDue.trim();
        saveTodos();
        renderTodos();
      });

      deleteBtn.addEventListener('click', () => {
        todos.splice(index, 1);
        saveTodos();
        renderTodos();
      });

      todoList.appendChild(li);
    });
  }

  todoForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = todoInput.value.trim();
    if (!text) return;
    todos.push({ text, done: false, due: todoDue.value || '' });
    saveTodos();
    renderTodos();
    todoInput.value = '';
    todoDue.value = '';
  });

  renderTodos();
  renderHappeningToday();
}
const pomodoroTime = document.getElementById('pomodoro-time');
const startBtn = document.getElementById('pomodoro-start');
const pauseBtn = document.getElementById('pomodoro-pause');
const resetBtn = document.getElementById('pomodoro-reset');
const presetBtns = document.querySelectorAll('.preset-btn');

if (pomodoroTime && startBtn && pauseBtn && resetBtn) {
  let selectedMinutes = 25;
  let totalSeconds = selectedMinutes * 60;
  let timerId = null;

  function updateDisplay() {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    pomodoroTime.textContent =
      String(minutes).padStart(2, '0') + ':' +
      String(seconds).padStart(2, '0');
  }

  function pauseTimer() {
    clearInterval(timerId);
    timerId = null;
  }

  function setDuration(minutes) {
    selectedMinutes = minutes;
    pauseTimer();
    totalSeconds = selectedMinutes * 60;
    updateDisplay();

    presetBtns.forEach(btn => {
      btn.classList.toggle('active', Number(btn.dataset.minutes) === minutes);
    });
  }

  function startTimer() {
    if (timerId !== null) return;
    timerId = setInterval(() => {
      if (totalSeconds > 0) {
        totalSeconds--;
        updateDisplay();
      } else {
        clearInterval(timerId);
        timerId = null;
        alert('Time is up! Take a break.');
      }
    }, 1000);
  }

  function resetTimer() {
    pauseTimer();
    totalSeconds = selectedMinutes * 60;
    updateDisplay();
  }

  presetBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      setDuration(Number(btn.dataset.minutes));
    });
  });

  startBtn.addEventListener('click', startTimer);
  pauseBtn.addEventListener('click', pauseTimer);
  resetBtn.addEventListener('click', resetTimer);

  setDuration(25);
}

const calcDisplay = document.getElementById('calc-display');
const calcBtns = document.querySelectorAll('.calc-btn');

if (calcDisplay && calcBtns.length) {
  let current = '';
  let previous = '';
  let operator = '';

  function updateCalcDisplay() {
    calcDisplay.textContent = current || previous || '0';
  }

  function calculate() {
    const a = parseFloat(previous);
    const b = parseFloat(current);
    if (isNaN(a) || isNaN(b)) return;

    let result = 0;
    if (operator === '+') result = a + b;
    else if (operator === '-') result = a - b;
    else if (operator === '*') result = a * b;
    else if (operator === '/') result = b === 0 ? 'Error' : a / b;

    current = String(result);
    previous = '';
    operator = '';
  }

  calcBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const value = btn.dataset.value;

      if (value >= '0' && value <= '9') {
        current += value;
      } else if (value === 'C') {
        current = '';
        previous = '';
        operator = '';
      } else if (value === '=' ) {
        if (previous && current && operator) calculate();
      } else {
        if (current === '' && previous === '') return;
        if (previous && current && operator) calculate();
        operator = value;
        previous = current || previous;
        current = '';
      }

      updateCalcDisplay();
    });
  });

  updateCalcDisplay();
}

const digitalClock = document.getElementById('digital-clock');
const digitalDate = document.getElementById('digital-date');

if (digitalClock && digitalDate) {
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  function updateDigitalClock() {
    const now = new Date();
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    const s = String(now.getSeconds()).padStart(2, '0');
    digitalClock.textContent = `${h}:${m}:${s}`;
    digitalDate.textContent = `${dayNames[now.getDay()]}, ${monthNames[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;
  }

  updateDigitalClock();
  setInterval(updateDigitalClock, 1000);
}

renderHappeningToday();

const addTaskBtn = document.getElementById('add-task-btn');
const taskModal = document.getElementById('task-modal');
const closeTaskModal = document.getElementById('close-task-modal');
const taskForm = document.getElementById('task-form');
const taskModalTitle = document.getElementById('task-modal-title');
const taskNameInput = document.getElementById('task-name');
const taskDateInput = document.getElementById('task-date');
const taskColumnInput = document.getElementById('task-column');

if (addTaskBtn && taskModal && taskForm && taskNameInput && taskColumnInput) {
  let deadlineTasks = JSON.parse(localStorage.getItem('deadlineTasks') || '[]');
  let editingId = null;

  function saveDeadlineTasks() {
    localStorage.setItem('deadlineTasks', JSON.stringify(deadlineTasks));
    renderHappeningToday();
  }

  function openTaskModal(task = null) {
    editingId = task ? task.id : null;
    taskModalTitle.textContent = task ? 'Edit Task' : 'Add Task';
    taskNameInput.value = task ? task.text : '';
    taskDateInput.value = task && task.date ? task.date : '';
    taskColumnInput.value = task ? task.column : 'today';
    taskModal.classList.remove('hidden');
  }

  function closeModal() {
    taskModal.classList.add('hidden');
    editingId = null;
    taskForm.reset();
  }

  function renderDeadlineTasks() {
    ['today', 'tomorrow', 'week'].forEach(col => {
      const list = document.getElementById(`list-${col}`);
      if (!list) return;
      list.innerHTML = '';

      deadlineTasks
        .filter(task => task.column === col)
        .forEach(task => {
          const li = document.createElement('li');
          li.className = 'deadline-task';
          if (task.done) li.classList.add('done');

          li.innerHTML = `
            <input type="checkbox" class="deadline-check" ${task.done ? 'checked' : ''}>
            <div class="deadline-task-main">
              <span class="deadline-task-text"></span>
              <small class="deadline-task-date"></small>
            </div>
            <button type="button" class="edit-btn">Edit</button>
            <button type="button" class="delete-btn">Delete</button>
          `;

          li.querySelector('.deadline-task-text').textContent = task.text;
          const dateEl = li.querySelector('.deadline-task-date');
          dateEl.textContent = task.date ? `Due: ${task.date}` : '';

          li.querySelector('.deadline-check').addEventListener('change', (e) => {
            const item = deadlineTasks.find(t => t.id === task.id);
            if (!item) return;
            item.done = e.target.checked;
            saveDeadlineTasks();
            renderDeadlineTasks();
          });

          li.querySelector('.edit-btn').addEventListener('click', () => {
            openTaskModal(task);
          });

          li.querySelector('.delete-btn').addEventListener('click', () => {
            deadlineTasks = deadlineTasks.filter(t => t.id !== task.id);
            saveDeadlineTasks();
            renderDeadlineTasks();
          });

          list.appendChild(li);
        });
    });
  }

  addTaskBtn.addEventListener('click', () => openTaskModal());

  if (closeTaskModal) {
    closeTaskModal.addEventListener('click', closeModal);
  }

  taskModal.addEventListener('click', (e) => {
    if (e.target === taskModal) closeModal();
  });

  taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = taskNameInput.value.trim();
    if (!text) return;

    const payload = {
      text,
      date: taskDateInput.value || '',
      column: taskColumnInput.value,
      done: false
    };

    if (editingId) {
      const item = deadlineTasks.find(t => t.id === editingId);
      if (item) {
        item.text = payload.text;
        item.date = payload.date;
        item.column = payload.column;
      }
    } else {
      deadlineTasks.push({
        id: Date.now(),
        ...payload
      });
    }

    saveDeadlineTasks();
    renderDeadlineTasks();
    closeModal();
  });

  renderDeadlineTasks();
}