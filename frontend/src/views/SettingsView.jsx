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
    showToast("AI Key saved successfully!", "success");
  };

  const isConnected = apiKey.trim().startsWith("AIzaSy");

  return (
    <div className="glass-card" style={{ maxWidth: '650px', margin: '0 auto', textAlign: 'left', padding: '32px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontWeight: '800', color: 'var(--color-primary)', marginBottom: '4px' }}>
            🔌 Gemini AI Engine Setup
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Connect Google Gemini AI to boost note summaries and quiz accuracy.
          </p>
        </div>
        <span className={`badge ${isConnected ? 'badge-success' : 'badge-danger'}`} style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
          {isConnected ? '🟢 Live Gemini Connected' : '⚪ Offline Mode'}
        </span>
      </div>
      
      {/* Key Input */}
      <div className="form-group" style={{ marginBottom: '24px' }}>
        <label className="form-label">Google Gemini API Key</label>
        <div style={{ display: 'flex', gap: '10px' }}>
          <input 
            type="password" 
            className="input-field" 
            placeholder="Paste AIzaSy... key here" 
            value={apiKey} 
            onChange={e => setApiKey(e.target.value)} 
          />
          <button onClick={handleSaveSettings} className="btn" style={{ whiteSpace: 'nowrap' }}>
            Save Key
          </button>
        </div>
      </div>

      {/* Short 3-Step Guide */}
      <div style={{ background: 'var(--bg-item)', padding: '20px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
        <h4 style={{ fontFamily: 'var(--font-heading)', fontSize: '0.95rem', fontWeight: '700', marginBottom: '12px', color: 'var(--text-main)' }}>
          🚀 Quick Setup Guide (3 Steps)
        </h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
          <div>
            <strong style={{ color: 'var(--color-primary)' }}>1. Get Free Key:</strong> Create a key at{' '}
            <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-secondary)', textDecoration: 'underline' }}>
              Google AI Studio
            </a>
          </div>
          <div>
            <strong style={{ color: 'var(--color-primary)' }}>2. Paste & Save:</strong> Enter your key above and click <em>Save Key</em>.
          </div>
          <div>
            <strong style={{ color: 'var(--color-primary)' }}>3. Enjoy Live AI:</strong> Your <em>AI Notes</em> summaries & <em>AI Quizzes</em> will automatically use live Google Gemini!
          </div>
        </div>
      </div>
    </div>
  );
}
