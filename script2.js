
/* ======================================
   LEARNLY AI - SHARED MULTI-PAGE SCRIPT
   ====================================== */

const $ = (id) => document.getElementById(id);

let subjects = loadData("learnly_subjects", []);
let tasks = loadData("learnly_tasks", []);
let xp = loadData("learnly_xp", 0);

function loadData(key, fallback) {
    try {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : fallback;
    } catch {
        return fallback;
    }
}

function saveData() {
    try {
        localStorage.setItem("learnly_subjects", JSON.stringify(subjects));
        localStorage.setItem("learnly_tasks", JSON.stringify(tasks));
        localStorage.setItem("learnly_xp", String(xp));
    } catch {
        alert("Unable to save data in browser storage.");
    }
}

function id() {
    return Date.now().toString(36) +
        Math.random().toString(36).slice(2, 7);
}

function safe(text) {
    return String(text).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function average(numbers) {
    return numbers.length
        ? numbers.reduce((sum, number) => sum + number, 0) / numbers.length
        : 0;
}

function percent(number) {
    return Number(number).toLocaleString(undefined, {
        maximumFractionDigits: 1
    }) + "%";
}

function predict(subject) {
    // Demonstration formula, not a trained AI model.
    return Math.min(
        100,
        Math.max(0, subject.latest * 0.7 + subject.previous * 0.3)
    );
}

function notify(message) {
    alert(message);
}

/* ======================================
   1. SUBJECT ANALYSIS PAGE
   ====================================== */

function setupSubjectsPage() {
    const form = $("subject-form");
    if (!form) return;

    form.addEventListener("submit", event => {
        event.preventDefault();

        const name = $("subject-name").value.trim();
        const previous = Number($("previous-marks").value);
        const latest = Number($("latest-marks").value);
        const target = Number($("target-marks").value);

        if (!name) {
            notify("Enter a subject name.");
            return;
        }

        if ([previous, latest, target].some(
            mark => !Number.isFinite(mark) || mark < 0 || mark > 100
        )) {
            notify("All marks must be between 0 and 100.");
            return;
        }

        const existing = subjects.find(
            subject => subject.name.toLowerCase() === name.toLowerCase()
        );

        if (existing) {
            existing.previous = previous;
            existing.latest = latest;
            existing.target = target;
            notify("Subject updated!");
        } else {
            subjects.push({
                id: id(),
                name,
                previous,
                latest,
                target
            });
            notify("Subject added!");
        }

        saveData();
        form.reset();
        renderSubjectsPage();
    });

    $("subject-table-body").addEventListener("click", event => {
        const edit = event.target.closest("[data-edit]");
        const remove = event.target.closest("[data-delete]");

        if (edit) {
            const subject = subjects.find(s => s.id === edit.dataset.edit);
            if (!subject) return;

            $("subject-name").value = subject.name;
            $("previous-marks").value = subject.previous;
            $("latest-marks").value = subject.latest;
            $("target-marks").value = subject.target;

            $("subject-name").focus();
            window.scrollTo({ top: 0, behavior: "smooth" });
        }

        if (remove) {
            const subject = subjects.find(s => s.id === remove.dataset.delete);
            if (!subject) return;

            if (!confirm(`Delete ${subject.name}?`)) return;

            subjects = subjects.filter(s => s.id !== subject.id);
            saveData();
            renderSubjectsPage();
            notify("Subject deleted.");
        }
    });

    renderSubjectsPage();
}

function renderSubjectsPage() {
    const body = $("subject-table-body");
    if (!body) return;

    body.innerHTML = "";

    if ($("empty-subjects")) {
        $("empty-subjects").style.display = subjects.length ? "none" : "block";
    }

    subjects.forEach(subject => {
        const status = subject.latest >= 75
            ? ["Strong", "status-good"]
            : subject.latest >= 50
                ? ["Developing", "status-medium"]
                : ["Needs practice", "status-low"];

        const row = document.createElement("tr");

        row.innerHTML = `
      <td>${safe(subject.name)}</td>
      <td>${percent(subject.previous)}</td>
      <td>${percent(subject.latest)}</td>
      <td>${percent(subject.target)}</td>
      <td>${percent(predict(subject))}</td>
      <td><span class="status ${status[1]}">${status[0]}</span></td>
      <td>
        <button class="table-action" data-edit="${subject.id}">Edit</button>
        <button class="table-action delete" data-delete="${subject.id}">Delete</button>
      </td>
    `;

        body.appendChild(row);
    });
}

/* ======================================
   2. SHARED SUBJECT DROPDOWNS
   ====================================== */

function updateSubjectDropdowns() {
    ["task-subject", "answer-subject"].forEach(selectId => {
        const select = $(selectId);
        if (!select) return;

        const oldValue = select.value;
        const defaultText = selectId === "task-subject"
            ? "Choose a subject"
            : "General answer";

        select.innerHTML = "";

        const first = document.createElement("option");
        first.value = "";
        first.textContent = defaultText;
        select.appendChild(first);

        subjects.forEach(subject => {
            const option = document.createElement("option");
            option.value = subject.id;
            option.textContent = subject.name;
            select.appendChild(option);
        });

        if (subjects.some(s => s.id === oldValue)) {
            select.value = oldValue;
        }
    });
}

/* ======================================
   3. OVERVIEW PAGE
   ====================================== */

function setupOverviewPage() {
    if (!$("performance-chart")) return;

    $("average-marks").textContent = subjects.length
        ? percent(average(subjects.map(s => s.latest)))
        : "0%";

    $("predicted-marks").textContent = subjects.length
        ? percent(average(subjects.map(predict)))
        : "0%";

    $("subject-count").textContent = subjects.length;

    const completed = tasks.filter(task => task.completed).length;
    $("completed-count").textContent = completed;

    const chart = $("performance-chart");
    chart.innerHTML = "";

    if (!subjects.length) {
        chart.innerHTML = '<p class="empty-message">Add subjects to see your marks.</p>';
    }

    subjects.forEach(subject => {
        const row = document.createElement("div");
        row.className = "bar-row";

        row.innerHTML = `
      <span class="bar-label">${safe(subject.name)}</span>
      <div class="bar-track">
        <div class="bar-fill" style="width:${subject.latest}%"></div>
      </div>
      <span class="bar-value">${Math.round(subject.latest)}%</span>
    `;

        chart.appendChild(row);
    });

    const weak = $("weak-subjects");
    weak.innerHTML = "";

    [...subjects]
        .sort((a, b) => a.latest - b.latest)
        .slice(0, 3)
        .forEach(subject => {
            const item = document.createElement("div");
            item.className = "weak-item";

            item.innerHTML = `
        <div>
          <strong>${safe(subject.name)}</strong>
          <p>${Math.max(0, subject.target - subject.latest)} points to target</p>
        </div>
        <span class="score-pill">${percent(subject.latest)}</span>
      `;

            weak.appendChild(item);
        });

    if (!subjects.length) {
        weak.innerHTML = '<p class="empty-message">No subject data yet.</p>';
    }

    const recommendations = $("recommendations");
    recommendations.innerHTML = "";

    subjects.slice().sort((a, b) => a.latest - b.latest)
        .slice(0, 4)
        .forEach(subject => {
            const advice = subject.latest < 50
                ? "Review the basics and practice easier questions first."
                : subject.latest < subject.target
                    ? "Revise your mistakes and solve practice questions."
                    : "Your target is reached. Keep revising to maintain progress.";

            const card = document.createElement("div");
            card.className = "recommendation-card";
            card.innerHTML = `
        <h4>📚 ${safe(subject.name)}</h4>
        <p>${advice}</p>
      `;

            recommendations.appendChild(card);
        });

    if (!subjects.length) {
        recommendations.innerHTML = `
      <div class="recommendation-card">
        <h4>🎯 Add your subjects</h4>
        <p>Enter your marks to receive personalized study suggestions.</p>
      </div>
    `;
    }
}

/* ======================================
   4. STUDY PLANNER PAGE
   ====================================== */

function setupStudyPage() {
    const form = $("task-form");
    if (!form) return;

    updateSubjectDropdowns();

    if ($("task-date") && !$("task-date").value) {
        const now = new Date();
        $("task-date").value =
            `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    }

    form.addEventListener("submit", event => {
        event.preventDefault();

        const title = $("task-title").value.trim();
        const subjectId = $("task-subject").value;
        const date = $("task-date").value;
        const duration = Number($("task-duration").value);

        if (!title) {
            notify("Enter a task description.");
            return;
        }

        if (!subjects.some(s => s.id === subjectId)) {
            notify("Add a subject first, then select it.");
            return;
        }

        if (!date || Number.isNaN(Date.parse(date))) {
            notify("Choose a valid date.");
            return;
        }

        if (!Number.isFinite(duration) || duration < 5 || duration > 600) {
            notify("Duration must be between 5 and 600 minutes.");
            return;
        }

        tasks.push({
            id: id(),
            title,
            subjectId,
            date,
            duration,
            completed: false,
            xpAwarded: false
        });

        saveData();
        form.reset();

        $("task-duration").value = 30;
        $("task-date").value = date;

        renderTasksPage();
        notify("Study task added!");
    });

    $("task-list").addEventListener("change", event => {
        const checkbox = event.target.closest("[data-complete]");
        if (!checkbox) return;

        const task = tasks.find(t => t.id === checkbox.dataset.complete);
        if (!task) return;

        task.completed = checkbox.checked;

        if (task.completed && !task.xpAwarded) {
            xp += 10;
            task.xpAwarded = true;
            notify("Task completed! You earned 10 XP.");
        } else {
            notify(task.completed ? "Task completed." : "Task marked pending.");
        }

        saveData();
        renderTasksPage();
    });

    $("task-list").addEventListener("click", event => {
        const button = event.target.closest("[data-task-delete]");
        if (!button) return;

        if (!confirm("Delete this task?")) return;

        tasks = tasks.filter(t => t.id !== button.dataset.taskDelete);
        saveData();
        renderTasksPage();
    });

    renderTasksPage();
}

function renderTasksPage() {
    const list = $("task-list");
    if (!list) return;

    list.innerHTML = "";

    if ($("empty-tasks")) {
        $("empty-tasks").style.display = tasks.length ? "none" : "block";
    }

    tasks.forEach(task => {
        const subject = subjects.find(s => s.id === task.subjectId);
        const row = document.createElement("div");

        row.className = `task-item ${task.completed ? "completed" : ""}`;

        row.innerHTML = `
      <input class="task-checkbox" type="checkbox"
        data-complete="${task.id}" ${task.completed ? "checked" : ""}>
      <div class="task-info">
        <h4>${safe(task.title)}</h4>
        <p>${safe(subject ? subject.name : "Subject removed")} · ${safe(task.date)} · ${task.duration} minutes</p>
      </div>
      <button class="delete-task" data-task-delete="${task.id}">Delete</button>
    `;

        list.appendChild(row);
    });

    $("pending-tasks").textContent =
        tasks.filter(t => !t.completed).length;

    $("planned-minutes").textContent =
        tasks.filter(t => !t.completed)
            .reduce((total, task) => total + task.duration, 0);

    renderResources();
}

function renderResources() {
    const container = $("learning-resources");
    if (!container) return;

    container.innerHTML = "";

    if (!subjects.length) {
        container.innerHTML = '<p class="empty-message">Add a subject to find learning resources.</p>';
        return;
    }

    subjects.forEach(subject => {
        const query = encodeURIComponent(subject.name + " beginner tutorial practice questions");
        const videos = encodeURIComponent(subject.name + " explained for beginners");

        const card = document.createElement("div");
        card.className = "resource-card";

        card.innerHTML = `
      <h4>📖 ${safe(subject.name)}</h4>
      <p>Find lessons and practice questions.</p>
      <a href="https://www.google.com/search?q=${query}" target="_blank" rel="noopener noreferrer">Find study notes ↗</a>
      <br>
      <a href="https://www.youtube.com/results?search_query=${videos}" target="_blank" rel="noopener noreferrer">Find video lessons ↗</a>
    `;

        container.appendChild(card);
    });
}

/* ======================================
   5. PROGRESS & REWARDS PAGE
   ====================================== */

function setupRewardsPage() {
    if (!$("achievements")) return;

    const completed = tasks.filter(t => t.completed).length;

    $("reward-completed").textContent = completed;
    $("xp-total").textContent = `${xp} XP`;

    let level = "Beginner Learner";
    let previousLevel = 0;
    let nextLevel = 50;

    if (xp >= 200) {
        level = "Learning Champion";
        previousLevel = 200;
        nextLevel = 300;
    } else if (xp >= 100) {
        level = "Knowledge Explorer";
        previousLevel = 100;
        nextLevel = 200;
    } else if (xp >= 50) {
        level = "Rising Learner";
        previousLevel = 50;
        nextLevel = 100;
    }

    $("level-name").textContent = level;

    const progress = Math.min(
        100,
        ((xp - previousLevel) / (nextLevel - previousLevel)) * 100
    );

    $("xp-progress").style.width = `${progress}%`;
    $("xp-next-level").textContent =
        `${Math.max(0, nextLevel - xp)} XP to the next level.`;

    const achievements = [
        ["🌱", "First Step", "Complete your first task", completed >= 1],
        ["📚", "Study Starter", "Complete 5 tasks", completed >= 5],
        ["🔥", "Consistency Builder", "Complete 10 tasks", completed >= 10],
        ["🎯", "Goal Setter", "Add your first subject", subjects.length >= 1],
        ["🧠", "Curious Learner", "Track 3 subjects", subjects.length >= 3],
        ["⭐", "Rising Star", "Earn 50 XP", xp >= 50]
    ];

    $("achievement-count").textContent =
        achievements.filter(item => item[3]).length;

    const container = $("achievements");
    container.innerHTML = "";

    achievements.forEach(item => {
        const card = document.createElement("div");
        card.className = `achievement-card ${item[3] ? "unlocked" : "locked"}`;

        card.innerHTML = `
      <div class="achievement-icon">${item[0]}</div>
      <h4>${item[1]}</h4>
      <p>${item[2]}</p>
      <p><strong>${item[3] ? "Unlocked ✓" : "Locked 🔒"}</strong></p>
    `;

        container.appendChild(card);
    });
}

/* ======================================
   6. ANSWER CHECKER PAGE
   ====================================== */

function setupAnswersPage() {
    const form = $("answer-form");
    if (!form) return;

    updateSubjectDropdowns();

    if ($("answer-file")) {
        $("answer-file").addEventListener("change", () => {
            const file = $("answer-file").files[0];

            $("file-name").textContent = file
                ? `Selected: ${file.name}. Uploaded-file analysis is not available in this demo.`
                : "No file selected.";
        });
    }

    form.addEventListener("submit", event => {
        event.preventDefault();

        const answer = $("answer-text").value.trim();
        const question = $("answer-question").value.trim();

        if (!answer) {
            notify("Paste your answer into the text box. Uploaded files are not read yet.");
            return;
        }

        const wordCount = answer.split(/\s+/).filter(Boolean).length;
        const tips = [];

        if (wordCount < 30) {
            tips.push("Add more detail to explain the main idea.");
        }

        if (!/\b(for example|for instance|such as|e\.g\.)\b/i.test(answer)) {
            tips.push("Consider including an example.");
        }

        if (!/\b(because|therefore|this means|as a result|since)\b/i.test(answer)) {
            tips.push("Explain why or how the idea works.");
        }

        if (question) {
            tips.push("Check that your answer addresses every part of the question.");
        }

        tips.push("Review your facts, spelling, grammar and calculations before submitting.");

        $("answer-feedback").innerHTML = `
      <div class="feedback-block">
        <h4>Text summary</h4>
        <p>Approximate word count: <strong>${wordCount}</strong></p>
      </div>
      <div class="feedback-block">
        <h4>Suggestions to improve</h4>
        <ul>${tips.map(tip => `<li>${safe(tip)}</li>`).join("")}</ul>
      </div>
      <p class="small-note">
        This is rule-based writing feedback, not a genuine AI evaluation.
        It does not verify whether the answer is factually correct.
      </p>
    `;

        $("answer-results").classList.remove("hidden");
        $("answer-results").scrollIntoView({ behavior: "smooth" });
    });
}

/* ======================================
   7. RUN ONLY THE CURRENT PAGE'S FEATURES
   ====================================== */

setupSubjectsPage();
setupOverviewPage();
setupStudyPage();
setupRewardsPage();
setupAnswersPage();
