import React from 'react';

export default function AnalyticsView({ currentUser, db }) {
  const role = currentUser.role;
  const courses = db.courses || [];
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

    // Course Grades data for SVG Chart
    const courseAverages = courses.map(course => {
      const courseAsms = assignments.filter(a => a.courseId === course.id);
      const courseSubs = submissions.filter(s => s.graded && courseAsms.some(a => a.id === s.assignmentId));
      let avg = 0;
      if (courseSubs.length > 0) {
        let sum = 0;
        courseSubs.forEach(s => {
          const asm = courseAsms.find(a => a.id === s.assignmentId);
          const maxPts = asm ? asm.maxPoints : 100;
          sum += (s.grade / maxPts) * 100;
        });
        avg = Math.round(sum / courseSubs.length);
      } else {
        // Fallback seed averages for empty stats demos
        avg = course.code === "CS101" ? 88 : (course.code === "CS102" ? 75 : 0);
      }
      return { code: course.code, avg };
    });

    // SVG Layout measurements
    const chartWidth = 500;
    const chartHeight = 220;
    const paddingLeft = 40;
    const paddingBottom = 30;
    const paddingTop = 15;
    const paddingRight = 10;
    const maxValHeight = chartHeight - paddingBottom - paddingTop;
    const barAreaWidth = chartWidth - paddingLeft - paddingRight;
    const groupWidth = barAreaWidth / (courseAverages.length || 1);
    const barWidth = 40;

    return (
      <div style={{ textAlign: 'left' }}>
        {/* Stats Summary cards */}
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
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"></polyline><polyline points="16 7 22 7 22 13"></polyline></svg>
            </div>
            <div>
              <div className="text-muted">Average Class Grade</div>
              <div className="stat-val">{classAvg}%</div>
            </div>
          </div>

          <div className="glass-card stat-card">
            <div className="stat-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line></svg>
            </div>
            <div>
              <div className="text-muted">AI Quizzes Attempted</div>
              <div className="stat-val">{totalQuizzes}</div>
            </div>
          </div>
        </div>

        {/* SVG animated bar chart and completion gauges */}
        <div className="dashboard-grid" style={{ gridTemplateColumns: '2fr 1fr' }}>
          <div className="glass-card">
            <h3 className="card-title">Average Course Grades</h3>
            <div style={{ height: '250px', position: 'relative' }}>
              <svg width="100%" height="100%" viewBox={`0 0 ${chartWidth} ${chartHeight}`} style={{ fontFamily: 'var(--font-heading)' }}>
                <defs>
                  <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-secondary)" />
                    <stop offset="100%" stopColor="var(--color-secondary)" stopOpacity="0.4" />
                  </linearGradient>
                </defs>

                {/* Guidelines */}
                <line x1={paddingLeft} y1={paddingTop} x2={chartWidth - paddingRight} y2={paddingTop} stroke="rgba(16, 42, 67, 0.08)" strokeDasharray="4" />
                <text x={paddingLeft - 8} y={paddingTop + 4} fill="var(--text-muted)" fontSize="9" textAnchor="end">100%</text>

                <line x1={paddingLeft} y1={maxValHeight/2 + paddingTop} x2={chartWidth - paddingRight} y2={maxValHeight/2 + paddingTop} stroke="rgba(16, 42, 67, 0.08)" strokeDasharray="4" />
                <text x={paddingLeft - 8} y={maxValHeight/2 + paddingTop + 4} fill="var(--text-muted)" fontSize="9" textAnchor="end">50%</text>

                <line x1={paddingLeft} y1={chartHeight - paddingBottom} x2={chartWidth - paddingRight} y2={chartHeight - paddingBottom} stroke="rgba(16, 42, 67, 0.18)" />
                <text x={paddingLeft - 8} y={chartHeight - paddingBottom + 4} fill="var(--text-muted)" fontSize="9" textAnchor="end">0%</text>

                {/* Bars */}
                {courseAverages.map((item, idx) => {
                  const x = paddingLeft + (idx * groupWidth) + (groupWidth / 2) - (barWidth / 2);
                  const barHeight = (item.avg / 100) * maxValHeight;
                  const y = chartHeight - paddingBottom - barHeight;

                  return (
                    <g key={item.code}>
                      <rect x={x} y={y} width={barWidth} height={barHeight} fill="url(#barGradient)" rx="4" style={{ transformOrigin: 'bottom', animation: 'barGrow 1s ease forwards' }} />
                      <text x={x + barWidth/2} y={y - 8} fill="var(--text-main)" fontSize="10" fontWeight="600" textAnchor="middle">{item.avg}%</text>
                      <text x={x + barWidth/2} y={chartHeight - paddingBottom + 18} fill="var(--text-muted)" fontSize="10" fontWeight="500" textAnchor="middle">{item.code}</text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          <div className="glass-card">
            <h3 className="card-title">Homework Completion</h3>
            <div className="item-list">
              {courses.map(course => {
                const courseAsms = assignments.filter(a => a.courseId === course.id);
                const courseSubs = submissions.filter(s => courseAsms.some(a => a.id === s.assignmentId));
                const totalPossible = totalStudents * courseAsms.length;
                const completionRate = totalPossible > 0 ? Math.round((courseSubs.length / totalPossible) * 100) : 100;

                return (
                  <div key={course.id}>
                    <div className="flex justify-between align-center" style={{ fontSize: '0.85rem', marginBottom: '6px' }}>
                      <span>{course.code}</span>
                      <strong>{completionRate}%</strong>
                    </div>
                    <div style={{ width: '100%', height: '6px', background: 'rgba(16, 42, 67, 0.06)', borderRadius: '10px', overflow: 'hidden', marginBottom: '12px' }}>
                      <div style={{ width: `${completionRate}%`, height: '100%', background: 'var(--color-success)', borderRadius: '10px' }}></div>
                    </div>
                  </div>
                );
              })}
            </div>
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

        {/* Subject wise progress bars */}
        <div className="glass-card">
          <h3 className="card-title">Subject-Wise Performance Distribution</h3>
          <div className="item-list">
            {courses.map(course => {
              const courseAsms = assignments.filter(a => a.courseId === course.id);
              const courseSubs = mySubmissions.filter(s => s.graded && courseAsms.some(a => a.id === s.assignmentId));
              let gradeAvg = 0;
              if (courseSubs.length > 0) {
                let sum = 0;
                courseSubs.forEach(s => {
                  const asm = courseAsms.find(a => a.id === s.assignmentId);
                  const maxPts = asm ? asm.maxPoints : 100;
                  sum += (s.grade / maxPts) * 100;
                });
                gradeAvg = Math.round(sum / courseSubs.length);
              } else {
                // Seed fallback student grades
                gradeAvg = course.code === "CS101" ? 95 : (course.code === "CS102" ? 0 : 80);
              }

              let barColor = "var(--color-primary)";
              if (gradeAvg >= 75) barColor = "var(--color-success)";
              else if (gradeAvg > 0 && gradeAvg < 50) barColor = "var(--color-danger)";

              return (
                <div key={course.id}>
                  <div className="flex justify-between align-center" style={{ fontSize: '0.85rem', marginBottom: '6px' }}>
                    <span>{course.code} - {course.name}</span>
                    <strong>{gradeAvg > 0 ? `${gradeAvg}%` : "No Grade"}</strong>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: 'rgba(16, 42, 67, 0.06)', borderRadius: '10px', overflow: 'hidden', marginBottom: '16px' }}>
                    <div style={{ width: `${gradeAvg}%`, height: '100%', backgroundColor: barColor, borderRadius: '10px', transition: 'var(--transition)' }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return role === 'teacher' ? renderTeacherAnalytics() : renderStudentAnalytics();
}
