import React from 'react';

export default function AnalyticsView({ currentUser, db }) {
  const role = currentUser.role;
  const assignments = db.assignments || [];
  const submissions = db.submissions || [];
  const quizScores = db.quiz_scores || [];
  const students = db.users || [];

  const renderTeacherAnalytics = () => {
    // 1. Calculations
    const totalStudents = students.length;
    const totalQuizzes = quizScores.length;

    const gradedSubs = submissions.filter(s => s.graded);
    let classAvg = 100;
    if (gradedSubs.length > 0) {
      let pctSum = 0;
      gradedSubs.forEach(sub => {
        const asm = assignments.find(a => a.id === sub.assignmentId);
        const maxPts = asm ? asm.maxPoints : 100;
        pctSum += (sub.grade / maxPts) * 100;
      });
      classAvg = Math.round(pctSum / gradedSubs.length);
    }

    // Homework completion rate
    const totalPossible = totalStudents * (assignments.length || 1);
    const completionRate = totalPossible > 0 ? Math.min(100, Math.round((submissions.length / totalPossible) * 100)) : 100;

    return (
      <div style={{ textAlign: 'left' }}>
        {/* KPI stat cards */}
        <div className="stats-container">
          <div className="glass-card stat-card">
            <div className="stat-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
            </div>
            <div>
              <div className="text-muted">Total Enrolled Students</div>
              <div className="stat-val">{totalStudents}</div>
            </div>
          </div>

          <div className="glass-card stat-card">
            <div className="stat-icon success">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>
            </div>
            <div>
              <div className="text-muted">Average Homework Grade</div>
              <div className="stat-val">{classAvg}%</div>
            </div>
          </div>

          <div className="glass-card stat-card">
            <div className="stat-icon secondary">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="7"></circle><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"></polyline></svg>
            </div>
            <div>
              <div className="text-muted">Completed Quizzes</div>
              <div className="stat-val">{totalQuizzes}</div>
            </div>
          </div>
        </div>

        {/* Completion Progress Bar Card */}
        <div className="glass-card" style={{ marginTop: '24px' }}>
          <h3 className="card-title">Overall Homework Submission Rate</h3>
          <div className="flex justify-between align-center" style={{ fontSize: '0.9rem', marginBottom: '8px' }}>
            <span>Class Submissions Completed</span>
            <strong>{completionRate}%</strong>
          </div>
          <div style={{ width: '100%', height: '10px', background: 'rgba(16, 42, 67, 0.06)', borderRadius: '10px', overflow: 'hidden' }}>
            <div style={{ width: `${completionRate}%`, height: '100%', background: 'var(--color-success)', borderRadius: '10px', transition: 'var(--transition)' }}></div>
          </div>
        </div>
      </div>
    );
  };

  const renderStudentAnalytics = () => {
    const studentId = currentUser.id;
    const myQuizzes = quizScores.filter(s => s.studentId === studentId);
    const mySubmissions = submissions.filter(s => s.studentId === studentId);

    // Quiz average calculation
    let quizAvg = 100;
    if (myQuizzes.length > 0) {
      const sum = myQuizzes.reduce((acc, q) => acc + q.percentage, 0);
      quizAvg = Math.round(sum / myQuizzes.length);
    }

    // Attendance rate
    const attendanceRecords = db.attendance || [];
    let presentCount = 0;
    let totalClasses = 0;
    attendanceRecords.forEach(sheet => {
      if (sheet.students && sheet.students.hasOwnProperty(studentId)) {
        totalClasses++;
        if (sheet.students[studentId]) presentCount++;
      }
    });
    const attendanceRate = totalClasses > 0 ? Math.round((presentCount / totalClasses) * 100) : 100;

    return (
      <div style={{ textAlign: 'left' }}>
        {/* Personal stats cards */}
        <div className="stats-container">
          <div className="glass-card stat-card">
            <div className="stat-icon success">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="7"></circle><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"></polyline></svg>
            </div>
            <div>
              <div className="text-muted">Your Quiz Average</div>
              <div className="stat-val">{quizAvg}%</div>
            </div>
          </div>

          <div className="glass-card stat-card">
            <div className="stat-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path><rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect></svg>
            </div>
            <div>
              <div className="text-muted">Submitted Homeworks</div>
              <div className="stat-val">{mySubmissions.length}/{assignments.length}</div>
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
              <div className="stat-val">{attendanceRate}%</div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return role === 'teacher' ? renderTeacherAnalytics() : renderStudentAnalytics();
}
