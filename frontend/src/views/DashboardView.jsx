import React from 'react';

export default function DashboardView({ currentUser, db, navigateTo }) {
  const allNotes = db.notes || [];
  const allAssignments = db.assignments || [];
  const submissions = db.submissions || [];
  const role = currentUser.role;

  // Render teacher specific dashboard metrics
  const renderTeacherDashboard = () => {
    const pendingGrading = submissions.filter(s => !s.graded).length;

    return (
      <>
        {/* Stats Row */}
        <div className="stats-container">
          <div className="glass-card stat-card">
            <div className="stat-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line></svg>
            </div>
            <div>
              <div className="text-muted">Uploaded Notes</div>
              <div className="stat-val">{allNotes.length}</div>
            </div>
          </div>

          <div className="glass-card stat-card">
            <div className="stat-icon success">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path><rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect></svg>
            </div>
            <div>
              <div className="text-muted">Total assignments</div>
              <div className="stat-val">{allAssignments.length}</div>
            </div>
          </div>

          <div className="glass-card stat-card">
            <div className="stat-icon warning">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
            </div>
            <div>
              <div className="text-muted">Pending Reviews</div>
              <div className="stat-val">{pendingGrading}</div>
            </div>
          </div>
        </div>

        {/* Content grid */}
        <div className="dashboard-grid">
          <div className="glass-card">
            <h3 className="card-title">Recent Notes</h3>
            <div className="item-list">
              {allNotes.slice(0, 3).map(n => (
                <div key={n.id} className="list-item">
                  <div className="item-meta">
                    <span className="item-title">{n.title}</span>
                    <span className="item-subtitle">{n.subjectName} • By {n.uploadedBy}</span>
                  </div>
                  <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={() => navigateTo('notes')}>View</button>
                </div>
              ))}
              {allNotes.length === 0 && <p className="text-muted text-center">No notes uploaded yet</p>}
            </div>
          </div>

          <div className="glass-card">
            <h3 className="card-title">Recent Homework Tasks</h3>
            <div className="item-list">
              {allAssignments.slice(0, 3).map(a => (
                <div key={a.id} className="list-item">
                  <div className="item-meta">
                    <span className="item-title">{a.title}</span>
                    <span className="item-subtitle">Due: {a.dueDate}</span>
                  </div>
                  <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={() => navigateTo('assignments')}>Manage</button>
                </div>
              ))}
              {allAssignments.length === 0 && <p className="text-muted text-center">No assignments created yet</p>}
            </div>
          </div>
        </div>
      </>
    );
  };

  // Render student specific dashboard metrics
  const renderStudentDashboard = () => {
    const mySubmissions = submissions.filter(s => s.studentId === currentUser.id);
    const myScores = db.quiz_scores ? db.quiz_scores.filter(q => q.studentId === currentUser.id) : [];

    // Calculate attendance percentage
    const attendanceRecords = db.attendance || [];
    let presentCount = 0;
    let totalClasses = 0;
    attendanceRecords.forEach(sheet => {
      if (sheet.students && sheet.students.hasOwnProperty(currentUser.id)) {
        totalClasses++;
        if (sheet.students[currentUser.id]) presentCount++;
      }
    });
    const attendanceRate = totalClasses > 0 ? Math.round((presentCount / totalClasses) * 100) : 100;
    const pendingHomeworks = allAssignments.filter(a => !mySubmissions.some(s => s.assignmentId === a.id));

    return (
      <>
        {/* Stats Row */}
        <div className="stats-container">
          <div className="glass-card stat-card">
            <div className="stat-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2L2 7l10 5 10-5-10-5z"></path><path d="M2 17l10 5 10-5"></path><path d="M2 12l10 5 10-5"></path></svg>
            </div>
            <div>
              <div className="text-muted">Quizzes Attempted</div>
              <div className="stat-val">{myScores.length}</div>
            </div>
          </div>

          <div className="glass-card stat-card">
            <div className="stat-icon success" style={{
              background: attendanceRate >= 75 ? 'var(--color-success-glow)' : 'var(--color-danger-glow)',
              color: attendanceRate >= 75 ? 'var(--color-success)' : 'var(--color-danger)'
            }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line></svg>
            </div>
            <div>
              <div className="text-muted">Attendance Rate</div>
              <div className="stat-val" style={{ color: attendanceRate >= 75 ? 'inherit' : 'var(--color-danger)' }}>{attendanceRate}%</div>
            </div>
          </div>

          <div className="glass-card stat-card">
            <div className="stat-icon warning">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
            </div>
            <div>
              <div className="text-muted">Homework Pending</div>
              <div className="stat-val">{pendingHomeworks.length}</div>
            </div>
          </div>
        </div>

        {/* Content grid */}
        <div className="dashboard-grid">
          <div className="glass-card">
            <h3 className="card-title">Class Study Vault</h3>
            <div className="item-list">
              {allNotes.slice(0, 3).map(n => (
                <div key={n.id} className="list-item">
                  <div className="item-meta">
                    <span className="item-title">{n.title}</span>
                    <span className="item-subtitle">{n.subjectName} • By {n.uploadedBy}</span>
                  </div>
                  <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={() => navigateTo('notes')}>Study</button>
                </div>
              ))}
              {allNotes.length === 0 && <p className="text-muted text-center">No notes uploaded yet</p>}
            </div>
          </div>

          <div className="glass-card">
            <h3 className="card-title">Your Pending Tasks</h3>
            <div className="item-list">
              {pendingHomeworks.slice(0, 3).map(a => (
                <div key={a.id} className="list-item">
                  <div className="item-meta">
                    <span className="item-title">{a.title}</span>
                    <span className="item-subtitle">Due Date: {a.dueDate}</span>
                  </div>
                  <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={() => navigateTo('assignments')}>Submit</button>
                </div>
              ))}
              {pendingHomeworks.length === 0 && (
                <p className="text-muted text-center" style={{ color: 'var(--color-success)', fontWeight: '600' }}>
                  🎉 All homework submitted!
                </p>
              )}
            </div>
          </div>
        </div>
      </>
    );
  };

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
      <div className="dashboard-welcome" style={{ marginBottom: '36px', textAlign: 'left' }}>
        <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '2.6rem', fontWeight: '700', color: 'var(--text-main)', marginBottom: '8px' }}>
          Welcome back, {currentUser.name}
        </h1>
        <p style={{ fontStyle: 'italic', color: 'var(--text-muted)', fontSize: '1.1rem', fontFamily: 'var(--font-heading)' }}>
          {role === 'teacher' 
            ? "Manage class notes, track daily rosters, and grade homework submissions."
            : "Access uploaded lecture notes, take AI study quizzes, and review your syllabus tasks."}
        </p>
      </div>
      {role === 'teacher' ? renderTeacherDashboard() : renderStudentDashboard()}
    </div>
  );
}
