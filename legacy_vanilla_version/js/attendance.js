/**
 * SMART CLASSROOM ASSISTANT - CLASSROOM ATTENDANCE TRACKER
 * ==========================================================================
 * Provides a roll-call checklist portal for teachers to log daily presence,
 * and a personalized summary history log & progress dial for students.
 */

class AttendanceController {
    constructor() {
        this.selectedCourseId = "";
        this.selectedDate = "";
    }

    init() {
        const role = app.currentUser.role;
        this.selectedDate = new Date().toISOString().split("T")[0];

        if (role === "teacher") {
            document.getElementById("attendance-teacher-view").classList.remove("hidden");
            document.getElementById("attendance-student-view").classList.add("hidden");
            
            // Set input date default to today
            document.getElementById("attendance-date-select").value = this.selectedDate;
            this.loadCourseSelector();
        } else {
            document.getElementById("attendance-student-view").classList.remove("hidden");
            document.getElementById("attendance-teacher-view").classList.add("hidden");
            this.renderStudentDashboard();
        }
    }

    // TEACHER VIEW MODULES
    loadCourseSelector() {
        const select = document.getElementById("attendance-course-select");
        if (!select) return;

        const courses = app.db.getTable("courses");
        select.innerHTML = courses.map(c => `
            <option value="${c.id}">${c.code} - ${c.name}</option>
        `).join("");

        if (courses.length > 0) {
            this.selectedCourseId = courses[0].id;
            this.loadRollCallSheet();
        }
    }

    // Loads checklist of students
    loadRollCallSheet() {
        this.selectedCourseId = document.getElementById("attendance-course-select").value;
        this.selectedDate = document.getElementById("attendance-date-select").value;

        if (!this.selectedCourseId || !this.selectedDate) return;

        const students = app.db.getTable("users").filter(u => u.role === "student");
        const attendanceRecords = app.db.getTable("attendance");
        
        // Check if attendance already taken for this date and course
        const existingRecord = attendanceRecords.find(r => r.date === this.selectedDate && r.courseId === this.selectedCourseId);

        const listContainer = document.getElementById("roll-call-list");
        if (students.length === 0) {
            listContainer.innerHTML = `<tr><td colspan="3" class="text-center text-muted">No students enrolled.</td></tr>`;
            return;
        }

        listContainer.innerHTML = students.map(student => {
            // Determine checked status
            let isPresent = true; // default on fresh sheets
            if (existingRecord && existingRecord.students.hasOwnProperty(student.id)) {
                isPresent = existingRecord.students[student.id];
            }

            const checkedAttr = isPresent ? "checked" : "";
            
            return `
                <tr style="border-bottom: 1px solid var(--border-color);">
                    <td style="padding: 14px 8px; font-weight: 500;">${student.name}</td>
                    <td style="padding: 14px 8px; color: var(--text-muted); font-size: 0.85rem;">${student.rollNo}</td>
                    <td style="padding: 14px 8px; text-align: center;">
                        <!-- Custom CSS toggle switch -->
                        <label style="position: relative; display: inline-block; width: 44px; height: 24px;">
                            <input type="checkbox" id="att-toggle-${student.id}" ${checkedAttr} style="opacity: 0; width: 0; height: 0;" class="att-checkbox-input">
                            <span class="att-slider" style="position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: var(--color-danger); transition: .3s; border-radius: 24px;"></span>
                        </label>
                    </td>
                </tr>
            `;
        }).join("");

        // Insert Slider styling rules dynamically if not exists
        if (!document.getElementById("att-slider-styles")) {
            const style = document.createElement("style");
            style.id = "att-slider-styles";
            style.innerHTML = `
                .att-checkbox-input:checked + .att-slider {
                    background-color: var(--color-success) !important;
                }
                .att-slider:before {
                    position: absolute;
                    content: "";
                    height: 16px;
                    width: 16px;
                    left: 4px;
                    bottom: 4px;
                    background-color: white;
                    transition: .3s;
                    border-radius: 50%;
                }
                .att-checkbox-input:checked + .att-slider:before {
                    transform: translateX(20px);
                }
            `;
            document.head.appendChild(style);
        }
    }

    // Gathers checked toggles and saves sheet to DB
    async saveAttendanceSheet() {
        this.selectedCourseId = document.getElementById("attendance-course-select").value;
        this.selectedDate = document.getElementById("attendance-date-select").value;

        if (!this.selectedCourseId || !this.selectedDate) return;

        const students = app.db.getTable("users").filter(u => u.role === "student");
        const studentStatuses = {};

        // Loop inputs and build key-value pairs
        students.forEach(s => {
            const input = document.getElementById(`att-toggle-${s.id}`);
            studentStatuses[s.id] = input ? input.checked : false;
        });

        const payload = {
            date: this.selectedDate,
            courseId: this.selectedCourseId,
            students: studentStatuses
        };

        try {
            const response = await fetch(`${API_BASE}/attendance`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (response.ok) {
                await app.db.syncAll();
                app.showToast("Attendance sheet saved successfully!", "success");
            } else {
                app.showToast("Failed to save attendance on backend server.", "danger");
            }
        } catch (err) {
            app.showToast("Connection error.", "danger");
        }

        // Rerender dashboard if context changes
        router.renderDashboard();
    }

    // STUDENT VIEW MODULES
    renderStudentDashboard() {
        const attendanceRecords = app.db.getTable("attendance");
        const courses = app.db.getTable("courses");
        const studentId = app.currentUser.id;

        let presentClasses = 0;
        let totalClasses = 0;
        const historyLogs = [];

        // Parse records chronologically
        attendanceRecords.sort((a,b) => new Date(b.date) - new Date(a.date)).forEach(r => {
            if (r.students.hasOwnProperty(studentId)) {
                totalClasses++;
                const isPresent = r.students[studentId];
                if (isPresent) presentClasses++;

                const course = courses.find(c => c.id === r.courseId);
                historyLogs.push({
                    date: r.date,
                    courseName: course ? course.name : "General Class",
                    courseCode: course ? course.code : "GEN",
                    status: isPresent
                });
            }
        });

        // Compute percentage rate
        const percentage = totalClasses > 0 ? Math.round((presentClasses / totalClasses) * 100) : 100;

        // Render visual gauge circle
        const ring = document.getElementById("attendance-progress-ring");
        const label = document.getElementById("attendance-percentage-text");
        
        if (ring) {
            // strokeDasharray works like "dash, gap". Circumference is 100 (2 * pi * r ≈ 100)
            ring.setAttribute("stroke-dasharray", `${percentage}, 100`);
            // Color red if below minimum limit
            if (percentage < 75) {
                ring.setAttribute("stroke", "var(--color-danger)");
                label.style.color = "var(--color-danger)";
            } else {
                ring.setAttribute("stroke", "var(--color-success)");
                label.style.color = "var(--text-main)";
            }
        }
        if (label) label.textContent = `${percentage}%`;

        // Render logs list
        const logContainer = document.getElementById("student-attendance-log");
        if (historyLogs.length === 0) {
            logContainer.innerHTML = `
                <div class="text-center text-muted" style="padding: 40px 0;">
                    <p>No classroom attendance logs recorded yet.</p>
                </div>
            `;
            return;
        }

        logContainer.innerHTML = historyLogs.map(log => {
            const statusBadge = log.status
                ? `<span class="badge badge-success">Present</span>`
                : `<span class="badge badge-danger">Absent</span>`;
            
            return `
                <div class="list-item">
                    <div class="item-meta">
                        <span class="item-title">${log.courseCode} - ${log.courseName}</span>
                        <span class="item-subtitle">Class Date: ${log.date}</span>
                    </div>
                    <div>
                        ${statusBadge}
                    </div>
                </div>
            `;
        }).join("");
    }
}

// Global handle instance
const attendance = new AttendanceController();
