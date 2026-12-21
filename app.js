const STORE = "studymate_final_v1";

const $ = id => document.getElementById(id);

let state = {
  users: [],
  current: null,
  subjects: [],
  tasks: []
};

let registerMode = false;
let toastTimer;

try {
  const saved = JSON.parse(localStorage.getItem(STORE));
  if (saved && typeof saved === "object") {
    state = { ...state, ...saved };
  }
} catch (e) {
  console.warn("Saved data could not be read.");
}

function persist() {
  localStorage.setItem(STORE, JSON.stringify(state));
}

function safe(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

function message(text) {
  const box = $("toast");
  box.textContent = text;
  box.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    box.classList.remove("show");
  }, 2600);
}

function today() {
  const d = new Date();

  return new Date(
    d.getTime() - d.getTimezoneOffset() * 60000
  ).toISOString().slice(0, 10);
}

function prettyDate(value) {
  if (!value) return "No deadline";

  return new Date(value + "T00:00:00").toLocaleDateString(
    "en-IN",
    {
      day: "numeric",
      month: "short",
      year: "numeric"
    }
  );
}

function activeUser() {
  return state.users.find(
    u => u.email === state.current
  );
}

function showAuth() {
  $("authScreen").hidden = false;
  $("app").hidden = true;
}

function showApp() {
  const user = activeUser();

  if (!user) {
    state.current = null;
    persist();
    showAuth();
    return;
  }

  $("authScreen").hidden = true;
  $("app").hidden = false;

  $("profileName").textContent = user.name;
  $("avatar").textContent = user.name.charAt(0).toUpperCase();

  $("welcome").innerHTML =
    `Good day, ${safe(user.name.split(" ")[0])} <span>✦</span>`;

  $("dateToday").textContent =
    new Date().toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric"
    });

  renderAll();
}

/* LOGIN AND REGISTER */

function setAuthMode() {
  registerMode = !registerMode;

  $("authHeading").textContent =
    registerMode ? "Create your account" : "Welcome back!";

  $("authSubmit").textContent =
    registerMode ? "Register" : "Login";

  $("switchText").textContent =
    registerMode ? "Already registered?" : "New to StudyMate?";

  $("switchMode").textContent =
    registerMode ? "Login" : "Register";

  $("authName").hidden = !registerMode;
  $("nameLabel").hidden = !registerMode;
  $("authName").required = registerMode;

  $("authPassword").autocomplete =
    registerMode ? "new-password" : "current-password";
}

$("switchMode").addEventListener("click", setAuthMode);

$("authForm").addEventListener("submit", e => {
  e.preventDefault();

  const email = $("authEmail").value.trim().toLowerCase();
  const password = $("authPassword").value;
  const name = $("authName").value.trim();

  if (registerMode) {
    if (!name) return message("Enter your name.");

    if (state.users.some(u => u.email === email)) {
      return message("This email is already registered.");
    }

    state.users.push({ name, email, password });
    state.current = email;

    persist();
    showApp();

    message("Account created. Welcome to StudyMate!");

  } else {
    const user = state.users.find(
      u => u.email === email && u.password === password
    );

    if (!user) {
      return message("Account not found. Register or use Explore demo.");
    }

    state.current = email;

    persist();
    showApp();

    message("Login successful!");
  }
});

$("guestLogin").addEventListener("click", () => {
  const email = "demo@studymate.local";

  let user = state.users.find(u => u.email === email);

  if (!user) {
    user = {
      name: "Student",
      email,
      password: "demo"
    };

    state.users.push(user);
  }

  state.current = email;

  persist();
  showApp();

  message("Demo workspace opened.");
});

$("logout").addEventListener("click", () => {
  state.current = null;

  persist();
  showAuth();
});

/* NAVIGATION */

function openView(id) {
  document.querySelectorAll(".view").forEach(v => {
    v.classList.toggle("active", v.id === id);
  });

  document.querySelectorAll(".nav-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.view === id);
  });

  renderAll();

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

document.querySelectorAll(".nav-btn").forEach(b => {
  b.addEventListener("click", () => {
    openView(b.dataset.view);
  });
});

document.querySelectorAll("[data-go]").forEach(b => {
  b.addEventListener("click", () => {
    openView(b.dataset.go);
  });
});

/* SUBJECT MANAGEMENT */

function subjectById(id) {
  return state.subjects.find(s => s.id === id);
}

function subjectName(id) {
  return subjectById(id)?.name || "Unknown subject";
}

function subjectCard(s) {
  const related = state.tasks.filter(
    t => t.subjectId === s.id
  );

  const completed = related.filter(t => t.done).length;

  return `
    <article class="subject-card">
      <div class="subject-top">
        <span class="subject-dot dot-${s.color}"></span>
        <h4>${safe(s.name)}</h4>
      </div>

      <p>${related.length} task(s) · ${completed} completed</p>

      <div class="subject-actions">
        <button data-edit-subject="${s.id}">Edit</button>
        <button class="delete-btn" data-delete-subject="${s.id}">
          Delete
        </button>
      </div>
    </article>
  `;
}

function renderSubjects() {
  $("subjectList").innerHTML = state.subjects.length
    ? state.subjects.map(subjectCard).join("")
    : `<div class="empty">
        No subjects yet. Select "Add Subject" to create your first subject.
       </div>`;

  $("dashboardSubjects").innerHTML = state.subjects.length
    ? state.subjects.slice(0, 4).map(s => `
        <div class="subject-card">
          <div class="subject-top">
            <span class="subject-dot dot-${s.color}"></span>
            <h4>${safe(s.name)}</h4>
          </div>
          <p>${state.tasks.filter(t => t.subjectId === s.id).length} study task(s)</p>
        </div>
      `).join("")
    : `<div class="empty">
        Add subjects to organise your study plan.
       </div>`;

  $("taskSubject").innerHTML =
    `<option value="">Choose a subject</option>` +
    state.subjects.map(s => `
      <option value="${s.id}">${safe(s.name)}</option>
    `).join("");
}

function openSubjectEditor(subject = null) {
  $("subjectEditor").hidden = false;

  $("subjectEditorHeading").textContent =
    subject ? "Edit subject" : "Add a subject";

  $("subjectId").value = subject?.id || "";
  $("subjectName").value = subject?.name || "";
  $("subjectColor").value = subject?.color || "lavender";

  $("subjectName").focus();
}

function closeSubjectEditor() {
  $("subjectForm").reset();
  $("subjectId").value = "";
  $("subjectEditor").hidden = true;
}

$("subjectForm").addEventListener("submit", e => {
  e.preventDefault();

  const id = $("subjectId").value;
  const name = $("subjectName").value.trim();
  const color = $("subjectColor").value;

  if (!name) {
    return message("Enter a subject name.");
  }

  if (state.subjects.some(
    s => s.name.toLowerCase() === name.toLowerCase() && s.id !== id
  )) {
    return message("That subject already exists.");
  }

  if (id) {
    const subject = subjectById(id);

    if (subject) {
      subject.name = name;
      subject.color = color;
    }

    message("Subject updated.");

  } else {
    state.subjects.push({
      id: crypto.randomUUID(),
      name,
      color
    });

    message("Subject added.");
  }

  persist();
  closeSubjectEditor();
  renderAll();
});

/* STUDY TASK MANAGEMENT */

function taskCard(t) {
  return `
    <article class="task-card ${t.done ? "done" : ""}">
      <div class="task-main">
        <div class="task-name">${safe(t.name)}</div>

        <div class="task-meta">
          ${safe(subjectName(t.subjectId))} ·
          ${prettyDate(t.due)} · ${t.duration} min
        </div>

        <span class="priority ${t.priority}">
          ${t.priority} Priority
        </span>
      </div>

      <div class="task-buttons">
        <button class="complete-btn" data-toggle-task="${t.id}">
          ${t.done ? "Undo" : "Complete"}
        </button>

        <button class="edit-btn" data-edit-task="${t.id}">
          Edit
        </button>

        <button class="delete-btn" data-delete-task="${t.id}">
          Delete
        </button>
      </div>
    </article>
  `;
}

function openTaskEditor(task = null) {
  if (!state.subjects.length) {
    openView("subjects");
    openSubjectEditor();

    return message("Add a subject first, then create your study task.");
  }

  $("taskEditor").hidden = false;

  $("taskEditorHeading").textContent =
    task ? "Edit study task" : "Create a study task";

  $("taskId").value = task?.id || "";
  $("taskName").value = task?.name || "";
  $("taskSubject").value = task?.subjectId || "";
  $("taskPriority").value = task?.priority || "Medium";
  $("taskDue").value = task?.due || today();
  $("taskDuration").value = task?.duration || 30;

  $("taskDue").min = today();

  $("taskName").focus();

  $("taskEditor").scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
}

function closeTaskEditor() {
  $("taskForm").reset();
  $("taskId").value = "";
  $("taskDuration").value = 30;
  $("taskEditor").hidden = true;
}

$("taskForm").addEventListener("submit", e => {
  e.preventDefault();

  const id = $("taskId").value;
  const name = $("taskName").value.trim();
  const subjectId = $("taskSubject").value;
  const due = $("taskDue").value;
  const duration = Number($("taskDuration").value);

  if (
    !name ||
    !subjectById(subjectId) ||
    !due ||
    !Number.isFinite(duration) ||
    duration < 5 ||
    duration > 600
  ) {
    return message("Please complete all task details correctly.");
  }

  if (due < today()) {
    return message("Choose today or a future deadline.");
  }

  const values = {
    name,
    subjectId,
    due,
    duration,
    priority: $("taskPriority").value
  };

  if (id) {
    const task = state.tasks.find(t => t.id === id);

    if (task) {
      Object.assign(task, values);
    }

    message("Task updated.");

  } else {
    state.tasks.push({
      id: crypto.randomUUID(),
      ...values,
      done: false,
      created: Date.now()
    });

    message("Task added successfully!");
  }

  persist();
  closeTaskEditor();
  renderAll();
});

/* EDIT, DELETE AND COMPLETE */

document.addEventListener("click", e => {
  const action = e.target.closest("[data-action]");

  if (action) {
    const type = action.dataset.action;

    if (type === "new-task") openTaskEditor();
    if (type === "new-subject") openSubjectEditor();
    if (type === "cancel-task") closeTaskEditor();
    if (type === "cancel-subject") closeSubjectEditor();
  }

  const editS = e.target.closest("[data-edit-subject]");
  const delS = e.target.closest("[data-delete-subject]");
  const editT = e.target.closest("[data-edit-task]");
  const delT = e.target.closest("[data-delete-task]");
  const toggle = e.target.closest("[data-toggle-task]");

  if (editS) {
    openSubjectEditor(
      subjectById(editS.dataset.editSubject)
    );
  }

  if (delS) {
    const id = delS.dataset.deleteSubject;

    if (state.tasks.some(t => t.subjectId === id)) {
      return message("Delete or reassign this subject's tasks first.");
    }

    if (!confirm("Delete this subject?")) return;

    state.subjects = state.subjects.filter(s => s.id !== id);

    persist();
    renderAll();

    message("Subject deleted.");
  }

  if (editT) {
    openTaskEditor(
      state.tasks.find(t => t.id === editT.dataset.editTask)
    );
  }

  if (delT) {
    if (!confirm("Delete this task?")) return;

    state.tasks = state.tasks.filter(
      t => t.id !== delT.dataset.deleteTask
    );

    persist();
    renderAll();

    message("Task deleted.");
  }

  if (toggle) {
    const task = state.tasks.find(
      t => t.id === toggle.dataset.toggleTask
    );

    if (task) {
      task.done = !task.done;

      persist();
      renderAll();

      message(
        task.done
          ? "Task completed. Well done!"
          : "Task moved to pending."
      );
    }
  }
});

$("taskFilter").addEventListener("change", renderPlanner);

/* SMART STUDY RECOMMENDATION */

function recommendation() {
  const pending = state.tasks.filter(t => !t.done);

  if (!pending.length) {
    $("recommendation").textContent = state.tasks.length
      ? "Wonderful! You have completed all your tasks. Add a new goal to keep learning."
      : "Add your first study task and I will suggest what to study next.";

    $("recommendReason").textContent =
      "💡 StudyMate checks task priority and deadlines.";

    return;
  }

  const base = new Date(today() + "T00:00:00");

  function score(t) {
    const days = Math.round(
      (new Date(t.due + "T00:00:00") - base) / 86400000
    );

    return (
      (t.priority === "High" ? 30 :
       t.priority === "Medium" ? 20 : 10)
      +
      (days < 0 ? 50 :
       days === 0 ? 40 :
       days === 1 ? 30 :
       days <= 3 ? 20 : 0)
    );
  }

  pending.sort(
    (a, b) => score(b) - score(a) ||
      a.due.localeCompare(b.due)
  );

  const best = pending[0];

  const days = Math.round(
    (new Date(best.due + "T00:00:00") - base) / 86400000
  );

  $("recommendation").innerHTML = `
    <b>${safe(best.name)}</b><br>
    ${safe(subjectName(best.subjectId))} · ${best.duration} minutes
  `;

  $("recommendReason").textContent =
    `💡 ${best.priority} priority · ${
      days < 0 ? "Overdue deadline" :
      days === 0 ? "Due today" :
      days === 1 ? "Due tomorrow" :
      "Deadline " + prettyDate(best.due)
    }.`;
}

/* PLANNER AND REMINDERS */

function renderPlanner() {
  const filter = $("taskFilter").value;

  let tasks = [...state.tasks].sort(
    (a, b) => a.due.localeCompare(b.due)
  );

  if (filter === "pending") {
    tasks = tasks.filter(t => !t.done);
  }

  if (filter === "completed") {
    tasks = tasks.filter(t => t.done);
  }

  $("plannerTasks").innerHTML = tasks.length
    ? tasks.map(taskCard).join("")
    : `<div class="empty">
        No tasks here yet. Click "Add Task" to plan your study session.
       </div>`;

  const todayTasks = [...state.tasks]
    .filter(t => !t.done)
    .sort((a, b) => a.due.localeCompare(b.due))
    .slice(0, 4);

  $("todayTasks").innerHTML = todayTasks.length
    ? todayTasks.map(taskCard).join("")
    : `<div class="empty">
        No pending tasks. Add a task to get started!
       </div>`;

  const reminders = [...state.tasks]
    .filter(t => !t.done)
    .sort((a, b) => a.due.localeCompare(b.due));

  $("reminderTasks").innerHTML = reminders.length
    ? reminders.map(taskCard).join("")
    : `<div class="empty">
        No upcoming reminders. You are all caught up!
       </div>`;
}

/* PROGRESS ANALYTICS */

function renderProgress() {
  const total = state.tasks.length;

  const done = state.tasks.filter(t => t.done).length;
  const pending = total - done;

  const percent = total
    ? Math.round(done / total * 100)
    : 0;

  $("totalSubjects").textContent = state.subjects.length;
  $("totalTasks").textContent = total;
  $("totalCompleted").textContent = done;
  $("totalProgress").textContent = percent + "%";

  $("ringPercent").textContent = percent + "%";

  $("progressRing").style.background =
    `conic-gradient(#8060d8 ${percent}%,#eeeaf5 ${percent}%)`;

  $("progressMessage").textContent =
    total === 0
      ? "Your learning journey starts here."
      : percent === 100
        ? "Excellent! All tasks are completed."
        : "Every completed task brings you closer to your goal.";

  $("doneCount").textContent = done;
  $("pendingCount").textContent = pending;

  $("studyTime").textContent =
    state.tasks
      .filter(t => t.done)
      .reduce((sum, t) => sum + Number(t.duration), 0)
    + " min";

  $("doneBar").style.width =
    (total ? done / total * 100 : 0) + "%";

  $("pendingBar").style.width =
    (total ? pending / total * 100 : 0) + "%";

  $("subjectProgress").innerHTML = state.subjects.length
    ? state.subjects.map(s => {
        const tasks = state.tasks.filter(
          t => t.subjectId === s.id
        );

        const finished = tasks.filter(t => t.done).length;

        const pct = tasks.length
          ? Math.round(finished / tasks.length * 100)
          : 0;

        return `
          <div>
            <div class="progress-row-head">
              <b>${safe(s.name)}</b>
              <span>${pct}% (${finished}/${tasks.length})</span>
            </div>

            <div class="progress-track">
              <span style="width:${pct}%"></span>
            </div>
          </div>
        `;
      }).join("")
    : `<div class="empty">
        Add subjects to see subject-wise progress.
       </div>`;
}

/* UPDATE ALL SECTIONS */

function renderAll() {
  renderSubjects();
  renderPlanner();
  renderProgress();
  recommendation();
}

/* START APPLICATION */

if (
  state.current &&
  state.users.some(u => u.email === state.current)
) {
  showApp();
} else {
  showAuth();
}
