/**
 * SMART CLASSROOM ASSISTANT - AI QUIZ GENERATOR & PLAYER
 * ==========================================================================
 * Parses uploaded note text to generate 3 to 5 multiple-choice questions
 * (supporting live Gemini API key or robust offline matching templates).
 * Features an interactive quiz player with progress tracking and score card.
 */

class QuizController {
    constructor() {
        this.activeQuiz = null;
        this.currentQuestionIndex = 0;
        this.userAnswers = []; // Indexes of selected options
        this.quizTimer = null;
        this.timeLeft = 60; // Total duration in seconds
    }

    init() {
        this.loadNotesSelector();
        this.renderQuizList();
    }

    // Loads available study notes into generator dropdown
    loadNotesSelector() {
        const select = document.getElementById("quiz-source-note");
        if (!select) return;

        const notes = app.db.getTable("notes");
        if (notes.length === 0) {
            select.innerHTML = `<option value="">-- No Notes Available --</option>`;
            return;
        }

        select.innerHTML = notes.map(n => `
            <option value="${n.id}">${n.title}</option>
        `).join("");
    }

    // MAIN GENERATOR ROUTER
    async generateQuiz() {
        const noteId = document.getElementById("quiz-source-note").value;
        if (!noteId) {
            app.showToast("Please select a study note first.", "warning");
            return;
        }

        const notesList = app.db.getTable("notes");
        const note = notesList.find(n => n.id === noteId);
        if (!note) return;

        const difficulty = document.getElementById("quiz-difficulty").value;
        app.showToast(`AI is composing your quiz (${difficulty})...`, "info");

        let questions;
        try {
            questions = await this.fetchAIQuestions(note.content, difficulty);
        } catch (error) {
            console.error("AI Quiz error: ", error);
            // Fallback rule generator
            questions = this.generateOfflineQuestions(note);
        }

        const newQuizPayload = {
            noteId: noteId,
            title: `${note.title} Quiz`,
            subjectId: note.subjectId,
            questions: questions
        };

        try {
            const response = await fetch(`${API_BASE}/quizzes`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newQuizPayload)
            });
            if (response.ok) {
                await app.db.syncAll();
            } else {
                app.showToast("Failed to compile quiz on server.", "danger");
                return;
            }
        } catch (err) {
            app.showToast("Connection error. Could not generate quiz.", "danger");
            return;
        }

        app.showToast("AI Quiz compiled successfully!", "success");
        this.renderQuizList();
    }

    // Fetch questions from Google Gemini API if key is set
    async fetchAIQuestions(text, difficulty) {
        const settings = app.db.getTable("settings") || { geminiKey: "" };
        const key = settings.geminiKey;

        if (!key || !key.startsWith("AIzaSy")) {
            throw new Error("No Gemini Key configured.");
        }

        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`;
        
        const systemPrompt = `You are an AI exam administrator. Create a multiple-choice quiz based on the provided text.
Difficulty: ${difficulty}.
Provide exactly 4 distinct multiple choice questions. Each question must have exactly 4 options.
Include a conceptual explanation explaining why the correct answer is right.
You MUST respond STRICTLY in JSON format matching this schema:
[
  {
    "id": 1,
    "question": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": 0, // 0-based index of correct option
    "explanation": "Why this is correct..."
  },
  ...
]`;

        const requestBody = {
            contents: [{ parts: [{ text: `${systemPrompt}\n\nNote Text:\n${text}` }] }],
            generationConfig: { responseMimeType: "application/json" }
        };

        const response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) throw new Error("HTTP error " + response.status);
        const data = await response.json();
        return JSON.parse(data.candidates[0].content.parts[0].text);
    }

    // Offline parsing MCQ maker
    generateOfflineQuestions(note) {
        const questions = [];
        const summary = note.summary;

        // 1. If note is one of our DEFAULT notes, serve high quality hardcoded concept questions
        if (note.id === "note-1" || note.title.toLowerCase().includes("artificial")) {
            return [
                {
                    id: 1,
                    question: "Which term describes a machine designed to perform a single, specific task?",
                    options: ["Weak AI / Narrow AI", "Strong AI / General AI", "Super-intelligent Machine", "SDLC Model"],
                    correctAnswer: 0,
                    explanation: "Weak AI (Narrow AI) is programmed to focus on one specific function, such as virtual assistants or facial scanners."
                },
                {
                    id: 2,
                    question: "What is Machine Learning (ML)?",
                    options: [
                        "A hardware component of robots",
                        "A subset of AI where systems automatically learn and adapt from data",
                        "A sequential software testing cycle",
                        "A mechanism that hardcodes rules for robots"
                    ],
                    correctAnswer: 1,
                    explanation: "Machine Learning is a subset of AI that allows systems to adapt and learn from data without explicit manual programming."
                },
                {
                    id: 3,
                    question: "Why is ethics critical in modern AI design?",
                    options: [
                        "It improves raw compilation speed",
                        "It prevents data compression issues",
                        "It addresses algorithmic bias and work automation displacement",
                        "It is mandated by local CSS styles"
                    ],
                    correctAnswer: 2,
                    explanation: "Ethics in AI addresses essential societal impacts, such as algorithmic bias and automation displacing human work."
                }
            ];
        }

        if (note.id === "note-2" || note.title.toLowerCase().includes("software") || note.title.toLowerCase().includes("sdlc")) {
            return [
                {
                    id: 1,
                    question: "Which SDLC model is strictly linear and sequential?",
                    options: ["Agile model", "Waterfall model", "V-Model", "Spiral model"],
                    correctAnswer: 1,
                    explanation: "The Waterfall model is a linear sequential flow, where each phase must be completed before the next phase begins."
                },
                {
                    id: 2,
                    question: "What is the primary objective of the SDLC 'Testing' phase?",
                    options: [
                        "Writing raw program code",
                        "Conducting financial feasibility studies",
                        "Uncovering software defects and validating functionalities",
                        "Deploying files to production servers"
                    ],
                    correctAnswer: 2,
                    explanation: "The Testing phase aims to find bugs and ensure the software aligns correctly with customer requirements."
                },
                {
                    id: 3,
                    question: "Which model emphasizes iterative delivery, speed, and customer feedback?",
                    options: ["Waterfall model", "Agile model", "Linear model", "Static design model"],
                    correctAnswer: 1,
                    explanation: "Agile is an iterative, collaborative framework focused on quick increments and continuous feedback."
                }
            ];
        }

        // 2. Otherwise, construct dynamic MCQs using the note's glossary definitions
        if (summary && summary.definitions && summary.definitions.length > 0) {
            summary.definitions.forEach((def, index) => {
                if (index >= 3) return; // Cap questions at 3

                // Distractor options
                const distractors = [
                    "A tool for compiling stylesheet configurations",
                    "A backend server management structure",
                    "An offline database synchronization model",
                    "A method for compressing text file transcripts"
                ];

                // Create options list (correct one at random spot)
                const options = [def.meaning, ...distractors.slice(0, 3)];
                // Shuffle options
                const shuffled = options
                    .map((opt, i) => ({ opt, isCorrect: i === 0 }))
                    .sort(() => Math.random() - 0.5);

                const correctIdx = shuffled.findIndex(o => o.isCorrect);

                questions.push({
                    id: index + 1,
                    question: `According to the lecture summary, what is the definition of '${def.term}'?`,
                    options: shuffled.map(o => o.opt),
                    correctAnswer: correctIdx,
                    explanation: `'${def.term}' refers specifically to: ${def.meaning}`
                });
            });
        }

        // 3. Last fallback if glossary was empty
        if (questions.length === 0) {
            questions.push({
                id: 1,
                question: `What is the main topic discussed in the note '${note.title}'?`,
                options: [
                    `${note.title} core concepts`,
                    "Unrelated CSS styles and selectors",
                    "Setting up database tables",
                    "Evaluating student GPA averages"
                ],
                correctAnswer: 0,
                explanation: "The lecture note centers around explaining concepts relevant to " + note.title
            });
        }

        return questions;
    }

    // Renders the grid of quizzes
    renderQuizList() {
        const container = document.getElementById("quiz-list");
        if (!container) return;

        const quizzes = app.db.getTable("quizzes");
        const scores = app.db.getTable("quiz_scores").filter(s => s.studentId === app.currentUser.id);

        if (quizzes.length === 0) {
            container.innerHTML = `
                <div class="text-center text-muted" style="padding: 40px 0;">
                    <p>No interactive quizzes generated yet. Choose a note on the left and click Generate!</p>
                </div>
            `;
            return;
        }

        container.innerHTML = quizzes.map(q => {
            // Check if this student already took this quiz
            const scoreRecord = scores.find(s => s.quizId === q.id);
            const scoreBadge = scoreRecord 
                ? `<span class="badge badge-success">Attempted: ${scoreRecord.percentage}%</span>` 
                : `<span class="badge badge-warning">Not Attempted</span>`;
            
            const actionBtn = app.currentUser.role === "student"
                ? `<button class="btn" style="padding: 6px 12px; font-size: 0.8rem;" onclick="quiz.startQuiz('${q.id}')">
                    ${scoreRecord ? "Retake Quiz" : "Take Quiz"}
                   </button>`
                : `<button class="btn btn-danger" style="padding: 6px 12px; font-size: 0.8rem;" onclick="quiz.deleteQuiz('${q.id}')">Delete</button>`;

            return `
                <div class="list-item">
                    <div class="item-meta">
                        <span class="item-title">${q.title}</span>
                        <span class="item-subtitle">${q.questions.length} Multiple Choice Questions</span>
                    </div>
                    <div class="flex align-center gap-sm">
                        ${scoreBadge}
                        ${actionBtn}
                    </div>
                </div>
            `;
        }).join("");
    }

    async deleteQuiz(id) {
        try {
            const response = await fetch(`${API_BASE}/quizzes/${id}`, {
                method: 'DELETE'
            });
            if (response.ok) {
                await app.db.syncAll();
                app.showToast("Quiz deleted.", "info");
                this.renderQuizList();
            } else {
                app.showToast("Failed to delete quiz from server.", "danger");
            }
        } catch (err) {
            app.showToast("Connection error.", "danger");
        }
    }

    // ==========================================
    // INTERACTIVE QUIZ PLAYING GAMEENGINE
    // ==========================================
    startQuiz(quizId) {
        const quizzes = app.db.getTable("quizzes");
        const target = quizzes.find(q => q.id === quizId);
        if (!target) return;

        this.activeQuiz = target;
        this.currentQuestionIndex = 0;
        this.userAnswers = [];
        this.timeLeft = target.questions.length * 20; // 20 seconds per question

        // Open modal viewport with instructions
        this.renderActiveQuestion();
        this.startTimer();
    }

    startTimer() {
        if (this.quizTimer) clearInterval(this.quizTimer);
        
        this.updateTimerDisplay();
        this.quizTimer = setInterval(() => {
            this.timeLeft--;
            this.updateTimerDisplay();
            
            if (this.timeLeft <= 0) {
                clearInterval(this.quizTimer);
                app.showToast("Time expired! Submitting your answers.", "danger");
                this.submitQuizAnswers();
            }
        }, 1000);
    }

    updateTimerDisplay() {
        const display = document.getElementById("quiz-timer-counter");
        if (display) {
            display.textContent = `${this.timeLeft}s`;
            // Red alert if under 10 seconds
            if (this.timeLeft < 10) {
                display.style.color = "var(--color-danger)";
            } else {
                display.style.color = "var(--color-primary)";
            }
        }
    }

    // Renders active question view inside the modal
    renderActiveQuestion() {
        const q = this.activeQuiz.questions[this.currentQuestionIndex];
        const progress = Math.round(((this.currentQuestionIndex) / this.activeQuiz.questions.length) * 100);

        const optionsHtml = q.options.map((opt, idx) => `
            <button class="input-field list-item" style="width: 100%; text-align: left; margin-bottom: 10px; cursor: pointer; display: flex; font-weight: 500;" onclick="quiz.selectOption(${idx})">
                <span style="color: var(--color-primary); margin-right: 12px; font-weight: 700;">${String.fromCharCode(65 + idx)}.</span>
                ${opt}
            </button>
        `).join("");

        const content = `
            <div class="flex justify-between align-center" style="margin-bottom: 16px; border-bottom: 1px solid var(--border-color); padding-bottom: 12px;">
                <h3 style="font-family: var(--font-heading);">${this.activeQuiz.title}</h3>
                <div style="background: var(--color-primary-glow); padding: 4px 10px; border-radius: 20px; font-family: var(--font-heading); font-weight: 600; font-size: 0.85rem;">
                    Timer: <span id="quiz-timer-counter">${this.timeLeft}s</span>
                </div>
            </div>

            <!-- Quiz Progress bar -->
            <div style="width: 100%; height: 6px; background: rgba(255,255,255,0.05); border-radius: 10px; margin-bottom: 24px; overflow: hidden;">
                <div style="width: ${progress}%; height: 100%; background: var(--color-primary); transition: var(--transition);"></div>
            </div>

            <p style="font-size: 0.8rem; color: var(--text-muted); text-transform: uppercase; margin-bottom: 8px;">
                Question ${this.currentQuestionIndex + 1} of ${this.activeQuiz.questions.length}
            </p>
            <h4 style="font-family: var(--font-heading); font-size: 1.1rem; font-weight: 600; margin-bottom: 24px; line-height: 1.4;">
                ${q.question}
            </h4>

            <div style="margin-bottom: 24px;">
                ${optionsHtml}
            </div>
        `;

        app.showModal(content);
        this.updateTimerDisplay(); // Ensure timer color correct
    }

    // Handles option selection
    selectOption(index) {
        this.userAnswers.push(index);
        
        // Go to next question or submit
        if (this.currentQuestionIndex < this.activeQuiz.questions.length - 1) {
            this.currentQuestionIndex++;
            this.renderActiveQuestion();
        } else {
            clearInterval(this.quizTimer);
            this.submitQuizAnswers();
        }
    }

    // Submits and scores
    submitQuizAnswers() {
        // If they timed out and missed answers, fill with null
        while (this.userAnswers.length < this.activeQuiz.questions.length) {
            this.userAnswers.push(null);
        }

        let correctCount = 0;
        const total = this.activeQuiz.questions.length;
        
        // Generate details of the answers for display
        const reviewHtml = this.activeQuiz.questions.map((q, idx) => {
            const userAns = this.userAnswers[idx];
            const isCorrect = userAns === q.correctAnswer;
            if (isCorrect) correctCount++;

            let statusText = `<span class="badge badge-success" style="display: inline-block; margin-bottom: 6px;">Correct</span>`;
            if (userAns === null) {
                statusText = `<span class="badge badge-danger" style="display: inline-block; margin-bottom: 6px;">Timed Out / Unanswered</span>`;
            } else if (!isCorrect) {
                statusText = `<span class="badge badge-danger" style="display: inline-block; margin-bottom: 6px;">Incorrect</span>`;
            }

            return `
                <div style="border-bottom: 1px solid var(--border-color); padding: 16px 0;">
                    <p style="font-weight: 600; font-size: 0.95rem; margin-bottom: 8px;">${idx + 1}. ${q.question}</p>
                    ${statusText}
                    <div style="font-size: 0.85rem; margin-top: 4px;">
                        <span style="display:block; margin-bottom: 2px;">Your Answer: <strong style="color: ${isCorrect ? "var(--color-success)" : "var(--color-danger)"}">${userAns !== null ? q.options[userAns] : "None"}</strong></span>
                        <span style="display:block; margin-bottom: 6px;">Correct Answer: <strong style="color: var(--color-success)">${q.options[q.correctAnswer]}</strong></span>
                        <p style="background: rgba(255,255,255,0.02); border-left: 2px solid var(--color-primary); padding: 8px; border-radius: var(--radius-sm); color: var(--text-muted);">${q.explanation}</p>
                    </div>
                </div>
            `;
        }).join("");

        const percentage = Math.round((correctCount / total) * 100);

        // Save score record to server database
        const newScorePayload = {
            studentId: app.currentUser.id,
            quizId: this.activeQuiz.id,
            score: correctCount,
            total: total,
            percentage: percentage
        };

        try {
            const response = await fetch(`${API_BASE}/quiz-scores`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newScorePayload)
            });
            if (response.ok) {
                await app.db.syncAll();
            } else {
                app.showToast("Failed to upload quiz results to server.", "danger");
            }
        } catch (err) {
            console.error("Quiz upload error:", err);
        }

        // Render scorecard modal
        app.showModal(`
            <div style="text-align: center; margin-bottom: 24px; border-bottom: 1px solid var(--border-color); padding-bottom: 20px;">
                <h2 style="font-family: var(--font-heading); margin-bottom: 8px;">Quiz Completed!</h2>
                <div style="font-size: 3.5rem; font-family: var(--font-heading); font-weight: 800; color: ${percentage >= 70 ? "var(--color-success)" : "var(--color-warning)"}">
                    ${percentage}%
                </div>
                <p class="text-muted">You answered ${correctCount} out of ${total} questions correctly</p>
                <button onclick="app.closeModal()" class="btn" style="margin-top: 16px;">Back to Classroom</button>
            </div>
            
            <h3 style="font-family: var(--font-heading); margin-bottom: 12px;">Detailed Report Card</h3>
            <div style="max-height: 40vh; overflow-y: auto; padding-right: 5px;">
                ${reviewHtml}
            </div>
        `);

        // Refresh views
        this.renderQuizList();
        router.renderDashboard();
    }
}

// Global handle instance
const quiz = new QuizController();
