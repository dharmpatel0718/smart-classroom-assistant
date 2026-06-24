/**
 * SMART CLASSROOM ASSISTANT - AUTHENTICATION API CONTROLLER (js/auth.js)
 * ==========================================================================
 * Refactored to fetch session sessions from Express backend endpoints
 * and automatically triggers cache syncs.
 */

class AuthController {
    constructor() {
        this.currentMode = "login";
        this.selectedRole = "student";
    }

    switchTab(mode) {
        this.currentMode = mode;
        const tabLogin = document.getElementById("tab-login");
        const tabSignup = document.getElementById("tab-signup");
        const nameGroup = document.getElementById("signup-fullname-group");
        const submitBtnText = document.querySelector("#auth-submit-btn span");
        const footerText = document.getElementById("auth-footer-text");
        const footerLink = document.getElementById("auth-footer-link");
        
        if (mode === "login") {
            tabLogin.classList.add("active");
            tabSignup.classList.remove("active");
            nameGroup.classList.add("hidden");
            document.getElementById("auth-name").removeAttribute("required");
            submitBtnText.textContent = "Continue to Portal";
            footerText.textContent = "Don't have an account? ";
            footerLink.textContent = "Sign Up";
        } else {
            tabSignup.classList.add("active");
            tabLogin.classList.remove("active");
            nameGroup.classList.remove("hidden");
            document.getElementById("auth-name").setAttribute("required", "true");
            submitBtnText.textContent = "Register & Enter";
            footerText.textContent = "Already have an account? ";
            footerLink.textContent = "Login";
        }
    }

    toggleAuthMode(e) {
        e.preventDefault();
        this.switchTab(this.currentMode === "login" ? "signup" : "login");
    }

    selectRole(role) {
        this.selectedRole = role;
        const btnStudent = document.getElementById("role-select-student");
        const btnTeacher = document.getElementById("role-select-teacher");
        
        if (role === "student") {
            btnStudent.classList.add("active");
            btnTeacher.classList.remove("active");
        } else {
            btnTeacher.classList.add("active");
            btnStudent.classList.remove("active");
        }
    }

    // HANDLES API CALL FOR SIGN IN & REGISTRATION
    async handleSubmit(e) {
        e.preventDefault();
        
        const email = document.getElementById("auth-email").value.trim();
        const password = document.getElementById("auth-password").value;
        
        const payload = { email, password, role: this.selectedRole };
        
        if (this.currentMode === "login") {
            try {
                const response = await fetch(`${API_BASE}/auth/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                
                const data = await response.json();
                if (response.ok) {
                    await this.setCurrentSession(data);
                    app.showToast(`Welcome back, ${data.name}!`, "success");
                } else {
                    app.showToast(data.error || "Login failed.", "danger");
                }
            } catch (err) {
                app.showToast("Server connection error.", "danger");
            }
        } else {
            const name = document.getElementById("auth-name").value.trim();
            try {
                const response = await fetch(`${API_BASE}/auth/register`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, email, password, role: this.selectedRole })
                });
                
                const data = await response.json();
                if (response.ok) {
                    await this.setCurrentSession(data);
                    app.showToast("Registration completed!", "success");
                } else {
                    app.showToast(data.error || "Registration failed.", "danger");
                }
            } catch (err) {
                app.showToast("Server connection error.", "danger");
            }
        }
    }

    async setCurrentSession(user) {
        sessionStorage.setItem("sca_current_user", JSON.stringify(user));
        app.currentUser = user;
        
        document.getElementById("auth-form").reset();
        
        // Sync entire database from server
        await app.db.syncAll();
        
        app.showAppShell();
    }

    logout() {
        sessionStorage.removeItem("sca_current_user");
        app.currentUser = null;
        app.showToast("Logged out successfully.", "info");
        app.showLoginScreen();
    }

    // SWAPS ROLE AND AUTO LOGS IN FOR DEMOS
    async toggleUserRole(targetRole) {
        if (!app.currentUser) return;
        if (app.currentUser.role === targetRole) return;
        
        // Automatic login credentials for seed data
        const demoEmail = targetRole === 'teacher' ? 'sarah@school.edu' : 'maharshi@school.edu';
        const payload = { email: demoEmail, password: 'password123', role: targetRole };

        try {
            const response = await fetch(`${API_BASE}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await response.json();
            if (response.ok) {
                await this.setCurrentSession(data);
                app.showToast(`Switched view to ${data.name} (${targetRole})`, "info");
            } else {
                app.showToast("Failed to switch context.", "danger");
            }
        } catch (e) {
            app.showToast("Server connection error.", "danger");
        }
    }
}

const auth = new AuthController();
