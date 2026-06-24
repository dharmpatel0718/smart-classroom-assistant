/**
 * SMART CLASSROOM ASSISTANT - CLIENT CORE & API ROUTER (js/app.js)
 * ==========================================================================
 * Refactored to fetch data from the Express backend API and manage a local
 * cache. All views will load live data from MongoDB.
 */

const API_BASE = '/api';

// 1. DATA CACHE & SYNCHRONIZER
class AppDatabase {
    constructor() {
        this.cache = {
            users: [],
            courses: [],
            notes: [],
            assignments: [],
            submissions: [],
            attendance: [],
            quizzes: [],
            quiz_scores: []
        };
    }

    // Sync all collections from the backend Express server
    async syncAll() {
        try {
            const endpoints = [
                { name: 'users', path: '/courses' }, // users are fetched indirectly or preloaded, we'll prefetch courses
                { name: 'courses', path: '/courses' },
                { name: 'notes', path: '/notes' },
                { name: 'assignments', path: '/assignments' },
                { name: 'submissions', path: '/submissions' },
                { name: 'attendance', path: '/attendance' },
                { name: 'quizzes', path: '/quizzes' },
                { name: 'quiz_scores', path: '/quiz-scores' }
            ];

            // Run requests in parallel
            const results = await Promise.all(
                endpoints.map(ep => fetch(`${API_BASE}${ep.path}`).then(res => res.json()))
            );

            // Save results to cache
            endpoints.forEach((ep, idx) => {
                this.cache[ep.name] = results[idx];
            });

            // Special fetch for all Users list (necessary for attendance checklist)
            // We retrieve them from the mock list since auth does registrations
            // Let's seed a simple endpoint for user list or read from local if fallback
            // But we can get users list by loading them on login or fetching profiles
            const usersRes = await fetch(`${API_BASE}/courses`); // we'll just seed a mock endpoint or cache them
            
            // To prevent empty user list, we retrieve users on request.
            // Let's add a backend fetch helper
            const usersList = await this.fetchUsersList();
            this.cache['users'] = usersList;

        } catch (e) {
            console.error("Database cache sync failed:", e);
        }
    }

    async fetchUsersList() {
        try {
            // Helper to get registered student names for checklist
            const res = await fetch(`${API_BASE}/courses`); // Backend courses fetch
            // Let's query server.js which returns seed data
            // We'll write the API routes to query users. Let's make a call:
            const usersRes = await fetch(`${API_BASE}/auth/users`);
            if (usersRes.ok) return await usersRes.json();
        } catch (e) {
            console.warn("Could not load users list from server");
        }
        return [];
    }

    // Standard getter matching original synchronous client signatures
    getTable(tableName) {
        // Settings remain in localStorage for key security
        if (tableName === 'settings') {
            return JSON.parse(localStorage.getItem('sca_settings')) || { geminiKey: "" };
        }
        return this.cache[tableName] || [];
    }

    // Standard setter for settings
    saveTable(tableName, data) {
        if (tableName === 'settings') {
            localStorage.setItem('sca_settings', JSON.stringify(data));
        }
    }
}

// 2. APPLICATION CONTROLLER
class Application {
    constructor() {
        this.db = new AppDatabase();
        this.currentUser = JSON.parse(sessionStorage.getItem("sca_current_user")) || null;
    }

    async init() {
        // Sync cache on start
        if (this.currentUser) {
            await this.db.syncAll();
            this.showAppShell();
        } else {
            this.showLoginScreen();
        }

        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") this.closeModal();
        });
    }

    showAppShell() {
        document.getElementById("auth-overlay").classList.add("hidden");
        document.getElementById("app-shell").classList.remove("hidden");
        
        const avatar = document.getElementById("user-avatar");
        const displayName = document.getElementById("user-display-name");
        const displayRole = document.getElementById("user-display-role");
        
        avatar.textContent = this.currentUser.name ? this.currentUser.name.charAt(0).toUpperCase() : "U";
        displayName.textContent = this.currentUser.name;
        displayRole.textContent = this.currentUser.role.toUpperCase();

        const quickStudent = document.getElementById("quick-role-student");
        const quickTeacher = document.getElementById("quick-role-teacher");
        if (this.currentUser.role === "teacher") {
            quickTeacher.classList.add("active");
            quickStudent.classList.remove("active");
        } else {
            quickStudent.classList.add("active");
            quickTeacher.classList.remove("active");
        }

        router.navigate("dashboard");
    }

    showLoginScreen() {
        document.getElementById("app-shell").classList.add("hidden");
        document.getElementById("auth-overlay").classList.remove("hidden");
    }

    saveSettings() {
        const key = document.getElementById("settings-gemini-key").value.trim();
        this.db.saveTable("settings", { geminiKey: key });
        this.showToast("Settings saved successfully!", "success");
    }

    loadSettings() {
        const settings = this.db.getTable("settings") || { geminiKey: "" };
        document.getElementById("settings-gemini-key").value = settings.geminiKey || "";
    }

    showModal(contentHtml) {
        const modalContainer = document.getElementById("modal-container");
        modalContainer.innerHTML = `
            <div class="modal-content">
                <button class="close-btn" onclick="app.closeModal()">&times;</button>
                ${contentHtml}
            </div>
        `;
        modalContainer.classList.remove("hidden");
    }

    closeModal() {
        document.getElementById("modal-container").classList.add("hidden");
    }

    showToast(message, type = "info") {
        const container = document.getElementById("toast-container");
        const toast = document.createElement("div");
        toast.className = `toast ${type}`;
        
        let icon = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;
        if (type === "success") {
            icon = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
        } else if (type === "danger") {
            icon = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`;
        }
        
        toast.innerHTML = `${icon} <span>${message}</span>`;
        container.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = "toastSlideIn 0.3s reverse forwards";
            setTimeout(() => toast.remove(), 300);
        }, 4000);
    }
}

// 3. ROUTER
class AppRouter {
    async navigate(viewName) {
        document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("active"));
        document.querySelectorAll(".view-section").forEach(view => view.classList.add("hidden"));
        
        const targetNav = document.getElementById(`nav-${viewName}`);
        const targetView = document.getElementById(`view-${viewName}`);
        
        if (targetNav) targetNav.classList.add("active");
        if (targetView) targetView.classList.remove("hidden");
        
        document.getElementById("view-title").textContent = viewName.charAt(0).toUpperCase() + viewName.slice(1);
        
        // Sync cache on each view navigation to ensure latest database contents
        if (app.currentUser) {
            await app.db.syncAll();
        }
        
        this.triggerViewRender(viewName);
    }

    triggerViewRender(viewName) {
        if (!app.currentUser) return;
        
        switch (viewName) {
            case "dashboard":
                this.renderDashboard();
                break;
            case "notes":
                if (typeof notes !== "undefined") notes.init();
                break;
            case "assignments":
                if (typeof assignments !== "undefined") assignments.init();
                break;
            case "attendance":
                if (typeof attendance !== "undefined") attendance.init();
                break;
            case "quizzes":
                if (typeof quiz !== "undefined") quiz.init();
                break;
            case "analytics":
                if (typeof analytics !== "undefined") analytics.init();
                break;
            case "settings":
                app.loadSettings();
                break;
        }
    }

    renderDashboard() {
        const statsRow = document.getElementById("dashboard-stats");
        const notesList = document.getElementById("dash-notes-list");
        const taskList = document.getElementById("dash-assignments-list");
        
        const allNotes = app.db.getTable("notes");
        const allAssignments = app.db.getTable("assignments");
        const submissions = app.db.getTable("submissions");
        const role = app.currentUser.role;

        if (role === "teacher") {
            document.getElementById("dash-assignments-title").textContent = "Recent Homework Tasks";
            
            statsRow.innerHTML = `
                <div class="glass-card stat-card">
                    <div class="stat-icon"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line></svg></div>
                    <div>
                        <div class="text-muted">Uploaded Notes</div>
                        <div class="stat-val">${allNotes.length}</div>
                    </div>
                </div>
                <div class="glass-card stat-card">
                    <div class="stat-icon success"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path><rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect></svg></div>
                    <div>
                        <div class="text-muted">Total assignments</div>
                        <div class="stat-val">${allAssignments.length}</div>
                    </div>
                </div>
                <div class="glass-card stat-card">
                    <div class="stat-icon warning"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg></div>
                    <div>
                        <div class="text-muted">Pending Submissions</div>
                        <div class="stat-val">${submissions.filter(s => !s.graded).length}</div>
                    </div>
                </div>
            `;

            notesList.innerHTML = allNotes.slice(0, 3).map(n => `
                <div class="list-item">
                    <div class="item-meta">
                        <span class="item-title">${n.title}</span>
                        <span class="item-subtitle">${n.subjectName} • By ${n.uploadedBy}</span>
                    </div>
                    <button class="btn btn-secondary" style="padding: 6px 12px; font-size: 0.8rem;" onclick="router.navigate('notes')">View</button>
                </div>
            `).join("") || `<p class="text-muted text-center">No notes uploaded yet</p>`;

            taskList.innerHTML = allAssignments.slice(0, 3).map(a => `
                <div class="list-item">
                    <div class="item-meta">
                        <span class="item-title">${a.title}</span>
                        <span class="item-subtitle">Due: ${a.dueDate}</span>
                    </div>
                    <button class="btn btn-secondary" style="padding: 6px 12px; font-size: 0.8rem;" onclick="router.navigate('assignments')">Manage</button>
                </div>
            `).join("") || `<p class="text-muted text-center">No assignments created yet</p>`;

        } else {
            document.getElementById("dash-assignments-title").textContent = "Your Pending Tasks";
            
            const studentSubmissions = submissions.filter(s => s.studentId === app.currentUser.id);
            const myScores = app.db.getTable("quiz_scores").filter(q => q.studentId === app.currentUser.id);
            
            const attendanceList = app.db.getTable("attendance");
            let presentCount = 0;
            let totalClasses = 0;
            attendanceList.forEach(sheet => {
                if (sheet.students && sheet.students.hasOwnProperty(app.currentUser.id)) {
                    totalClasses++;
                    if (sheet.students[app.currentUser.id]) presentCount++;
                }
            });
            const attendanceRate = totalClasses > 0 ? Math.round((presentCount / totalClasses) * 100) : 100;

            statsRow.innerHTML = `
                <div class="glass-card stat-card">
                    <div class="stat-icon"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"></path><path d="M2 17l10 5 10-5"></path><path d="M2 12l10 5 10-5"></path></svg></div>
                    <div>
                        <div class="text-muted">Quizzes Attempted</div>
                        <div class="stat-val">${myScores.length}</div>
                    </div>
                </div>
                <div class="glass-card stat-card">
                    <div class="stat-icon success" style="background: ${attendanceRate >= 75 ? "var(--color-success-glow)" : "var(--color-danger-glow)"}; color: ${attendanceRate >= 75 ? "var(--color-success)" : "var(--color-danger)"}"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line></svg></div>
                    <div>
                        <div class="text-muted">Attendance Rate</div>
                        <div class="stat-val" style="color: ${attendanceRate >= 75 ? "inherit" : "var(--color-danger)"}">${attendanceRate}%</div>
                    </div>
                </div>
                <div class="glass-card stat-card">
                    <div class="stat-icon warning"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg></div>
                    <div>
                        <div class="text-muted">homework Pending</div>
                        <div class="stat-val">${allAssignments.length - studentSubmissions.length}</div>
                    </div>
                </div>
            `;

            notesList.innerHTML = allNotes.slice(0, 3).map(n => `
                <div class="list-item">
                    <div class="item-meta">
                        <span class="item-title">${n.title}</span>
                        <span class="item-subtitle">${n.subjectName} • By ${n.uploadedBy}</span>
                    </div>
                    <button class="btn btn-secondary" style="padding: 6px 12px; font-size: 0.8rem;" onclick="router.navigate('notes')">Study</button>
                </div>
            `).join("") || `<p class="text-muted text-center">No notes uploaded yet</p>`;

            const pendingAsm = allAssignments.filter(a => !studentSubmissions.some(s => s.assignmentId === a.id));
            taskList.innerHTML = pendingAsm.slice(0, 3).map(a => `
                <div class="list-item">
                    <div class="item-meta">
                        <span class="item-title">${a.title}</span>
                        <span class="item-subtitle">Due Date: ${a.dueDate}</span>
                    </div>
                    <button class="btn btn-secondary" style="padding: 6px 12px; font-size: 0.8rem;" onclick="router.navigate('assignments')">Submit</button>
                </div>
            `).join("") || `<p class="text-muted text-center" style="color: var(--color-success)">🎉 All homework submitted!</p>`;
        }
    }
}

const app = new Application();
const router = new AppRouter();

window.addEventListener("DOMContentLoaded", () => {
    app.init();
});
