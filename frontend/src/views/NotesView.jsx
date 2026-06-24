import React, { useState, useEffect } from 'react';
import { API_BASE } from '../App';

export default function NotesView({ currentUser, db, syncCache, showToast, setModalContent, closeModal }) {
  const [noteTitle, setNoteTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const courses = db.courses || [];
  const notes = db.notes || [];

  // Initialize course dropdown selection
  useEffect(() => {
    if (courses.length > 0 && !subjectId) {
      setSubjectId(courses[0].id);
    }
  }, [courses]);

  // Handles text file upload reads
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      setNoteContent(evt.target.result);
      showToast(`Loaded ${file.name} successfully!`, 'success');
    };
    reader.readAsText(file);
  };

  // Client-Side AI Summarizer Engine (offline template parser / online Gemini)
  const generateSummary = async (text) => {
    // Check if Gemini API key exists
    const settings = JSON.parse(localStorage.getItem('sca_settings')) || { geminiKey: "" };
    const key = settings.geminiKey;

    if (key && key.startsWith("AIzaSy")) {
      return await callGeminiAPI(text, key);
    }
    return runLocalFallbackSummary(text);
  };

  const callGeminiAPI = async (text, apiKey) => {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
    
    const systemPrompt = `You are an AI exam administrator. Summarize the provided lecture note. Identify:
1. Core takeaways (max 4 brief bullet points).
2. Essential glossary terms/definitions (key vocabulary words with their conceptual meaning).
You MUST respond STRICTLY in JSON format matching this schema:
{
  "takeaways": ["takeaway 1", "takeaway 2", ...],
  "definitions": [{"term": "concept name", "meaning": "definition text"}, ...]
}`;

    const requestBody = {
      contents: [{ parts: [{ text: `${systemPrompt}\n\nLecture Note Content:\n${text}` }] }],
      generationConfig: { responseMimeType: "application/json" }
    };

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody)
    });

    if (!res.ok) throw new Error("Gemini API Error: " + res.status);
    const data = await res.json();
    return JSON.parse(data.candidates[0].content.parts[0].text);
  };

  const runLocalFallbackSummary = (text) => {
    const takeaways = [];
    const definitions = [];
    const sentences = text.split(/[.!?\n]/).map(s => s.trim()).filter(s => s.length > 10);

    // Regex match dictionary definitions: "term is/means/refers to meaning"
    const defRegex = /\b([A-Za-z\s]{3,25})\b\s+(refers to|means|is defined as|is an?)\s+([^.]{10,120})/i;
    sentences.forEach(s => {
      const match = s.match(defRegex);
      if (match && definitions.length < 5) {
        const term = match[1].trim();
        const meaning = match[3].trim();
        if (!definitions.some(d => d.term.toLowerCase() === term.toLowerCase())) {
          definitions.push({
            term: term.charAt(0).toUpperCase() + term.slice(1),
            meaning: meaning.charAt(0).toUpperCase() + meaning.slice(1)
          });
        }
      }
    });

    if (definitions.length === 0) {
      definitions.push({ term: "Key Concepts", meaning: "Read the full notes body to check term meanings." });
    }

    // Keyword indicators for bullet points
    const indicators = ["important", "key", "main", "core", "result", "benefit", "focuses on", "essential"];
    sentences.forEach(s => {
      const lower = s.toLowerCase();
      const score = indicators.reduce((acc, word) => acc + (lower.includes(word) ? 1 : 0), 0);
      if (score > 0 && takeaways.length < 4) {
        takeaways.push(s.charAt(0).toUpperCase() + s.slice(1) + ".");
      }
    });

    if (takeaways.length === 0) {
      for (let i = 0; i < Math.min(3, sentences.length); i++) {
        takeaways.push(sentences[i].charAt(0).toUpperCase() + sentences[i].slice(1) + ".");
      }
    }

    return { takeaways, definitions };
  };

  // Note Upload Form Submit Action
  const handleSubmitNote = async (e) => {
    e.preventDefault();
    if (!noteTitle || !noteContent || !subjectId) return;

    const course = courses.find(c => c.id === subjectId);
    setIsAnalyzing(true);
    showToast("Analyzing lecture text with AI...", "info");

    let summary;
    try {
      summary = await generateSummary(noteContent);
    } catch (err) {
      console.error(err);
      summary = runLocalFallbackSummary(noteContent);
    }

    const payload = {
      title: noteTitle,
      subjectId: subjectId,
      subjectName: course ? course.name : "General",
      content: noteContent,
      summary: summary,
      uploadedBy: currentUser.name
    };

    try {
      const res = await fetch(`${API_BASE}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        showToast("Note uploaded and summarized!", "success");
        setNoteTitle('');
        setNoteContent('');
        await syncCache();
      } else {
        showToast("Failed to upload note to database.", "danger");
      }
    } catch (err) {
      showToast("Server connection error.", "danger");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Open Full Note Modal
  const openReadModal = (note) => {
    setModalContent(
      <div>
        <h2 style={{ fontFamily: 'var(--font-heading)', marginBottom: '8px' }}>{note.title}</h2>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '20px' }}>
          Subject: {note.subjectName} | Posted: {note.date}
        </p>
        <div style={{
          whiteSpace: 'pre-wrap',
          lineHeight: '1.6',
          fontSize: '0.95rem',
          maxHeight: '50vh',
          overflowY: 'auto',
          padding: '16px',
          background: 'rgba(0,0,0,0.15)',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-color)'
        }}>
          {note.content}
        </div>
      </div>
    );
  };

  // Modal tab manager for React AI summary popup
  const SummaryModalContent = ({ note }) => {
    const [tab, setTab] = useState('takeaways');
    const summary = note.summary || { takeaways: [], definitions: [] };

    return (
      <div>
        <h2 style={{ fontFamily: 'var(--font-heading)', marginBottom: '4px' }}>AI Analysis Summary</h2>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '24px' }}>Source: {note.title}</p>
        
        <div className="auth-tabs" style={{ marginBottom: '20px' }}>
          <div className={`auth-tab ${tab === 'takeaways' ? 'active' : ''}`} onClick={() => setTab('takeaways')}>Core Takeaways</div>
          <div className={`auth-tab ${tab === 'glossary' ? 'active' : ''}`} onClick={() => setTab('glossary')}>Subject Glossary</div>
        </div>

        {tab === 'takeaways' ? (
          <div>
            <ul style={{ padding: 0, margin: 0, fontSize: '0.95rem', lineHeight: '1.6', textAlign: 'left' }}>
              {summary.takeaways.map((t, idx) => (
                <li key={idx} style={{ marginBottom: '12px', position: 'relative', paddingLeft: '20px', listStyle: 'none' }}>
                  <span style={{ position: 'absolute', left: 0, color: 'var(--color-success)' }}>✦</span>
                  {t}
                </li>
              ))}
              {summary.takeaways.length === 0 && <li>No takeaways generated.</li>}
            </ul>
          </div>
        ) : (
          <div style={{ maxHeight: '40vh', overflowY: 'auto', paddingRight: '5px', textAlign: 'left' }}>
            {summary.definitions.map((d, idx) => (
              <div key={idx} style={{
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid var(--border-color)',
                padding: '12px',
                borderRadius: 'var(--radius-sm)',
                marginBottom: '10px'
              }}>
                <strong style={{ color: 'var(--color-primary)', display: 'block', marginBottom: '4px' }}>{d.term}</strong>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{d.meaning}</span>
              </div>
            ))}
            {summary.definitions.length === 0 && <p className="text-muted">No terms extracted.</p>}
          </div>
        )}
      </div>
    );
  };

  const openSummaryModal = (note) => {
    setModalContent(<SummaryModalContent note={note} />);
  };

  return (
    <div className="dashboard-grid" style={{ gridTemplateColumns: '1fr 2fr' }}>
      {/* Upload Form */}
      <div className="glass-card">
        <h3 className="card-title">Upload Lecture Notes</h3>
        <form onSubmit={handleSubmitNote}>
          <div className="form-group">
            <label className="form-label">Note Title</label>
            <input type="text" className="input-field" placeholder="e.g. Intro to Neural Networks" required value={noteTitle} onChange={e => setNoteTitle(e.target.value)} />
          </div>

          <div className="form-group">
            <label className="form-label">Course / Subject</label>
            <select className="input-field" value={subjectId} onChange={e => setSubjectId(e.target.value)} required>
              {courses.map(c => (
                <option key={c.id} value={c.id}>{c.code} - {c.name}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Note Contents (Paste or Type)</label>
            <textarea className="input-field" rows="10" placeholder="Type lecture text here to summarize..." required value={noteContent} onChange={e => setNoteContent(e.target.value)}></textarea>
          </div>

          <div className="form-group">
            <label className="form-label">Or Upload File (.txt, .md)</label>
            <input type="file" className="input-field" accept=".txt,.md" onChange={handleFileChange} />
          </div>

          <button type="submit" className="btn" style={{ width: '100%' }} disabled={isAnalyzing}>
            <span>{isAnalyzing ? "Analyzing Notes..." : "Upload & Analyze"}</span>
          </button>
        </form>
      </div>

      {/* Archive Vault */}
      <div className="glass-card">
        <h3 className="card-title">Class Study Vault</h3>
        <div className="item-list">
          {notes.map(note => (
            <div key={note.id} className="list-item">
              <div className="item-meta">
                <span className="item-title">{note.title}</span>
                <span className="item-subtitle">{note.subjectName} • Uploaded by {note.uploadedBy} on {note.date}</span>
              </div>
              <div className="flex gap-sm">
                <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={() => openReadModal(note)}>Read Full</button>
                <button className="btn" style={{ padding: '6px 12px', fontSize: '0.8rem', background: 'var(--color-secondary)' }} onClick={() => openSummaryModal(note)}>
                  ✨ AI Summary
                </button>
              </div>
            </div>
          ))}
          {notes.length === 0 && (
            <div className="text-center text-muted" style={{ padding: '40px 0' }}>
              <p>No study notes uploaded yet. Add a note on the left to begin!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
