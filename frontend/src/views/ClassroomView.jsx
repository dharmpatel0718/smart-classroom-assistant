import React, { useState, useEffect } from 'react';
import { API_BASE } from '../App';

export default function ClassroomView({ currentUser, db, syncCache, showToast, setModalContent, closeModal }) {
  const [activeGroup, setActiveGroup] = useState(null);
  const [boardWorks, setBoardWorks] = useState([]);
  
  // Form states
  const [className, setClassName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [pdfTitle, setPdfTitle] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const groups = db.groups || [];

  // Sync active group's board works when activeGroup changes
  useEffect(() => {
    if (activeGroup) {
      fetchBoardWorks(activeGroup.id);
    }
  }, [activeGroup, groups]);

  const fetchBoardWorks = async (groupId) => {
    try {
      const res = await fetch(`${API_BASE}/boardwork/${groupId}`);
      if (res.ok) {
        const data = await res.json();
        setBoardWorks(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!className) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/groups`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: className,
          teacherId: currentUser.id
        })
      });

      if (res.ok) {
        showToast("Classroom created successfully!", "success");
        setClassName('');
        await syncCache();
      } else {
        showToast("Failed to create classroom.", "danger");
      }
    } catch (err) {
      showToast("Connection error.", "danger");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleJoinGroup = async (e) => {
    e.preventDefault();
    if (!joinCode) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/groups/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: joinCode.trim().toUpperCase(),
          studentId: currentUser.id
        })
      });

      if (res.ok) {
        showToast("Successfully joined class!", "success");
        setJoinCode('');
        await syncCache();
      } else {
        const data = await res.json();
        showToast(data.error || "Failed to join class.", "danger");
      }
    } catch (err) {
      showToast("Connection error.", "danger");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddBoardWork = async (e) => {
    e.preventDefault();
    if (!pdfTitle || !pdfUrl || !activeGroup) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/boardwork`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: pdfTitle,
          fileUrl: pdfUrl,
          groupId: activeGroup.id,
          uploadedBy: currentUser.name
        })
      });

      if (res.ok) {
        showToast("Board Work shared successfully!", "success");
        setPdfTitle('');
        setPdfUrl('');
        await fetchBoardWorks(activeGroup.id);
      } else {
        showToast("Failed to share PDF.", "danger");
      }
    } catch (err) {
      showToast("Connection error.", "danger");
    } finally {
      setIsSubmitting(false);
    }
  };

  const openPdfModal = (bw) => {
    setModalContent(
      <div style={{ height: '70vh', display: 'flex', flexDirection: 'column' }}>
        <h2 style={{ fontFamily: 'var(--font-heading)', marginBottom: '4px' }}>{bw.title}</h2>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '16px' }}>Shared by: {bw.uploadedBy}</p>
        
        {/* Render PDF in iframe */}
        <iframe 
          src={bw.fileUrl} 
          title={bw.title} 
          width="100%" 
          height="100%" 
          style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)' }}
        />
      </div>
    );
  };

  return (
    <div className="dashboard-grid" style={{ gridTemplateColumns: '1fr 2fr' }}>
      {/* LEFT COLUMN: Groups navigation & Creation/Joining */}
      <div className="glass-card flex flex-col gap-lg" style={{ textAlign: 'left' }}>
        <div>
          <h3 className="card-title" style={{ marginBottom: '16px' }}>My Classrooms</h3>
          <div className="item-list">
            {groups.map(g => (
              <div 
                key={g.id} 
                className={`list-item ${activeGroup?.id === g.id ? 'active' : ''}`}
                style={{ 
                  cursor: 'pointer',
                  borderLeft: activeGroup?.id === g.id ? '4px solid var(--color-secondary)' : '1px solid var(--border-color)',
                  background: activeGroup?.id === g.id ? 'var(--color-primary-glow)' : 'var(--bg-item)'
                }}
                onClick={() => setActiveGroup(g)}
              >
                <div>
                  <strong style={{ display: 'block', color: 'var(--text-main)' }}>{g.name}</strong>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Code: {g.code}</span>
                </div>
              </div>
            ))}
            {groups.length === 0 && (
              <p className="text-muted" style={{ padding: '20px 0', textAlign: 'center' }}>No classrooms joined yet.</p>
            )}
          </div>
        </div>

        {/* Action Panel: Teacher creates / Student joins */}
        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
          {currentUser.role === 'teacher' ? (
            <form onSubmit={handleCreateGroup}>
              <h4 style={{ fontFamily: 'var(--font-heading)', fontWeight: '600', marginBottom: '12px' }}>Create New Class</h4>
              <div className="form-group">
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="e.g. Science Section A" 
                  required 
                  value={className}
                  onChange={e => setClassName(e.target.value)}
                />
              </div>
              <button type="submit" className="btn" style={{ width: '100%' }} disabled={isSubmitting}>
                Create Class
              </button>
            </form>
          ) : (
            <form onSubmit={handleJoinGroup}>
              <h4 style={{ fontFamily: 'var(--font-heading)', fontWeight: '600', marginBottom: '12px' }}>Join a Classroom</h4>
              <div className="form-group">
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="Enter 6-digit Code" 
                  maxLength={6}
                  required 
                  value={joinCode}
                  onChange={e => setJoinCode(e.target.value)}
                />
              </div>
              <button type="submit" className="btn" style={{ width: '100%' }} disabled={isSubmitting}>
                Join Class
              </button>
            </form>
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: Active Classroom Details */}
      <div className="glass-card" style={{ textAlign: 'left' }}>
        {activeGroup ? (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px', marginBottom: '24px' }}>
              <div>
                <h2 style={{ fontFamily: 'var(--font-heading)', fontWeight: '800', color: 'var(--color-primary)' }}>{activeGroup.name}</h2>
                <span className="badge" style={{ marginTop: '6px', background: 'var(--color-primary-glow)', color: 'var(--color-primary)', fontWeight: 'bold' }}>
                  CLASS CODE: {activeGroup.code}
                </span>
              </div>
            </div>

            {/* Board Work PDFs Section */}
            <div style={{ marginBottom: '40px' }}>
              <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.2rem', marginBottom: '16px' }}>📁 Shared Board Work PDFs</h3>
              <div className="item-list">
                {boardWorks.map(bw => (
                  <div key={bw.id} className="list-item">
                    <div>
                      <strong style={{ display: 'block', color: 'var(--text-main)' }}>{bw.title}</strong>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Shared by {bw.uploadedBy} on {bw.uploadedAt}</span>
                    </div>
                    <button className="btn" style={{ padding: '6px 16px', fontSize: '0.85rem' }} onClick={() => openPdfModal(bw)}>
                      Open PDF
                    </button>
                  </div>
                ))}
                {boardWorks.length === 0 && (
                  <p className="text-muted" style={{ padding: '20px 0', textAlign: 'center' }}>No board work shared yet.</p>
                )}
              </div>
            </div>

            {/* Teacher Only: Share New PDF Form */}
            {currentUser.role === 'teacher' && (
              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '24px' }}>
                <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.2rem', marginBottom: '16px' }}>📤 Share New Board Work PDF</h3>
                <form onSubmit={handleAddBoardWork} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div className="form-group">
                    <label className="form-label">Document Title</label>
                    <input 
                      type="text" 
                      className="input-field" 
                      placeholder="e.g. Chapter 1 Notes" 
                      required 
                      value={pdfTitle}
                      onChange={e => setPdfTitle(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">PDF Document URL</label>
                    <input 
                      type="url" 
                      className="input-field" 
                      placeholder="https://example.com/file.pdf" 
                      required 
                      value={pdfUrl}
                      onChange={e => setPdfUrl(e.target.value)}
                    />
                  </div>
                  <div style={{ gridColumn: 'span 2' }}>
                    <button type="submit" className="btn" style={{ width: '100%' }} disabled={isSubmitting}>
                      Share PDF Document
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '40vh', color: 'var(--text-muted)' }}>
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ marginBottom: '16px' }}>
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
            </svg>
            <p style={{ fontSize: '1.1rem', fontWeight: '500' }}>Select a classroom from the left to view shared PDFs.</p>
          </div>
        )}
      </div>
    </div>
  );
}
