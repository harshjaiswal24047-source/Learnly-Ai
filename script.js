
"use strict";

// =====================================
// 1. SHARED DATA AND STORAGE
// =====================================

const SUBJECT_KEY = "learnly_subjects";
const TASK_KEY = "learnly_tasks";
const XP_KEY = "learnly_xp";

function readData(key, fallback) {
    try {
        const saved = localStorage.getItem(key);
        return saved ? JSON.parse(saved) : fallback;
    } catch (error) {
        return fallback;
    }
}

function getSubjects() {
    return readData(SUBJECT_KEY, []);
}

function saveSubjects(subjects) {
    localStorage.setItem(SUBJECT_KEY, JSON.stringify(subjects));
}

function getTasks() {
    return readData(TASK_KEY, []);
}

function saveTasks(tasks) {
    localStorage.setItem(TASK_KEY, JSON.stringify(tasks));
}

function getXP() {
    return Number(localStorage.getItem(XP_KEY)) || 0;
}

function saveXP(xp) {
    localStorage.setItem(XP_KEY, String(Math.max(0, xp)));
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };
        return entities[char];
    });
}

function percentage(subject) {
    return subject.max > 0
        ? (subject.marks / subject.max) * 100
        : 0;
}

function averageMarks() {
    const subjects = getSubjects();

    if (subjects.length === 0) {
        return 0;
    }

    let total = 0;

    subjects.forEach(function (subject) {
        total += percentage(subject);
    });

    return total / subjects.length;
}

function getLevel() {
    return Math.floor(getXP() / 100) + 1;
}

function getCompletedTasks() {
    return getTasks().filter(function (task) {
        return task.completed;
    }).length;
}

function updateSharedLevel() {
    const topLevel = document.getElementById("topLevel");

    if (topLevel) {
        topLevel.textContent = getLevel();
    }
}

// =====================================
// 2. DASHBOARD
// =====================================

function setupDashboard() {
    const chart = document.getElementById("dashboardChart");

    if (!chart) {
        return;
    }

    const subjects = getSubjects();
    const average = averageMarks();
    const weakSubjects = subjects.filter(function (subject) {
        return percentage(subject) < 60;
    });

    document.getElementById("averageStat").textContent =
        average.toFixed(1) + "%";

    // A simple estimate, not a trained AI prediction.
    document.getElementById("predictionStat").textContent =
        subjects.length ? Math.round(average) + "%" : "--";

    document.getElementById("weakStat").textContent =
        weakSubjects.length;

    document.getElementById("xpStat").textContent =
        getXP() + " XP";

    const advice = document.getElementById("dashboardAdvice");

    if (subjects.length === 0) {
        chart.innerHTML =
            '<p class="empty-message">Add subjects on the Subject Analysis page to see your chart.</p>';

        advice.innerHTML =
            '<p class="empty-message">Start by entering your marks. Your study guidance will appear here.</p>';

        updateSharedLevel();
        return;
    }

    chart.innerHTML = subjects.map(function (subject) {
        const score = percentage(subject);
        const safeName = escapeHTML(subject.name);

        return `
            <div class="chart-row">
                <span class="chart-label">${safeName}</span>
                <div class="chart-track">
                    <div class="chart-fill"
                         style="--bar-width:${Math.max(0, Math.min(100, score))}%"
                    </div>
                </div>
                <span class="chart-value">${score.toFixed(0)}%</span>
            </div>
        `;
    }).join("");

    if (weakSubjects.length > 0) {
        advice.innerHTML = `
            <p><strong>Focus on these subjects first:</strong></p>
            <ul>
                ${weakSubjects.map(function (subject) {
            return `<li>${escapeHTML(subject.name)}: ${percentage(subject).toFixed(0)}%</li>`;
        }).join("")}
            </ul>
            <p>Revise the basics, practice questions, and review your mistakes.</p>
        `;
    } else {
        advice.innerHTML = `
            <p>🌟 Great work! Your current subject scores are all at least 60%.</p>
            <p>Keep practicing and aim to improve your strongest topics too.</p>
        `;
    }

    updateSharedLevel();
}

// =====================================
// 3. SUBJECT ANALYSIS
// =====================================


(function setupFocusTimer() {
    const timer = document.getElementById("focusTimer");

    if (!timer) return;

    const minutesInput = document.getElementById("focusMinutes");
    const startButton = document.getElementById("focusStart");
    const pauseButton = document.getElementById("focusPause");
    const resetButton = document.getElementById("focusReset");
    const goalInput = document.getElementById("focusGoal");
    const message = document.getElementById("focusMessage");

    let remaining = 0;
    let intervalId = null;
    let sessionStarted = false;

    function showTime() {
        const minutes = Math.floor(remaining / 60);
        const seconds = remaining % 60;

        timer.textContent =
            String(minutes).padStart(2, "0") + ":" +
            String(seconds).padStart(2, "0");
    }

    function pauseTimer() {
        if (intervalId !== null) {
            clearInterval(intervalId);
            intervalId = null;
        }
    }

    startButton.addEventListener("click", function () {
        if (intervalId !== null || remaining <= 0) return;

        if (!sessionStarted) {
            const duration = Number(minutesInput.value);

            if (!Number.isInteger(duration) ||
                duration < 1 || duration > 180) {
                message.textContent =
                    "Enter a whole number between 1 and 180 minutes.";
                minutesInput.focus();
                return;
            }

            remaining = duration * 60;
            sessionStarted = true;
            showTime();

            const goal = goalInput.value.trim();

            message.textContent = goal
                ? "Focusing on: " + goal
                : "Your focus session has started. Keep going!";
        } else {
            message.textContent = "Focus session resumed. Keep going!";
        }

        intervalId = setInterval(function () {
            remaining--;
            showTime();

            if (remaining <= 0) {
                pauseTimer();
                remaining = 0;
                sessionStarted = false;
                showTime();

                message.textContent =
                    "Session complete! Great work. Take a short break.";

                alert("Focus session complete! Well done.");
            }
        }, 1000);
    });

    pauseButton.addEventListener("click", function () {
        if (intervalId !== null) {
            pauseTimer();
            message.textContent =
                "Session paused. Press Start to continue.";
        }
    });

    resetButton.addEventListener("click", function () {
        pauseTimer();

        const duration = Number(minutesInput.value);

        if (Number.isInteger(duration) &&
            duration >= 1 && duration <= 180) {
            remaining = duration * 60;
        } else {
            remaining = 25 * 60;
        }

        sessionStarted = false;
        showTime();

        message.textContent =
            "Timer reset. Choose your duration and press Start.";
    });

    minutesInput.addEventListener("change", function () {
        if (!sessionStarted && intervalId === null) {
            const duration = Number(minutesInput.value);

            if (Number.isInteger(duration) &&
                duration >= 1 && duration <= 180) {
                remaining = duration * 60;
                showTime();
            }
        }
    });

    showTime();
})();


function renderSubjects() {
    const table = document.getElementById("subjectTable");
    const advice = document.getElementById("subjectAdvice");
    const subjects = getSubjects();

    if (!table) {
        return;
    }

    if (subjects.length === 0) {
        table.innerHTML =
            '<tr><td colspan="5">No subjects added yet. Add one above.</td></tr>';

        advice.innerHTML =
            '<p class="empty-message">Enter your marks to receive improvement suggestions.</p>';
        return;
    }

    table.innerHTML = subjects.map(function (subject) {
        const score = percentage(subject);

        let status = "Needs improvement";
        let statusClass = "status-low";

        if (score >= 80) {
            status = "Strong";
            statusClass = "status-good";
        } else if (score >= 60) {
            status = "Developing";
            statusClass = "status-medium";
        }

        return `
            <tr>
                <td>${escapeHTML(subject.name)}</td>
                <td>${subject.marks} / ${subject.max}</td>
                <td>${score.toFixed(1)}%</td>
                <td><span class="status ${statusClass}">${status}</span></td>
                <td>
                    <button class="table-action"
                        type="button"
                        data-delete-subject="${subject.id}">
                        Delete
                    </button>
                </td>
            </tr>
        `;
    }).join("");

    table.querySelectorAll("[data-delete-subject]").forEach(function (button) {
        button.addEventListener("click", function () {
            const id = Number(button.dataset.deleteSubject);

            if (confirm("Delete this subject and its marks?")) {
                saveSubjects(getSubjects().filter(function (subject) {
                    return subject.id !== id;
                }));

                renderSubjects();
            }
        });
    });

    const sorted = [...subjects].sort(function (a, b) {
        return percentage(a) - percentage(b);
    });

    advice.innerHTML = sorted.map(function (subject) {
        const score = percentage(subject);

        let message;

        if (score < 60) {
            message = "Priority: revise the fundamentals, solve short practice questions, and review errors.";
        } else if (score < 80) {
            message = "Practice medium-difficulty questions and focus on topics where you lose marks.";
        } else {
            message = "Maintain your progress with revision and challenging practice questions.";
        }

        return `
            <div class="feedback-block">
                <strong>${escapeHTML(subject.name)} — ${score.toFixed(1)}%</strong>
                <p>${message}</p>
            </div>
        `;
    }).join("");
}

// =====================================
// 4. STUDY PLANNER AND RESOURCES
// =====================================

function setupStudyPage() {
    const form = document.getElementById("taskForm");

    if (!form) {
        return;
    }

    const taskDate = document.getElementById("taskDate");
    taskDate.value = new Date().toISOString().slice(0, 10);

    populateSubjectOptions();

    form.addEventListener("submit", function (event) {
        event.preventDefault();

        const name = document.getElementById("taskName").value.trim();
        const subject = document.getElementById("taskSubject").value;
        const date = taskDate.value;

        if (!name || !subject || !date) {
            alert("Please complete all task fields.");
            return;
        }

        const tasks = getTasks();

        tasks.push({
            id: Date.now(),
            name: name,
            subject: subject,
            date: date,
            completed: false
        });

        saveTasks(tasks);
        form.reset();
        taskDate.value = new Date().toISOString().slice(0, 10);

        populateSubjectOptions();
        renderTasks();
    });

    document.getElementById("resourceButton").addEventListener(
        "click", showResources
    );

    document.getElementById("practiceButton").addEventListener(
        "click", generatePractice
    );

    renderTasks();
    updateStudyXP();
}

function populateSubjectOptions() {
    const subjects = getSubjects();

    ["taskSubject", "resourceSubject", "practiceSubject", "answerSubject"]
        .forEach(function (id) {
            const select = document.getElementById(id);

            if (!select) {
                return;
            }

            const previous = select.value;

            select.innerHTML =
                '<option value="">Choose a subject</option>' +
                subjects.map(function (subject) {
                    const safe = escapeHTML(subject.name);
                    return `<option value="${safe}">${safe}</option>`;
                }).join("");

            if (subjects.some(function (subject) {
                return subject.name === previous;
            })) {
                select.value = previous;
            }
        });
}

function renderTasks() {
    const list = document.getElementById("taskList");

    if (!list) {
        return;
    }

    const tasks = getTasks();

    if (tasks.length === 0) {
        list.innerHTML =
            '<p class="empty-message">No tasks yet. Create your first study task.</p>';
        return;
    }

    list.innerHTML = tasks.map(function (task) {
        return `
            <div class="task-item">
                <div class="task-left">
                    <input type="checkbox"
                        data-complete-task="${task.id}"
                        ${task.completed ? "checked" : ""}
                        aria-label="Mark task complete">

                    <div>
                        <strong class="${task.completed ? "task-completed" : ""}">
                            ${escapeHTML(task.name)}
                        </strong>
                        <p>${escapeHTML(task.subject)} · ${escapeHTML(task.date)}</p>
                        <p>${task.completed ? "Completed ✓" : "Reward: 10 XP"}</p>
                    </div>
                </div>

                <button class="table-action"
                    type="button"
                    data-delete-task="${task.id}">
                    Delete
                </button>
            </div>
        `;
    }).join("");

    list.querySelectorAll("[data-complete-task]").forEach(function (checkbox) {
        checkbox.addEventListener("change", function () {
            const id = Number(checkbox.dataset.completeTask);
            const tasks = getTasks();
            const task = tasks.find(function (item) {
                return item.id === id;
            });

            if (!task) {
                return;
            }

            // XP is awarded once per task, avoiding repeat XP farming.
            if (checkbox.checked && !task.completed) {
                saveXP(getXP() + 10);
            }

            task.completed = checkbox.checked;
            saveTasks(tasks);
            renderTasks();
            updateStudyXP();
        });
    });

    list.querySelectorAll("[data-delete-task]").forEach(function (button) {
        button.addEventListener("click", function () {
            const id = Number(button.dataset.deleteTask);

            if (confirm("Delete this task? Earned XP will remain.")) {
                saveTasks(getTasks().filter(function (task) {
                    return task.id !== id;
                }));

                renderTasks();
                updateStudyXP();
            }
        });
    });
}

function updateStudyXP() {
    const element = document.getElementById("studyXP");

    if (element) {
        element.textContent = getXP() + " XP";
    }

    updateSharedLevel();
}

function showResources() {
    const subject = document.getElementById("resourceSubject").value;
    const results = document.getElementById("resourceResults");

    if (!subject) {
        results.innerHTML =
            '<p class="empty-message">Choose a subject first.</p>';
        return;
    }

    const query = encodeURIComponent(subject + " lessons practice");
    const resources = [
        {
            title: "Khan Academy",
            description: "Free lessons and practice in many school and college subjects.",
            url: "https://www.khanacademy.org/"
        },
        {
            title: "YouTube learning search",
            description: "Find video explanations and worked examples for " + subject + ".",
            url: "https://www.youtube.com/results?search_query=" + query
        },
        {
            title: "Open course materials",
            description: "Search open educational materials and courses.",
            url: "https://www.open.edu/openlearn/"
        },
        {
            title: "Practice questions",
            description: "Search for exercises and worked examples for " + subject + ".",
            url: "https://www.google.com/search?q=" + query
        }
    ];

    results.innerHTML = resources.map(function (resource) {
        return `
            <article class="resource-card">
                <h3>${escapeHTML(resource.title)}</h3>
                <p>${escapeHTML(resource.description)}</p>
                <a href="${resource.url}" target="_blank" rel="noopener noreferrer">
                    Open resource ↗
                </a>
            </article>
        `;
    }).join("");
}

function generatePractice() {
    const subject = document.getElementById("practiceSubject").value;
    const result = document.getElementById("practiceResult");

    if (!subject) {
        result.textContent = "Choose a subject first.";
        return;
    }

    result.innerHTML = `
        <h3>Practice activity: ${escapeHTML(subject)}</h3>
        <ol>
            <li>Write down three important concepts from your latest lesson.</li>
            <li>Solve five questions without looking at your notes.</li>
            <li>Check your answers and mark every mistake.</li>
            <li>Explain one difficult concept in your own words.</li>
        </ol>
        <p><strong>Reflection:</strong> Which question took you the longest, and why?</p>
        <p class="small-note">This activity is generated from a built-in template, not from a live AI model.</p>
    `;
}

// =====================================
// 5. PROGRESS AND ACHIEVEMENTS
// =====================================

function setupRewardsPage() {
    const grid = document.getElementById("achievementGrid");

    if (!grid) {
        return;
    }

    const xp = getXP();
    const level = getLevel();
    const completed = getCompletedTasks();
    const progress = xp % 100;

    document.getElementById("rewardLevel").textContent = level;
    document.getElementById("rewardXP").textContent = xp + " XP";
    document.getElementById("totalXP").textContent = xp + " XP";
    document.getElementById("completedTasks").textContent = completed;
    document.getElementById("levelProgress").style.width = progress + "%";
    document.getElementById("levelCaption").textContent =
        (100 - progress) + " XP to the next level";

    const achievements = [
        {
            title: "First Steps",
            icon: "🌱",
            description: "Complete your first study task.",
            unlocked: completed >= 1
        },
        {
            title: "Getting Started",
            icon: "📚",
            description: "Complete five study tasks.",
            unlocked: completed >= 5
        },
        {
            title: "Study Champion",
            icon: "🏆",
            description: "Complete ten study tasks.",
            unlocked: completed >= 10
        },
        {
            title: "Century Club",
            icon: "💯",
            description: "Earn 100 XP.",
            unlocked: xp >= 100
        },
        {
            title: "Dedicated Learner",
            icon: "🔥",
            description: "Earn 250 XP.",
            unlocked: xp >= 250
        },
        {
            title: "Rising Star",
            icon: "🌟",
            description: "Reach level 5.",
            unlocked: level >= 5
        }
    ];

    const unlockedCount = achievements.filter(function (item) {
        return item.unlocked;
    }).length;

    document.getElementById("badgeCount").textContent = unlockedCount;

    grid.innerHTML = achievements.map(function (item) {
        return `
            <article class="achievement-card ${item.unlocked ? "unlocked" : "locked"}">
                <div class="achievement-icon">${item.icon}</div>
                <h3>${item.title}</h3>
                <p>${item.description}</p>
                <strong>${item.unlocked ? "Unlocked ✓" : "Locked 🔒"}</strong>
            </article>
        `;
    }).join("");

    document.getElementById("rewardProgressDetails").innerHTML = `
        <p>You have completed <strong>${completed}</strong> study tasks.</p>
        <p>Your current level is <strong>${level}</strong>.</p>
        <p>Complete study tasks regularly to earn XP and unlock more achievements.</p>
    `;

    updateSharedLevel();
}

// =====================================
// 6. ANSWER COPY FEEDBACK DEMO
// =====================================

function setupAnswerPage() {
    const form = document.getElementById("answerForm");

    if (!form) {
        return;
    }

    const fileInput = document.getElementById("answerFile");

    fileInput.addEventListener("change", function () {
        const file = fileInput.files[0];
        const info = document.getElementById("fileInfo");

        if (!file) {
            info.textContent = "Accepted formats: PDF, PNG, JPG, and TXT.";
            return;
        }

        const maxBytes = 10 * 1024 * 1024;

        if (file.size > maxBytes) {
            info.textContent = "File too large. Please choose a file under 10 MB.";
            fileInput.value = "";
            return;
        }

        info.textContent =
            "Selected: " + file.name +
            ". This demo does not automatically read uploaded files.";
    });

    form.addEventListener("submit", function (event) {
        event.preventDefault();

        const subject = document.getElementById("answerSubject").value;
        const question = document.getElementById("answerQuestion").value.trim();
        const maxMarks = Number(document.getElementById("answerMaxMarks").value);
        const marksText = document.getElementById("answerMarks").value;
        const answer = document.getElementById("answerText").value.trim();
        const scheme = document.getElementById("markingScheme").value.trim();
        const file = fileInput.files[0];
        const feedback = document.getElementById("answerFeedback");

        if (!subject || !question || !file) {
            alert("Choose a subject, enter the question, and select an answer-copy file.");
            return;
        }

        if (!Number.isFinite(maxMarks) || maxMarks <= 0) {
            alert("Enter a valid maximum mark.");
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            alert("Please choose a file under 10 MB.");
            return;
        }

        let marksMessage = "";
        const marks = marksText === "" ? null : Number(marksText);

        if (marks !== null) {
            if (!Number.isFinite(marks) || marks < 0 || marks > maxMarks) {
                alert("Your estimated marks must be between 0 and the maximum marks.");
                return;
            }

            marksMessage = `
                <p><strong>Your entered marks:</strong> ${marks} / ${maxMarks}
                (${(marks / maxMarks * 100).toFixed(1)}%).</p>
            `;
        }

        if (!answer) {
            feedback.innerHTML = `
                <h3>File selected successfully</h3>
                <p>We have your question and file name, but this demo cannot read the uploaded file itself.</p>
                <p>Paste your answer text into the text box and submit again for basic feedback.</p>
                ${marksMessage}
            `;
            return;
        }

        const wordCount = answer.split(/\s+/).filter(Boolean).length;
        const sentences = answer.split(/[.!?]+/).filter(function (part) {
            return part.trim().length > 0;
        });

        const improvementPoints = [];

        if (wordCount < 30) {
            improvementPoints.push(
                "Your answer is quite short. Add relevant explanation and supporting details where the question requires them."
            );
        }

        if (sentences.length < 3) {
            improvementPoints.push(
                "Consider organizing your answer into clear steps or paragraphs."
            );
        }

        if (!/[.!?]$/.test(answer.trim())) {
            improvementPoints.push(
                "Check punctuation and finish complete sentences clearly."
            );
        }

        if (scheme) {
            const keyPoints = scheme.split(/[\n,;]+/)
                .map(function (point) {
                    return point.trim();
                })
                .filter(Boolean);

            const missing = keyPoints.filter(function (point) {
                return !answer.toLowerCase().includes(point.toLowerCase());
            });

            if (missing.length > 0) {
                improvementPoints.push(
                    "Review these marking-scheme points; their exact wording was not found in your answer: " +
                    missing.map(escapeHTML).join(", ") + ". Check whether you covered them using different words."
                );
            } else {
                improvementPoints.push(
                    "Your answer contains the entered marking-scheme phrases. Check that each point is explained accurately."
                );
            }
        } else {
            improvementPoints.push(
                "Add a marking scheme or model answer to make the feedback more relevant to the question."
            );
        }

        feedback.innerHTML = `
            <h3>Feedback for ${escapeHTML(subject)}</h3>
            <p><strong>Question:</strong> ${escapeHTML(question)}</p>
            <p><strong>Answer length:</strong> ${wordCount} words.</p>
            ${marksMessage}
            <h3>Ways to improve</h3>
            <ul>
                ${improvementPoints.map(function (point) {
            return `<li>${point}</li>`;
        }).join("")}
            </ul>
            <h3>Suggested next steps</h3>
            <ol>
                <li>Compare your answer with reliable course notes or your teacher's marking scheme.</li>
                <li>Correct any missing concepts and include a relevant example when appropriate.</li>
                <li>Rewrite the answer in your own words and practice another similar question.</li>
            </ol>
            <p class="small-note">
                This is basic text-based guidance, not an AI assessment of factual correctness.
                No reliable mark is calculated automatically.
            </p>
        `;
    });
}

// =====================================
// 7. START THE FEATURES ON EACH PAGE
// =====================================


document.addEventListener("DOMContentLoaded", function () {
    populateSubjectOptions();

    setupDashboard();
    setupSubjectsPage();
    setupStudyPage();
    setupRewardsPage();
    setupAnswerPage();

    updateSharedLevel();
});

/* =================================
   FOCUS MODE TIMER
================================= */


(function setupFocusTimer() {
    const timer = document.getElementById("focusTimer");

    // Run only if the Focus Mode timer exists on this page
    if (!timer) return;

    const minutesInput = document.getElementById("focusMinutes");
    const startButton = document.getElementById("focusStart");
    const pauseButton = document.getElementById("focusPause");
    const resetButton = document.getElementById("focusReset");
    const goalInput = document.getElementById("focusGoal");
    const message = document.getElementById("focusMessage");

    let remaining = 0;
    let intervalId = null;
    let sessionStarted = false;

    // Display the remaining time
    function showTime() {
        const minutes = Math.floor(remaining / 60);
        const seconds = remaining % 60;

        timer.textContent =
            String(minutes).padStart(2, "0") + ":" +
            String(seconds).padStart(2, "0");
    }

    // Stop the countdown
    function pauseTimer() {
        if (intervalId !== null) {
            clearInterval(intervalId);
            intervalId = null;
        }
    }

    // Read and validate the duration entered by the user
    function getDuration() {
        const duration = Number(minutesInput.value);

        if (
            minutesInput.value.trim() === "" ||
            !Number.isInteger(duration) ||
            duration < 1 ||
            duration > 180
        ) {
            message.textContent =
                "Please enter a whole number from 1 to 180 minutes.";
            minutesInput.focus();
            return null;
        }

        return duration;
    }

    // Start or resume the timer
    startButton.addEventListener("click", function () {
        if (intervalId !== null) return;

        // A new session starts from the user's chosen duration
        if (!sessionStarted) {
            const duration = getDuration();

            if (duration === null) return;

            remaining = duration * 60;
            sessionStarted = true;
            showTime();

            const goal = goalInput.value.trim();

            message.textContent = goal
                ? "Focusing on: " + goal
                : "Your focus session has started. Keep going!";
        } else {
            message.textContent =
                "Focus session resumed. Keep going!";
        }

        intervalId = setInterval(function () {
            remaining--;
            showTime();

            if (remaining <= 0) {
                pauseTimer();
                remaining = 0;
                sessionStarted = false;
                showTime();

                message.textContent =
                    "Session complete! Great work. Take a short break.";

                alert("Focus session complete! Well done.");
            }
        }, 1000);
    });

    // Pause the timer
    pauseButton.addEventListener("click", function () {
        if (intervalId !== null) {
            pauseTimer();

            message.textContent =
                "Session paused. Press Start to continue.";
        }
    });

    // Reset the timer using the currently entered duration
    resetButton.addEventListener("click", function () {
        pauseTimer();

        const duration = getDuration();

        if (duration === null) {
            remaining = 0;
            sessionStarted = false;
            showTime();
            return;
        }

        remaining = duration * 60;
        sessionStarted = false;
        showTime();

        message.textContent =
            "Timer reset. Press Start when you are ready.";
    });

    // Update the display immediately when the duration changes
    minutesInput.addEventListener("input", function () {
        if (!sessionStarted && intervalId === null) {
            const duration = Number(minutesInput.value);

            if (
                minutesInput.value.trim() !== "" &&
                Number.isInteger(duration) &&
                duration >= 1 &&
                duration <= 180
            ) {
                remaining = duration * 60;
            } else {
                remaining = 0;
            }

            showTime();
        }
    });

    // Initial display: do not default to 25 minutes
    showTime();
})();
