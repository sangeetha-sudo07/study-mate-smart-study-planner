
const STORE = "studymate_pages_v1";
const symbols = ["✦", "▣", "⌘", "◇", "✧", "▤"];

let state = loadState();

// LOAD SAVED DATA
function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE));

    if (
      saved &&
      Array.isArray(saved.subjects) &&
      Array.isArray(saved.tasks)
    ) {
      return saved;
    }
  } catch (e) {}

  return {
    subjects: [],
    tasks: []
  };
}

// SAVE DATA
function save() {
  localStorage.setItem(STORE, JSON.stringify(state));
  render();
}

// PREVENT HTML INJECTION
function esc(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

// GET TODAY'S DATE
function todayISO() {
  const d = new Date();

  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

// FORMAT DATE
function prettyDate(value) {
  if (!value) return "No date";

  return new Date(value + "T00:00:00")
    .toLocaleDateString(undefined, {
      day: "numeric",
      month: "short"
    });
}

// GET SUBJECT NAME
function subjectName(id) {
  return state.subjects.find(s => s.id === id)?.name || "Unassigned";
}

// SHOW MESSAGE
function showToast(msg) {
  const el = document.getElementById("toast");

  el.textContent = msg;
  el.classList.add("show");

  setTimeout(() => {
    el.classList.remove("show");
  }, 2300);
}

// CHANGE PAGE
function go(view) {
  document.querySelectorAll(".view").forEach(v => {
    v.classList.remove("active");
  });

  document.getElementById(view + "View")
    .classList.add("active");

  document.querySelectorAll(".nav-item").forEach(b => {
    b.classList.toggle("active", b.dataset.view === view);
  });
}

// OPEN AND CLOSE FORMS
function openModal(id) {
  document.getElementById(id).classList.add("open");
}

function closeModal(id) {
  document.getElementById(id).classList.remove("open");
}

// SMART STUDY RECOMMENDATION
function recommendation() {

  const pending = state.tasks.filter(t => !t.done);

  if (!pending.length) {
    return state.tasks.length
      ? "You've completed every task. Brilliant work!"
      : "Add a task to receive your first smart study suggestion.";
  }

  const now = todayISO();

  const ranked = pending.map(t => {

    const days = Math.ceil(
      (new Date(t.due + "T00:00:00") -
      new Date(now + "T00:00:00")) / 86400000
    );

    const priority = {
      High: 30,
      Medium: 20,
      Low: 10
    }[t.priority] || 10;

    const urgency =
      days < 0 ? 45 :
      days === 0 ? 40 :
      days === 1 ? 30 :
      days <= 3 ? 20 : 0;

    return {
      ...t,
      score: priority + urgency,
      days
    };

  }).sort((a, b) => b.score - a.score);

  const best = ranked[0];

  const reason =
    best.days < 0 ? "It is overdue" :
    best.days === 0 ? "It is due today" :
    best.days === 1 ? "It is due tomorrow" :
    best.priority === "High" ? "It has high priority" :
    "It is your highest-priority pending task";

  return `
    <b>${esc(best.title)}</b>
    <br>
    <span class="muted">
      ${esc(subjectName(best.subjectId))}
      · ${reason}. Start with this task.
    </span>
  `;
}

// DISPLAY TASKS
function taskHTML(t) {

  const subject = esc(subjectName(t.subjectId));

  return `
    <div class="task-row ${t.done ? "done" : ""}">

      <input
        class="task-check"
        type="checkbox"
        data-complete="${t.id}"
        ${t.done ? "checked" : ""}
      >

      <div class="task-info">
        <b>${esc(t.title)}</b>
        <small>${subject} · ${t.duration} min</small>
      </div>

      <span class="priority ${t.priority}">
        ${t.priority}
      </span>

      <span class="task-date">
        ${prettyDate(t.due)}
      </span>

      <button
        class="icon-btn"
        data-delete-task="${t.id}"
        title="Delete task"
      >×</button>

    </div>
  `;
}

// DISPLAY SUBJECTS
function subjectHTML(s) {

  const count = state.tasks.filter(
    t => t.subjectId === s.id
  ).length;

  const index = state.subjects.indexOf(s);

  return `
    <article class="subject-card">

      <span class="subject-symbol ${s.color}">
        ${symbols[index % symbols.length]}
      </span>

      <div style="min-width:0;flex:1">
        <b>${esc(s.name)}</b>
        <small>${count} study tasks</small>
      </div>

      <button
        class="icon-btn"
        data-delete-subject="${s.id}"
        title="Delete subject"
      >×</button>

    </article>
  `;
}

// UPDATE DASHBOARD AND PROGRESS
function render() {

  const total = state.tasks.length;

  const done = state.tasks.filter(
    t => t.done
  ).length;

  const pending = total - done;

  const pct = total
    ? Math.round(done / total * 100)
    : 0;

  // DASHBOARD COUNTS
  document.getElementById("statSubjects").textContent =
    state.subjects.length;

  document.getElementById("statPending").textContent =
    pending;

  document.getElementById("statCompleted").textContent =
    done;

  document.getElementById("statProgress").textContent =
    pct + "%";

  // TODAY'S TASKS
  document.getElementById("todayTasks").innerHTML =
    state.tasks
      .filter(t => !t.done)
      .sort((a, b) => a.due.localeCompare(b.due))
      .slice(0, 5)
      .map(taskHTML)
      .join("") ||
    '<div class="empty">No pending tasks. Enjoy your breathing space!</div>';

  // ALL TASKS
  document.getElementById("allTasks").innerHTML =
    filteredTasks().map(taskHTML).join("") ||
    '<div class="empty">No tasks match this filter.</div>';

  // SUBJECT LIST
  document.getElementById("dashboardSubjects").innerHTML =
    state.subjects.slice(0, 6).map(subjectHTML).join("") ||
    '<div class="empty">Add a subject to build your learning space.</div>';

  document.getElementById("allSubjects").innerHTML =
    state.subjects.map(subjectHTML).join("") ||
    '<div class="empty">No subjects yet. Add your first subject!</div>';

  // SMART SUGGESTION
  document.getElementById("smartSuggestion").innerHTML =
    recommendation();

  // PROGRESS CIRCLE
  document.getElementById("ringValue").textContent =
    pct + "%";

  document.getElementById("progressRing").style.background =
    `conic-gradient(#7967e8 ${pct}%, #eeeafa ${pct}% 100%)`;

  document.getElementById("progressMessage").textContent =
    total
      ? `${done} of ${total} tasks completed. Keep going!`
      : "Your progress journey starts with one task.";

  // PROGRESS BARS
  document.getElementById("barCompletedText").textContent = done;
  document.getElementById("barPendingText").textContent = pending;
  document.getElementById("barSubjectsText").textContent = state.subjects.length;

  document.getElementById("barCompleted").style.width =
    (total ? done / total * 100 : 0) + "%";

  document.getElementById("barPending").style.width =
    (total ? pending / total * 100 : 0) + "%";

  document.getElementById("barSubjects").style.width =
    Math.min(state.subjects.length * 10, 100) + "%";

  // UPDATE SUBJECT DROPDOWN
  const select = document.getElementById("taskSubject");
  const current = select.value;

  select.innerHTML =
    '<option value="">Choose a subject</option>' +
    state.subjects.map(s =>
      `<option value="${s.id}">${esc(s.name)}</option>`
    ).join("");

  if (state.subjects.some(s => s.id === current)) {
    select.value = current;
  }
}

// FILTER TASKS
function filteredTasks() {

  const filter = document.getElementById("taskFilter").value;

  return state.tasks
    .filter(t =>
      filter === "all" ||
      (filter === "pending" && !t.done) ||
      (filter === "completed" && t.done)
    )
    .sort((a, b) => a.due.localeCompare(b.due));
}

// ADD SUBJECT
function addSubject(name, color) {

  const exists = state.subjects.some(
    s => s.name.toLowerCase() === name.toLowerCase()
  );

  if (exists) {
    showToast("That subject already exists.");
    return false;
  }

  state.subjects.push({
    id: crypto.randomUUID(),
    name,
    color
  });

  save();
  showToast("Subject added successfully ✦");

  return true;
}

// ADD TASK
function addTask(data) {

  state.tasks.push({
    id: crypto.randomUUID(),
    ...data,
    done: false,
    createdAt: Date.now()
  });

  save();
  showToast("Your study task has been added ✦");
}

// DISPLAY DATE
document.getElementById("dateToday").textContent =
  new Date().toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric"
  });

// GREETING
document.getElementById("welcome").innerHTML =
  `Good ${
    new Date().getHours() < 12 ? "morning" :
    new Date().getHours() < 18 ? "afternoon" : "evening"
  }, learner <span>✦</span>`;

// NAVIGATION
document.querySelectorAll(".nav-item").forEach(b => {
  b.addEventListener("click", () => go(b.dataset.view));
});

document.querySelectorAll("[data-go]").forEach(b => {
  b.addEventListener("click", () => go(b.dataset.go));
});

// OPEN TASK FORM
["headerAdd", "plannerAdd"].forEach(id => {
  document.getElementById(id).addEventListener("click", () => {

    if (!state.subjects.length) {
      showToast("Add a subject first.");
      openModal("subjectModal");
      return;
    }

    openModal("taskModal");
  });
});

// OPEN SUBJECT FORM
document.getElementById("addSubjectBtn")
  .addEventListener("click", () => openModal("subjectModal"));

// FILTER AND REFRESH
document.getElementById("taskFilter")
  .addEventListener("change", render);

document.getElementById("viewTasksBtn")
  ?.addEventListener("click", render);

// CLOSE FORMS
document.querySelectorAll("[data-close]").forEach(b => {
  b.addEventListener("click", () => closeModal(b.dataset.close));
});

document.querySelectorAll(".modal-backdrop").forEach(back => {
  back.addEventListener("click", e => {
    if (e.target === back) {
      back.classList.remove("open");
    }
  });
});

// SUBJECT FORM SUBMISSION
document.getElementById("subjectForm")
  .addEventListener("submit", e => {

    e.preventDefault();

    const name =
      document.getElementById("subjectName").value.trim();

    if (name && addSubject(
      name,
      document.getElementById("subjectColor").value
    )) {
      e.target.reset();
      closeModal("subjectModal");
    }
  });

// TASK FORM SUBMISSION
document.getElementById("taskForm")
  .addEventListener("submit", e => {

    e.preventDefault();

    const due = document.getElementById("taskDue").value;

    if (!due) {
      showToast("Please choose a due date.");
      return;
    }

    addTask({
      title: document.getElementById("taskName").value.trim(),
      subjectId: document.getElementById("taskSubject").value,
      priority: document.getElementById("taskPriority").value,
      due: due,
      duration:
        Number(document.getElementById("taskDuration").value) || 30
    });

    e.target.reset();

    document.getElementById("taskDue").value = todayISO();
    document.getElementById("taskDuration").value = 30;

    closeModal("taskModal");
  });

// MARK TASK AS COMPLETED
document.body.addEventListener("change", e => {

  if (e.target.matches("[data-complete]")) {

    const task = state.tasks.find(
      t => t.id === e.target.dataset.complete
    );

    if (task) {
      task.done = e.target.checked;
      save();

      showToast(
        task.done
          ? "Task completed. Well done!"
          : "Task moved to pending."
      );
    }
  }
});

// DELETE TASK OR SUBJECT
document.body.addEventListener("click", e => {

  const task = e.target.closest("[data-delete-task]");

  if (task) {
    state.tasks = state.tasks.filter(
      t => t.id !== task.dataset.deleteTask
    );

    save();
    showToast("Task deleted.");
  }

  const subject = e.target.closest("[data-delete-subject]");

  if (subject) {

    const id = subject.dataset.deleteSubject;

    if (state.tasks.some(t => t.subjectId === id)) {
      showToast("Delete or reassign this subject's tasks first.");
      return;
    }

    state.subjects = state.subjects.filter(
      s => s.id !== id
    );

    save();
    showToast("Subject deleted.");
  }
});

// SET MINIMUM DUE DATE
document.getElementById("taskDue").min = todayISO();
document.getElementById("taskDue").value = todayISO();

// INITIAL DISPLAY
render();
