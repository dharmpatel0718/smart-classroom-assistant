import React, { useState, useEffect } from 'react';
import { API_BASE } from '../App';

export default function AttendanceView({ currentUser, db, syncCache, showToast }) {
  const role = currentUser.role;
  const courses = db.courses || [];
  const students = db.users || []; // Seeded student list from auth/users
  const attendanceRecords = db.attendance || [];

  // Teacher Form State
  const [courseId, setCourseId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [rollCall, setRollCall] = useState({}); // studentId: present (bool)

  // Initialize course dropdown selection
  useEffect(() => {
    if (courses.length > 0 && !courseId) {
      setCourseId(courses[0].id);
    }
  }, [courses]);

  // Load roll call checklist whenever date/course changes
  useEffect(() => {
    if (!courseId || !date || students.length === 0) return;

    // Check if attendance record exists
    const record = attendanceRecords.find(r => r.date === date && r.courseId === courseId);
    
    const initialRoll = {};
    students.forEach(s => {
      if (record && record.students && record.students.hasOwnProperty(s.id)) {
        initialRoll[s.id] = record.students[s.id];
      } else {
        initialRoll[s.id] = true; // default present
      }
    });
    setRollCall(initialRoll);
  }, [courseId, date, students, attendanceRecords]);

  // Toggle student presence checked state
  const handleToggle = (studentId) => {
    setRollCall(prev => ({
      ...prev,
      [studentId]: !prev[studentId]
    }));
  };

  const handleSaveAttendance = async () => {
    if (!courseId || !date) return;

    const payload = {
      date,
      courseId,
      students: rollCall
    };

    try {
      const res = await fetch(`${API_BASE}/attendance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        showToast("Attendance sheet saved successfully!", "success");
        await syncCache();
      } else {
        showToast("Failed to save attendance sheet.", "danger");
      }
    } catch (err) {
      showToast("Server connection error.", "danger");
    }
  };

  // ==========================================
  // VIEW RENDERERS
  // ==========================================

  const renderTeacherView = () => {
    return (
      <>
        <div className="glass-card" style={{ marginBottom: '24px', textAlign: 'left' }}>
          <h3 className="card-title">Attendance Roll Call</h3>
          <div className="dashboard-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: 0 }}>
            <div className="form-group">
              <label className="form-label">Select Course</label>
              <select className="input-field" value={courseId} onChange={e => setCourseId(e.target.value)}>
                {courses.map(c => (
                  <option key={c.id} value={c.id}>{c.code} - {c.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Select Date</label>
              <input type="date" className="input-field" value={date} onChange={e => setDate(e.target.value)} />
            </div>
          </div>
        </div>

        <div className="glass-card">
          <div className="flex justify-between align-center" style={{ marginBottom: '16px' }}>
            <h3 className="card-title" style={{ marginBottom: 0 }}>Student Roll List</h3>
            <button onClick={handleSaveAttendance} className="btn">Save Attendance</button>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                <th style={{ padding: '12px 8px' }}>Student Name</th>
                <th style={{ padding: '12px 8px' }}>Roll Number</th>
                <th style={{ padding: '12px 8px', textAlign: 'center' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {students.map(s => (
                <tr key={s.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <td style={{ padding: '14px 8px', fontWeight: '500' }}>{s.name}</td>
                  <td style={{ padding: '14px 8px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>{s.rollNo}</td>
                  <td style={{ padding: '14px 8px', textAlign: 'center' }}>
                    <label style={{ position: 'relative', display: 'inline-block', width: '44px', height: '24px' }}>
                      <input type="checkbox" checked={!!rollCall[s.id]} onChange={() => handleToggle(s.id)} style={{ opacity: 0, width: 0, height: 0 }} className="att-checkbox-input" />
                      <span className="att-slider" style={{ position: 'absolute', cursor: 'pointer', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'var(--color-danger)', transition: '.3s', borderRadius: '24px' }}></span>
                    </label>
                  </td>
                </tr>
              ))}
              {students.length === 0 && (
                <tr>
                  <td colSpan="3" className="text-center text-muted" style={{ padding: '20px 0' }}>No students enrolled.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </>
    );
  };

  const renderStudentView = () => {
    let presentClasses = 0;
    let totalClasses = 0;
    const historyLogs = [];

    // Filter records chronologically
    [...attendanceRecords].sort((a, b) => new Date(b.date) - new Date(a.date)).forEach(r => {
      if (r.students && r.students.hasOwnProperty(currentUser.id)) {
        totalClasses++;
        const isPresent = r.students[currentUser.id];
        if (isPresent) presentClasses++;

        const course = courses.find(c => c.id === r.courseId);
        historyLogs.push({
          id: r.id || `${r.date}-${r.courseId}`,
          date: r.date,
          courseName: course ? course.name : "General Class",
          courseCode: course ? course.code : "GEN",
          status: isPresent
        });
      }
    });

    const percentage = totalClasses > 0 ? Math.round((presentClasses / totalClasses) * 100) : 100;

    return (
      <div className="dashboard-grid" style={{ gridTemplateColumns: '1fr 2fr' }}>
        {/* Progress gauge dial card */}
        <div className="glass-card flex flex-col align-center justify-between text-center" style={{ minHeight: '300px' }}>
          <h3 className="card-title">Overall Attendance</h3>
          <div style={{ position: 'relative', width: '150px', height: '150px' }}>
            <svg viewBox="0 0 36 36" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
              <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="rgba(255, 255, 255, 0.05)" strokeWidth="3" />
              <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke={percentage >= 75 ? 'var(--color-success)' : 'var(--color-danger)'} strokeWidth="3" strokeDasharray={`${percentage}, 100`} style={{ transition: 'var(--transition)' }} />
            </svg>
            <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', fontSize: '1.8rem', fontFamily: 'var(--font-heading)', fontWeight: '800', color: percentage >= 75 ? 'var(--text-main)' : 'var(--color-danger)' }}>
              {percentage}%
            </div>
          </div>
          <p className="text-muted" style={{ fontSize: '0.85rem' }}>Must maintain above 75% for exam eligibility</p>
        </div>

        {/* History log logs */}
        <div className="glass-card">
          <h3 className="card-title">Attendance History Logs</h3>
          <div className="item-list">
            {historyLogs.map(log => (
              <div key={log.id} className="list-item">
                <div className="item-meta">
                  <span className="item-title">{log.courseCode} - {log.courseName}</span>
                  <span className="item-subtitle">Class Date: {log.date}</span>
                </div>
                <div>
                  {log.status ? (
                    <span className="badge badge-success">Present</span>
                  ) : (
                    <span className="badge badge-danger">Absent</span>
                  )}
                </div>
              </div>
            ))}
            {historyLogs.length === 0 && (
              <div className="text-center text-muted" style={{ padding: '40px 0' }}>
                <p>No classroom attendance logs recorded yet.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return role === 'teacher' ? renderTeacherView() : renderStudentView();
}
