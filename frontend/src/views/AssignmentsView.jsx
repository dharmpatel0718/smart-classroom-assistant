import React, { useState } from 'react';
import { API_BASE } from '../App';

export default function AssignmentsView({ currentUser, db, syncCache, showToast, setModalContent, closeModal }) {
  const role = currentUser.role;
  const assignments = db.assignments || [];
  const submissions = db.submissions || [];
  const courses = db.courses || [];

  // ==========================================
  // TEACHER MODALS & SUBMISSIONS
  // ==========================================

  const CreateAssignmentModal = () => {
    const [title, setTitle] = useState('');
    const [courseId, setCourseId] = useState(courses[0]?.id || '');
    const [dueDate, setDueDate] = useState('');
    const [maxPoints, setMaxPoints] = useState(100);
    const [description, setDescription] = useState('');

    const handleSubmit = async (e) => {
      e.preventDefault();
      if (!title || !description || !dueDate) return;

      const payload = { title, description, courseId, dueDate, maxPoints: parseInt(maxPoints, 10) };
      try {
        const res = await fetch(`${API_BASE}/assignments`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          showToast("Assignment published successfully!", "success");
          await syncCache();
          closeModal();
        } else {
          showToast("Failed to create assignment.", "danger");
        }
      } catch (err) {
        showToast("Connection error.", "danger");
      }
    };

    return (
      <form onSubmit={handleSubmit} style={{ textAlign: 'left' }}>
        <h2 style={{ fontFamily: 'var(--font-heading)', marginBottom: '20px' }}>Create New Assignment</h2>
        <div className="form-group">
          <label className="form-label">Assignment Title</label>
          <input type="text" className="input-field" placeholder="e.g. SDLC Case Study" required value={title} onChange={e => setTitle(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Select Course</label>
          <select className="input-field" value={courseId} onChange={e => setCourseId(e.target.value)} required>
            {courses.map(c => (
              <option key={c.id} value={c.id}>{c.code} - {c.name}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Due Date</label>
          <input type="date" className="input-field" required value={dueDate} onChange={e => setDueDate(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Max Points</label>
          <input type="number" className="input-field" min="1" max="100" required value={maxPoints} onChange={e => setMaxPoints(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Instructions</label>
          <textarea className="input-field" rows="4" placeholder="Describe instructions..." required value={description} onChange={e => setDescription(e.target.value)}></textarea>
        </div>
        <button type="submit" className="btn" style={{ width: '100%', marginTop: '10px' }}>Publish Assignment</button>
      </form>
    );
  };

  const openCreateModal = () => {
    setModalContent(<CreateAssignmentModal />);
  };

  const GradeSubmissionModal = ({ sub, maxPts }) => {
    const [grade, setGrade] = useState('');
    const [feedback, setFeedback] = useState('');

    const handleGradeSubmit = async (e) => {
      e.preventDefault();
      if (!grade || !feedback) return;

      try {
        const res = await fetch(`${API_BASE}/submissions/${sub.id}/grade`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ grade: parseInt(grade, 10), feedback })
        });
        if (res.ok) {
          showToast("Submission graded successfully!", "success");
          await syncCache();
          closeModal();
        } else {
          showToast("Failed to post grades.", "danger");
        }
      } catch (err) {
        showToast("Connection error.", "danger");
      }
    };

    return (
      <form onSubmit={handleGradeSubmit} style={{ textAlign: 'left' }}>
        <h2 style={{ fontFamily: 'var(--font-heading)', marginBottom: '4px' }}>Grade Submission</h2>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '20px' }}>
          Student: {sub.studentName}
        </p>

        <div style={{
          background: 'rgba(0,0,0,0.15)',
          padding: '12px 16px',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-color)',
          marginBottom: '20px',
          fontSize: '0.95rem'
        }}>
          <strong>Student Response:</strong>
          <p style={{ whiteSpace: 'pre-wrap', marginTop: '6px', color: 'var(--text-muted)' }}>{sub.content}</p>
        </div>

        <div className="form-group">
          <label className="form-label">Assign Score (Out of {maxPts})</label>
          <input type="number" className="input-field" min="0" max={maxPts} required value={grade} onChange={e => setGrade(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Teacher Feedback Comments</label>
          <textarea className="input-field" rows="3" placeholder="Good writeup..." required value={feedback} onChange={e => setFeedback(e.target.value)}></textarea>
        </div>
        <button type="submit" className="btn" style={{ width: '100%', marginTop: '10px' }}>Post Evaluation</button>
      </form>
    );
  };

  const openGradeModal = (sub, maxPts) => {
    setModalContent(<GradeSubmissionModal sub={sub} maxPts={maxPts} />);
  };

  // ==========================================
  // STUDENT MODALS & SUBMISSIONS
  // ==========================================

  const SubmitHomeworkModal = ({ asm }) => {
    const [content, setContent] = useState('');

    const handleHomeworkSubmit = async (e) => {
      e.preventDefault();
      if (!content) return;

      const payload = {
        assignmentId: asm.id,
        studentId: currentUser.id,
        studentName: currentUser.name,
        content: content
      };

      try {
        const res = await fetch(`${API_BASE}/submissions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          showToast("Assignment uploaded successfully!", "success");
          await syncCache();
          closeModal();
        } else {
          showToast("Failed to upload submission.", "danger");
        }
      } catch (err) {
        showToast("Connection error.", "danger");
      }
    };

    return (
      <form onSubmit={handleHomeworkSubmit} style={{ textAlign: 'left' }}>
        <h2 style={{ fontFamily: 'var(--font-heading)', marginBottom: '4px' }}>Submit Coursework</h2>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '20px' }}>Task: {asm.title}</p>
        
        <div style={{
          background: 'rgba(0,0,0,0.1)',
          padding: '12px',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--border-color)',
          marginBottom: '20px',
          fontSize: '0.85rem',
          color: 'var(--text-muted)'
        }}>
          <strong>Description:</strong> {asm.description}
        </div>

        <div className="form-group">
          <label className="form-label">Write response / paste link</label>
          <textarea className="input-field" rows="6" placeholder="Write response content here..." required value={content} onChange={e => setContent(e.target.value)}></textarea>
        </div>
        <button type="submit" className="btn" style={{ width: '100%', marginTop: '10px' }}>Upload Submission</button>
      </form>
    );
  };

  const openSubmitModal = (asm) => {
    setModalContent(<SubmitHomeworkModal asm={asm} />);
  };

  const openFeedbackModal = (sub, maxPts) => {
    setModalContent(
      <div>
        <h2 style={{ fontFamily: 'var(--font-heading)', marginBottom: '4px' }}>Grades & feedback</h2>
        <div style={{ margin: '20px 0', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px', textAlign: 'center' }}>
          <div style={{ fontSize: '2.2rem', fontFamily: 'var(--font-heading)', fontWeight: '800', color: 'var(--color-success)' }}>
            Score: {sub.grade}/{maxPts}
          </div>
        </div>

        <div style={{ marginBottom: '20px', background: 'rgba(0,0,0,0.15)', padding: '12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', fontSize: '0.9rem', textAlign: 'left' }}>
          <strong>Your Response:</strong>
          <p style={{ whiteSpace: 'pre-wrap', marginTop: '6px', color: 'var(--text-muted)' }}>{sub.content}</p>
        </div>

        <div style={{ background: 'rgba(16, 185, 129, 0.05)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-success)', fontSize: '0.95rem', lineHeight: '1.5', textAlign: 'left' }}>
          <strong style={{ color: 'var(--color-success)', display: 'block', marginBottom: '4px' }}>Teacher Comments:</strong>
          <p style={{ color: 'var(--text-main)', fontStyle: 'italic' }}>"{sub.feedback}"</p>
        </div>
      </div>
    );
  };

  // ==========================================
  // VIEW RENDERERS
  // ==========================================

  const renderTeacherView = () => {
    return (
      <>
        <div style={{ marginBottom: '24px', textAlign: 'left' }}>
          <button onClick={openCreateModal} className="btn">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
            <span>Create New Assignment</span>
          </button>
        </div>

        <div className="dashboard-grid">
          <div className="glass-card">
            <h3 className="card-title">Active Assignments</h3>
            <div className="item-list">
              {assignments.map(a => {
                const subCount = submissions.filter(s => s.assignmentId === a.id).length;
                return (
                  <div key={a.id} className="list-item">
                    <div className="item-meta">
                      <span className="item-title">{a.title}</span>
                      <span className="item-subtitle">Due: {a.dueDate} | Max Points: {a.maxPoints}</span>
                    </div>
                    <span className="badge badge-primary">{subCount} Submitted</span>
                  </div>
                );
              })}
              {assignments.length === 0 && <p className="text-muted text-center">No assignments created yet.</p>}
            </div>
          </div>

          <div className="glass-card">
            <h3 className="card-title">Submissions / Grades</h3>
            <div className="item-list">
              {submissions.map(sub => {
                const asm = assignments.find(a => a.id === sub.assignmentId);
                const title = asm ? asm.title : "General Homework";
                const maxPts = asm ? asm.maxPoints : 100;

                return (
                  <div key={sub.id} className="list-item">
                    <div className="item-meta">
                      <span className="item-title">{sub.studentName} - {title}</span>
                      <span className="item-subtitle">Submitted: {sub.submittedDate}</span>
                    </div>
                    <div>
                      {sub.graded ? (
                        <span className="badge badge-success">Graded: {sub.grade}/{maxPts}</span>
                      ) : (
                        <button className="btn" style={{ padding: '4px 10px', fontSize: '0.75rem' }} onClick={() => openGradeModal(sub, maxPts)}>Grade Work</button>
                      )}
                    </div>
                  </div>
                );
              })}
              {submissions.length === 0 && <p className="text-muted text-center">No student work submitted yet.</p>}
            </div>
          </div>
        </div>
      </>
    );
  };

  const renderStudentView = () => {
    const mySubmissions = submissions.filter(s => s.studentId === currentUser.id);
    const pending = assignments.filter(a => !mySubmissions.some(s => s.assignmentId === a.id));

    return (
      <div className="dashboard-grid">
        <div className="glass-card">
          <h3 className="card-title">Active Assignments</h3>
          <div className="item-list">
            {pending.map(a => (
              <div key={a.id} className="list-item">
                <div className="item-meta">
                  <span className="item-title">{a.title}</span>
                  <span className="item-subtitle">Due: {a.dueDate} | Max Points: {a.maxPoints}</span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>{a.description}</span>
                </div>
                <button className="btn" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={() => openSubmitModal(a)}>Submit Work</button>
              </div>
            ))}
            {pending.length === 0 && (
              <div className="text-center text-muted" style={{ padding: '30px 0' }}>
                <p style={{ color: 'var(--color-success)', fontWeight: '600' }}>🎉 All homework submitted!</p>
              </div>
            )}
          </div>
        </div>

        <div className="glass-card">
          <h3 className="card-title">Submissions / Grades</h3>
          <div className="item-list">
            {mySubmissions.map(sub => {
              const asm = assignments.find(a => a.id === sub.assignmentId);
              const title = asm ? asm.title : "General Task";
              const maxPts = asm ? asm.maxPoints : 100;

              return (
                <div key={sub.id} className="list-item">
                  <div className="item-meta">
                    <span className="item-title">{title}</span>
                    <span className="item-subtitle">Submitted: {sub.submittedDate}</span>
                  </div>
                  <div className="flex align-center gap-sm">
                    {sub.graded ? (
                      <>
                        <span className="badge badge-success">Graded: {sub.grade}/{maxPts}</span>
                        <button className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: '0.75rem' }} onClick={() => openFeedbackModal(sub, maxPts)}>Feedback</button>
                      </>
                    ) : (
                      <span className="badge badge-warning">Pending Review</span>
                    )}
                  </div>
                </div>
              );
            })}
            {mySubmissions.length === 0 && <p className="text-muted text-center">No submissions logged.</p>}
          </div>
        </div>
      </div>
    );
  };

  return role === 'teacher' ? renderTeacherView() : renderStudentView();
}
