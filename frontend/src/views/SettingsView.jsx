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
    showToast("Settings saved successfully!", "success");
  };

  return (
    <div className="glass-card" style={{ maxWidth: '600px', margin: '0 auto', textAlign: 'left' }}>
      <h3 className="card-title">System Configuration</h3>
      
      <div className="form-group" style={{ marginBottom: '24px' }}>
        <label className="form-label">Gemini AI API Key (Optional)</label>
        <input type="password" className="input-field" placeholder="Enter your AIzaSy... key for live AI generation" value={apiKey} onChange={e => setApiKey(e.target.value)} />
        <p className="text-muted" style={{ fontSize: '0.8rem', marginTop: '4px' }}>
          If entered, the Summarizer and Quiz Generator will fetch actual live answers from Google's Gemini API model. If left empty, a robust local rule-based AI engine generates them offline.
        </p>
      </div>

      <button onClick={handleSaveSettings} className="btn">
        Save Settings
      </button>
    </div>
  );
}
