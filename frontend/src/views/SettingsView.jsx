import React, { useState, useEffect } from 'react';

export default function SettingsView({ showToast }) {
  const [apiKey, setApiKey] = useState('');

  // Load key from localStorage on mount
  useEffect(() => {
    const settings = JSON.parse(localStorage.getItem('sca_settings')) || { geminiKey: "" };
    setApiKey(settings.geminiKey || "");
  }, []);

  const handleSaveSettings = () => {
    localStorage.setItem('sca_settings', JSON.stringify({ geminiKey: apiKey.trim() }));
    showToast("AI Key settings saved successfully!", "success");
  };

  return (
    <div className="glass-card" style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'left', padding: '32px' }}>
      <h2 style={{ fontFamily: 'var(--font-heading)', fontWeight: '800', marginBottom: '24px', color: 'var(--color-primary)' }}>
        📖 User Manual & AI Settings
      </h2>
      
      {/* ── SECTION 1: HOW IT WORKS ── */}
      <div style={{ marginBottom: '36px' }}>
        <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', marginBottom: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '6px' }}>
          🏫 How the Platform Works
        </h3>
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginTop: '12px' }}>
          {/* Teacher Guide Card */}
          <div style={{ background: 'rgba(88, 28, 135, 0.02)', padding: '20px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
            <h4 style={{ color: 'var(--color-primary)', fontFamily: 'var(--font-heading)', fontWeight: '700', marginBottom: '10px' }}>
              👨‍🏫 For Teachers
            </h4>
            <ul style={{ paddingLeft: '16px', margin: 0, fontSize: '0.9rem', lineHeight: '1.6' }}>
              <li style={{ marginBottom: '8px' }}>
                <strong>Create Classroom:</strong> Go to the <em>Classrooms</em> tab and enter a name to generate a unique Class Code. Share this code with students.
              </li>
              <li style={{ marginBottom: '8px' }}>
                <strong>Share Board Work:</strong> Post lecture PDF links inside your active classroom groups for student access.
              </li>
              <li style={{ marginBottom: '8px' }}>
                <strong>Grade Assignments:</strong> Review student homework submissions privately and leave feedback/grades.
              </li>
            </ul>
          </div>

          {/* Student Guide Card */}
          <div style={{ background: 'rgba(217, 119, 6, 0.02)', padding: '20px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
            <h4 style={{ color: 'var(--color-secondary)', fontFamily: 'var(--font-heading)', fontWeight: '700', marginBottom: '10px' }}>
              👨‍🎓 For Students
            </h4>
            <ul style={{ paddingLeft: '16px', margin: 0, fontSize: '0.9rem', lineHeight: '1.6' }}>
              <li style={{ marginBottom: '8px' }}>
                <strong>Join Class:</strong> Enter the Class Code shared by your teacher under the <em>Classrooms</em> tab.
              </li>
              <li style={{ marginBottom: '8px' }}>
                <strong>Private Notes:</strong> Upload lecture documents inside <em>AI Notes</em>. They are saved privately, hidden from teachers and classmates.
              </li>
              <li style={{ marginBottom: '8px' }}>
                <strong>Self-Study Quizzes:</strong> Toggle the "Make Private" checkbox in <em>AI Quizzes</em> to test your skills confidentially.
              </li>
              <li style={{ marginBottom: '8px' }}>
                <strong>Secure Submissions:</strong> Submit homework securely; other students will not see your files.
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* ── SECTION 2: AI ENGINE CONFIG ── */}
      <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '28px' }}>
        <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', marginBottom: '16px' }}>
          🔌 Google Gemini AI Connection
        </h3>
        
        <div className="form-group" style={{ marginBottom: '20px' }}>
          <label className="form-label">Gemini API Key (Optional)</label>
          <input 
            type="password" 
            className="input-field" 
            placeholder="AIzaSy..." 
            value={apiKey} 
            onChange={e => setApiKey(e.target.value)} 
          />
          <p className="text-muted" style={{ fontSize: '0.82rem', marginTop: '6px', lineHeight: '1.5' }}>
            💡 <strong>Why use an API Key?</strong> By default, the platform uses a local, offline script to summarize notes and create quizzes. If you paste a free Gemini API Key, the app upgrades to use <strong>Google's live Gemini AI model</strong> online, which creates much smarter and highly accurate summaries and questions.
          </p>
        </div>

        <button onClick={handleSaveSettings} className="btn" style={{ minWidth: '160px' }}>
          Save AI Setup
        </button>
      </div>
    </div>
  );
}
