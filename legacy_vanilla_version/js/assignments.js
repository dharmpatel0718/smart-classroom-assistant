/**
 * SMART CLASSROOM ASSISTANT - ASSIGNMENT CENTER
 * ==========================================================================
 * Manages coursework publication, student submissions, and teacher evaluation.
 * Supports text input responses and custom grading modals.
 */

class AssignmentController {
    init() {
        this.renderView();
    }

    renderView() {
        const role = app.currentUser.role;
        const teacherControls = document.getElementById("teacher-assignment-controls");
        
        if (role === "teacher") {
            if (teacherControls) teacherControls.classList.remove("hidden");
            this.renderTeacherAssignments();
        } else {
            if (teacherControls) teacherControls.classList.add("hidden");
            this.renderStudentAssignments();
        }
    }

    // ==========================================
    // TEACHER ACTIONS
    // ==========================================
    showCreateModal() {
        const courses = app.db.getTable("courses");
        const optionsHtml = courses.map(c => `<option value="${c.id}">${c.code} - ${c.name}</option>`).join("");
        
        const content = `
            <h2 style="font-family: var(--font-heading); margin-bottom: 20px;">Create New Assignment</h2>
            <form onsubmit="assignments.handleCreate(event)">
                <div class="form-group">
                    <label class="form-label" for="asm-title">Assignment Title</label>
                    <input type="text" id="asm-title" class="input-field" placeholder="e.g. SDLC Waterfall Report" required>
                </div>
                <div class="form-group">
                    <label class="form-label" for="asm-course">Select Course</label>
                    <select id="asm-course" class="input-field" required>
                        ${optionsHtml}
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label" for="asm-duedate">Due Date</label>
                    <input type="date" id="asm-duedate" class="input-field" required>
                </div>
                <div class="form-group">
                    <label class="form-label" for="asm-points">Max Points</label>
                    <input type="number" id="asm-points" class="input-field" min="1" max="100" value="100" required>
                </div>
                <div class="form-group">
                    <label class="form-label" for="asm-desc">Instructions</label>
                    <textarea id="asm-desc" class="input-field" rows="5" placeholder="Write instructions for the student here..." required></textarea>
                </div>
                <button type="submit" class="btn" style="width: 100%; margin-top: 10px;">Create Assignment</button>
            </form>
        `;
        app.showModal(content);
    }

    async handleCreate(e) {
        e.preventDefault();

        const title = document.getElementById("asm-title").value.trim();
        const courseId = document.getElementById("asm-course").value;
        const dueDate = document.getElementById("asm-duedate").value;
        const maxPoints = parseInt(document.getElementById("asm-points").value, 10);
        const description = document.getElementById("asm-desc").value.trim();

        if (!title || !description || !dueDate) return;

        const payload = {
            title,
            description,
            courseId,
            dueDate,
            maxPoints
        };

        try {
            const response = await fetch(`${API_BASE}/assignments`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (response.ok) {
                await app.db.syncAll();
                app.closeModal();
                app.showToast("Assignment published successfully!", "success");
                this.renderTeacherAssignments();
                router.renderDashboard();
            } else {
                app.showToast("Failed to create assignment on server.", "danger");
            }
        } catch (err) {
            app.showToast("Connection error.", "danger");
        }
    }

    // Renders active assignments and pending student work for grading
    renderTeacherAssignments() {
        const assignmentsList = app.db.getTable("assignments");
        const submissions = app.db.getTable("submissions");
        const activeContainer = document.getElementById("active-assignments-list");
        const evaluatedContainer = document.getElementById("evaluated-assignments-list");

        // 1. Render Active list created by teachers
        if (assignmentsList.length === 0) {
            activeContainer.innerHTML = `<p class="text-muted text-center" style="padding: 20px;">No assignments created yet.</p>`;
        } else {
            activeContainer.innerHTML = assignmentsList.map(a => {
                const subCount = submissions.filter(s => s.assignmentId === a.id).length;
                return `
                    <div class="list-item">
                        <div class="item-meta">
                            <span class="item-title">${a.title}</span>
                            <span class="item-subtitle">Due: ${a.dueDate} | Max Points: ${a.maxPoints}</span>
                        </div>
                        <span class="badge badge-primary">${subCount} Submitted</span>
                    </div>
                `;
            }).join("");
        }

        // 2. Render student submissions pending evaluation or graded
        if (submissions.length === 0) {
            evaluatedContainer.innerHTML = `<p class="text-muted text-center" style="padding: 20px;">No student work submitted yet.</p>`;
        } else {
            evaluatedContainer.innerHTML = submissions.map(sub => {
                const asm = assignmentsList.find(a => a.id === sub.assignmentId);
                const title = asm ? asm.title : "Deleted Assignment";
                
                const actionBadge = sub.graded
                    ? `<span class="badge badge-success">Graded: ${sub.grade}/${asm ? asm.maxPoints : 100}</span>`
                    : `<button class="btn" style="padding: 4px 10px; font-size: 0.75rem;" onclick="assignments.showGradeModal('${sub.id}')">Grade Work</button>`;

                return `
                    <div class="list-item">
                        <div class="item-meta">
                            <span class="item-title">${sub.studentName} - ${title}</span>
                            <span class="item-subtitle">Submitted: ${sub.submittedDate}</span>
                        </div>
                        <div>
                            ${actionBadge}
                        </div>
                    </div>
                `;
            }).join("");
        }
    }

    // Opens grading overlay modal for teachers
    showGradeModal(subId) {
        const submissions = app.db.getTable("submissions");
        const sub = submissions.find(s => s.id === subId);
        if (!sub) return;

        const assignmentsList = app.db.getTable("assignments");
        const asm = assignmentsList.find(a => a.id === sub.assignmentId);
        const maxPts = asm ? asm.maxPoints : 100;

        const content = `
            <h2 style="font-family: var(--font-heading); margin-bottom: 4px;">Grade Homework Submission</h2>
            <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 20px;">
                Student: ${sub.studentName} | Task: ${asm ? asm.title : "General"}
            </p>

            <div style="background: rgba(0,0,0,0.15); padding: 16px; border-radius: var(--radius-md); border: 1px solid var(--border-color); margin-bottom: 20px; font-size: 0.95rem; line-height: 1.5; max-height: 200px; overflow-y: auto;">
                <strong>Student Answer Response:</strong>
                <p style="white-space: pre-wrap; margin-top: 8px; color: var(--text-muted);">${sub.content}</p>
            </div>

            <form onsubmit="assignments.handleGrade(event, '${subId}')">
                <div class="form-group">
                    <label class="form-label" for="grade-value">Assign Score (Out of ${maxPts})</label>
                    <input type="number" id="grade-value" class="input-field" min="0" max="${maxPts}" required>
                </div>
                <div class="form-group">
                    <label class="form-label" for="grade-feedback">Teacher Feedback Comments</label>
                    <textarea id="grade-feedback" class="input-field" rows="4" placeholder="Well written! Great structure..." required></textarea>
                </div>
                <button type="submit" class="btn" style="width: 100%; margin-top: 10px;">Post Evaluation</button>
            </form>
        `;
        app.showModal(content);
    }

    async handleGrade(e, subId) {
        e.preventDefault();

        const grade = parseInt(document.getElementById("grade-value").value, 10);
        const feedback = document.getElementById("grade-feedback").value.trim();

        try {
            const response = await fetch(`${API_BASE}/submissions/${subId}/grade`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ grade, feedback })
            });
            if (response.ok) {
                await app.db.syncAll();
                app.closeModal();
                app.showToast(`Graded successfully!`, "success");
                this.renderTeacherAssignments();
                router.renderDashboard();
            } else {
                app.showToast("Failed to post grades on server.", "danger");
            }
        } catch (err) {
            app.showToast("Connection error.", "danger");
        }
    }

    // ==========================================
    // STUDENT ACTIONS
    // ==========================================
    renderStudentAssignments() {
        const assignmentsList = app.db.getTable("assignments");
        const submissions = app.db.getTable("submissions").filter(s => s.studentId === app.currentUser.id);
        const activeContainer = document.getElementById("active-assignments-list");
        const evaluatedContainer = document.getElementById("evaluated-assignments-list");

        // 1. Render pending homework list
        // Filter out assignments the student has already submitted
        const pending = assignmentsList.filter(a => !submissions.some(s => s.assignmentId === a.id));

        if (pending.length === 0) {
            activeContainer.innerHTML = `
                <div class="text-center text-muted" style="padding: 30px 0;">
                    <p style="color: var(--color-success);">🎉 All assignments completed!</p>
                </div>
            `;
        } else {
            activeContainer.innerHTML = pending.map(a => `
                <div class="list-item">
                    <div class="item-meta">
                        <span class="item-title">${a.title}</span>
                        <span class="item-subtitle">Due: ${a.dueDate} | Max Points: ${a.maxPoints}</span>
                        <span style="font-size: 0.8rem; color: var(--text-muted); margin-top: 4px;">${a.description}</span>
                    </div>
                    <button class="btn" style="padding: 6px 12px; font-size: 0.8rem;" onclick="assignments.showSubmitModal('${a.id}')">Submit Work</button>
                </div>
            `).join("");
        }

        // 2. Render submitted homework list
        if (submissions.length === 0) {
            evaluatedContainer.innerHTML = `<p class="text-muted text-center" style="padding: 20px;">No submissions logged.</p>`;
        } else {
            evaluatedContainer.innerHTML = submissions.map(sub => {
                const asm = assignmentsList.find(a => a.id === sub.assignmentId);
                const title = asm ? asm.title : "General";
                
                let badge = `<span class="badge badge-warning">Pending Review</span>`;
                let viewFeedbackBtn = "";
                if (sub.graded) {
                    badge = `<span class="badge badge-success">Graded: ${sub.grade}/${asm ? asm.maxPoints : 100}</span>`;
                    viewFeedbackBtn = `<button class="btn btn-secondary" style="padding: 4px 10px; font-size: 0.75rem;" onclick="assignments.viewFeedback('${sub.id}')">Feedback</button>`;
                }

                return `
                    <div class="list-item">
                        <div class="item-meta">
                            <span class="item-title">${title}</span>
                            <span class="item-subtitle">Submitted: ${sub.submittedDate}</span>
                        </div>
                        <div class="flex align-center gap-sm">
                            ${badge}
                            ${viewFeedbackBtn}
                        </div>
                    </div>
                `;
            }).join("");
        }
    }

    // Opens submissions submission form modal for students
    showSubmitModal(asmId) {
        const assignmentsList = app.db.getTable("assignments");
        const asm = assignmentsList.find(a => a.id === asmId);
        if (!asm) return;

        const content = `
            <h2 style="font-family: var(--font-heading); margin-bottom: 4px;">Submit Coursework</h2>
            <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 20px;">Task: ${asm.title}</p>
            
            <div style="background: rgba(0,0,0,0.1); padding: 12px; border-radius: var(--radius-sm); border: 1px solid var(--border-color); margin-bottom: 20px; font-size: 0.85rem; color: var(--text-muted);">
                <strong>Description:</strong> ${asm.description}
            </div>

            <form onsubmit="assignments.handleSubmit(event, '${asmId}')">
                <div class="form-group">
                    <label class="form-label" for="submit-content">Write your response / paste assignment link</label>
                    <textarea id="submit-content" class="input-field" rows="6" placeholder="Write your submission content here..." required></textarea>
                </div>
                <button type="submit" class="btn" style="width: 100%; margin-top: 10px;">Upload Submission</button>
            </form>
        `;
        app.showModal(content);
    }

    async handleSubmit(e, asmId) {
        e.preventDefault();

        const content = document.getElementById("submit-content").value.trim();
        if (!content) return;

        const payload = {
            assignmentId: asmId,
            studentId: app.currentUser.id,
            studentName: app.currentUser.name,
            content: content
        };

        try {
            const response = await fetch(`${API_BASE}/submissions`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (response.ok) {
                await app.db.syncAll();
                app.closeModal();
                app.showToast("Assignment uploaded successfully!", "success");
                this.renderStudentAssignments();
                router.renderDashboard();
            } else {
                app.showToast("Failed to upload submission to server.", "danger");
            }
        } catch (err) {
            app.showToast("Connection error.", "danger");
        }
    }

    // Opens feedback viewer modal for students
    viewFeedback(subId) {
        const submissions = app.db.getTable("submissions");
        const sub = submissions.find(s => s.id === subId);
        if (!sub) return;

        const assignmentsList = app.db.getTable("assignments");
        const asm = assignmentsList.find(a => a.id === sub.assignmentId);

        app.showModal(`
            <h2 style="font-family: var(--font-heading); margin-bottom: 4px;">Grades & feedback</h2>
            <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 24px;">Task: ${asm ? asm.title : "General"}</p>

            <div style="margin-bottom: 20px; border-bottom: 1px solid var(--border-color); padding-bottom: 16px; text-align: center;">
                <div style="font-size: 2.2rem; font-family: var(--font-heading); font-weight: 800; color: var(--color-success);">
                    Score: ${sub.grade}/${asm ? asm.maxPoints : 100}
                </div>
            </div>

            <div style="margin-bottom: 20px; background: rgba(0,0,0,0.15); padding: 12px; border-radius: var(--radius-md); border: 1px solid var(--border-color); font-size: 0.9rem;">
                <strong>Your Response:</strong>
                <p style="white-space: pre-wrap; margin-top: 6px; color: var(--text-muted);">${sub.content}</p>
            </div>

            <div style="background: rgba(16, 185, 129, 0.05); padding: 16px; border-radius: var(--radius-md); border: 1px solid var(--color-success); font-size: 0.95rem; line-height: 1.5;">
                <strong style="color: var(--color-success); display: block; margin-bottom: 4px;">Teacher Comments:</strong>
                <p style="color: var(--text-main); font-style: italic;">"${sub.feedback}"</p>
            </div>
        `);
    }
}

// Global handle instance
const assignments = new AssignmentController();
