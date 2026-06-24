/**
 * SMART CLASSROOM ASSISTANT - NOTES & AI SUMMARIZER
 * ==========================================================================
 * Manages notes uploads (text files or paste), runs the client-side AI 
 * summarization engine (with optional live Gemini API support), and renders
 * the interactive summary drawer.
 */

class NotesController {
    constructor() {
        this.selectedFileContent = "";
    }

    init() {
        this.loadCourseDropdown();
        this.renderNotesVault();
    }

    // Populates courses selector
    loadCourseDropdown() {
        const select = document.getElementById("note-subject");
        if (!select) return;

        const courses = app.db.getTable("courses");
        select.innerHTML = courses.map(c => `
            <option value="${c.id}">${c.code} - ${c.name}</option>
        `).join("");
    }

    // Reads txt/md file inputs into note-content form field
    handleFileSelect(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            this.selectedFileContent = event.target.result;
            // Autofill the textarea with the contents of the file
            document.getElementById("note-content").value = this.selectedFileContent;
            app.showToast(`Loaded ${file.name} successfully!`, "success");
        };
        reader.readAsText(file);
    }

    // Handles form notes submission
    async handleUpload(e) {
        e.preventDefault();

        const title = document.getElementById("note-title").value.trim();
        const subjectId = document.getElementById("note-subject").value;
        const content = document.getElementById("note-content").value.trim();
        const courses = app.db.getTable("courses");
        const course = courses.find(c => c.id === subjectId);

        if (!title || !content) {
            app.showToast("Please fill in all required fields.", "warning");
            return;
        }

        // Show loading state
        app.showToast("Analyzing notes content with AI... Please wait.", "info");

        // Generate AI Summary (Gemini or offline fallback)
        let summary;
        try {
            summary = await this.generateAISummary(content);
        } catch (error) {
            console.error("AI Generation Error: ", error);
            summary = this.generateLocalFallbackSummary(content);
        }

        // Create new note payload for server
        const newNotePayload = {
            title: title,
            subjectId: subjectId,
            subjectName: course ? course.name : "General",
            content: content,
            summary: summary,
            uploadedBy: app.currentUser.name
        };

        try {
            const response = await fetch(`${API_BASE}/notes`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newNotePayload)
            });
            if (response.ok) {
                await app.db.syncAll();
            } else {
                app.showToast("Failed to save note to backend database.", "danger");
                return;
            }
        } catch (err) {
            app.showToast("Connection error. Could not save note.", "danger");
            return;
        }

        // Reset Form
        document.getElementById("note-upload-form").reset();
        this.selectedFileContent = "";

        // Success Alert and Refresh View
        app.showToast("Lecture Note uploaded and summarized by AI!", "success");
        this.renderNotesVault();
        
        // Refresh Dashboard if applicable
        router.renderDashboard();
    }

    // MAIN AI SUMMARIZATION ROUTER
    async generateAISummary(text) {
        const settings = app.db.getTable("settings") || { geminiKey: "" };
        const key = settings.geminiKey;

        // If Gemini API Key exists, make actual live AI call
        if (key && key.startsWith("AIzaSy")) {
            return await this.callGeminiAPI(text, key);
        }

        // Otherwise, run our robust local summarization parsing rules
        return this.generateLocalFallbackSummary(text);
    }

    // Call actual Google Gemini API
    async callGeminiAPI(text, apiKey) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
        
        const systemPrompt = `Summarize the provided lecture note. Identify:
1. Core takeaways (max 4 brief bullet points).
2. Essential glossary terms/definitions (key vocabulary words with their conceptual meaning).
You MUST respond STRICTLY in JSON format matching this schema:
{
  "takeaways": ["takeaway 1", "takeaway 2", ...],
  "definitions": [{"term": "concept name", "meaning": "definition text"}, ...]
}`;

        const requestBody = {
            contents: [
                {
                    parts: [
                        { text: `${systemPrompt}\n\nLecture Note Content:\n${text}` }
                    ]
                }
            ],
            generationConfig: {
                responseMimeType: "application/json"
            }
        };

        const response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            throw new Error(`Gemini API HTTP Error: ${response.status}`);
        }

        const data = await response.json();
        const jsonText = data.candidates[0].content.parts[0].text;
        return JSON.parse(jsonText);
    }

    // Local extraction engine (Rule-based NLP fallback)
    generateLocalFallbackSummary(text) {
        const takeaways = [];
        const definitions = [];

        // Split text into lines/sentences
        const sentences = text.split(/[.!?\n]/).map(s => s.trim()).filter(s => s.length > 10);

        // 1. Extract Definitions using regular expressions
        // Matches "Term is defined as X", "Term refers to Y", "Term means Z", "Term is a W"
        const defRegex = /\b([A-Za-z\s]{3,25})\b\s+(refers to|means|is defined as|is an?)\s+([^.]{10,120})/i;
        
        sentences.forEach(s => {
            const match = s.match(defRegex);
            if (match && definitions.length < 5) {
                const term = match[1].trim();
                const meaning = match[3].trim();
                // Avoid duplicates
                if (!definitions.some(d => d.term.toLowerCase() === term.toLowerCase())) {
                    definitions.push({
                        term: term.charAt(0).toUpperCase() + term.slice(1),
                        meaning: meaning.charAt(0).toUpperCase() + meaning.slice(1)
                    });
                }
            }
        });

        // Add backup definitions if none were detected
        if (definitions.length === 0) {
            definitions.push({ term: "Key Topic Concepts", meaning: "Explore the core lecture notes content to understand definitions." });
        }

        // 2. Extract Takeaways based on word weight
        // Sentences containing high value educational terms
        const indicatorWords = ["important", "key", "main", "core", "result", "benefit", "consists of", "focuses on", "essential", "primary"];
        
        sentences.forEach(s => {
            const lowerSentence = s.toLowerCase();
            const score = indicatorWords.reduce((acc, word) => acc + (lowerSentence.includes(word) ? 1 : 0), 0);
            
            if (score > 0 && takeaways.length < 4) {
                // Formatting bullet point
                takeaways.push(s.charAt(0).toUpperCase() + s.slice(1) + ".");
            }
        });

        // Add backup takeaways if none detected
        if (takeaways.length === 0) {
            // Simply use the first 3 sentences
            for (let i = 0; i < Math.min(3, sentences.length); i++) {
                takeaways.push(sentences[i].charAt(0).toUpperCase() + sentences[i].slice(1) + ".");
            }
        }

        return { takeaways, definitions };
    }

    // Renders list in Study Vault
    renderNotesVault() {
        const vault = document.getElementById("notes-archive-list");
        if (!vault) return;

        const allNotes = app.db.getTable("notes");
        if (allNotes.length === 0) {
            vault.innerHTML = `
                <div class="text-center text-muted" style="padding: 40px 0;">
                    <p>No notes uploaded yet. Upload a note on the left to begin!</p>
                </div>
            `;
            return;
        }

        vault.innerHTML = allNotes.map(n => `
            <div class="list-item">
                <div class="item-meta">
                    <span class="item-title">${n.title}</span>
                    <span class="item-subtitle">${n.subjectName} • Uploaded by ${n.uploadedBy} on ${n.date}</span>
                </div>
                <div class="flex gap-sm">
                    <button class="btn btn-secondary" style="padding: 6px 12px; font-size: 0.8rem;" onclick="notes.viewOriginal('${n.id}')">Read Full</button>
                    <button class="btn" style="padding: 6px 12px; font-size: 0.8rem; background: var(--color-secondary)" onclick="notes.viewSummary('${n.id}')">
                        ✨ AI Summary
                    </button>
                </div>
            </div>
        `).join("");
    }

    // Modal view: Full Note text
    viewOriginal(noteId) {
        const notesList = app.db.getTable("notes");
        const note = notesList.find(n => n.id === noteId);
        if (!note) return;

        app.showModal(`
            <h2 style="font-family: var(--font-heading); margin-bottom: 8px;">${note.title}</h2>
            <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 20px;">
                Subject: ${note.subjectName} | Posted: ${note.date}
            </p>
            <div style="white-space: pre-wrap; line-height: 1.6; font-size: 0.95rem; max-height: 50vh; overflow-y: auto; padding-right: 10px; background: rgba(0,0,0,0.15); padding: 16px; border-radius: var(--radius-md); border: 1px solid var(--border-color);">
                ${note.content}
            </div>
        `);
    }

    // Modal view: Tabbed AI Summary Card
    viewSummary(noteId) {
        const notesList = app.db.getTable("notes");
        const note = notesList.find(n => n.id === noteId);
        if (!note) return;

        const summary = note.summary || { takeaways: [], definitions: [] };

        // Generate HTML list for takeaways
        const takeawaysHtml = summary.takeaways.map(t => `
            <li style="margin-bottom: 12px; position: relative; padding-left: 20px; list-style: none;">
                <span style="position: absolute; left: 0; color: var(--color-success)">✦</span>
                ${t}
            </li>
        `).join("") || "<li>No bullet takeaways generated.</li>";

        // Generate HTML grid for glossary
        const glossaryHtml = summary.definitions.map(d => `
            <div style="background: rgba(255,255,255,0.02); border: 1px solid var(--border-color); padding: 12px; border-radius: var(--radius-sm); margin-bottom: 10px;">
                <strong style="color: var(--color-primary); display: block; margin-bottom: 4px;">${d.term}</strong>
                <span style="font-size: 0.85rem; color: var(--text-muted);">${d.meaning}</span>
            </div>
        `).join("") || "<p class='text-muted'>No terms extracted.</p>";

        app.showModal(`
            <h2 style="font-family: var(--font-heading); margin-bottom: 4px;">AI Analysis Summary</h2>
            <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 24px;">Source: ${note.title}</p>
            
            <!-- Tab Navigation inside summary -->
            <div class="auth-tabs" style="margin-bottom: 20px;">
                <div id="sum-tab-takeaways" class="auth-tab active" onclick="notes.switchSummaryTab('takeaways')">Core Takeaways</div>
                <div id="sum-tab-glossary" class="auth-tab" onclick="notes.switchSummaryTab('glossary')">Subject Glossary</div>
            </div>

            <!-- Tab 1 Contents -->
            <div id="summary-content-takeaways">
                <ul style="padding: 0; margin: 0; font-size: 0.95rem; line-height: 1.6;">
                    ${takeawaysHtml}
                </ul>
            </div>

            <!-- Tab 2 Contents -->
            <div id="summary-content-glossary" class="hidden">
                <div style="max-height: 40vh; overflow-y: auto; padding-right: 5px;">
                    ${glossaryHtml}
                </div>
            </div>
        `);
    }

    // Switches tabs inside the summary modal
    switchSummaryTab(tabName) {
        const tabTakeaways = document.getElementById("sum-tab-takeaways");
        const tabGlossary = document.getElementById("sum-tab-glossary");
        const contentTakeaways = document.getElementById("summary-content-takeaways");
        const contentGlossary = document.getElementById("summary-content-glossary");

        if (tabName === "takeaways") {
            tabTakeaways.classList.add("active");
            tabGlossary.classList.remove("active");
            contentTakeaways.classList.remove("hidden");
            contentGlossary.classList.add("hidden");
        } else {
            tabGlossary.classList.add("active");
            tabTakeaways.classList.remove("active");
            contentGlossary.classList.remove("hidden");
            contentTakeaways.classList.add("hidden");
        }
    }
}

// Global handle instance
const notes = new NotesController();
