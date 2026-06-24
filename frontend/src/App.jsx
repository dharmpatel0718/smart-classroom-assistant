import React, { useState, useEffect } from 'react';

// API Server Base Address
export const API_BASE = 'http://127.0.0.1:5000/api';

// Export views globally so they are easy to import
import DashboardView from './views/DashboardView';
import NotesView from './views/NotesView';
import AssignmentsView from './views/AssignmentsView';
import AttendanceView from './views/AttendanceView';
import QuizView from './views/QuizView';
import AnalyticsView from './views/AnalyticsView';
import SettingsView from './views/SettingsView';
import LandingPage from './views/LandingPage';

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = sessionStorage.getItem('sca_current_user');
    return saved ? JSON.parse(saved) : null;
  });
  
  const [activeView, setActiveView] = useState('dashboard');
  const [modalContent, setModalContent] = useState(null);
  const [toasts, setToasts] = useState([]);
  
  // Show landing page first if user is not logged in
  const [showLanding, setShowLanding] = useState(() => {
    return !sessionStorage.getItem('sca_current_user');
  });

  // Database Cache State
  const [db, setDb] = useState({
    users: [],
    courses: [],
    notes: [],
    assignments: [],
    submissions: [],
    attendance: [],
    quizzes: [],
    quiz_scores: []
  });

  // Auth Overlay Form States
  const [authMode, setAuthMode] = useState('login'); // 'login' or 'signup'
  const [authRole, setAuthRole] = useState('student'); // 'student' or 'teacher'
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authMobile, setAuthMobile] = useState('');

  // Toast System
  const showToast = (message, type = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  // Sync database cache from backend
  const syncCache = async () => {
    try {
      const endpoints = [
        { name: 'courses', path: '/courses' },
        { name: 'notes', path: '/notes' },
        { name: 'assignments', path: '/assignments' },
        { name: 'submissions', path: '/submissions' },
        { name: 'attendance', path: '/attendance' },
        { name: 'quizzes', path: '/quizzes' },
        { name: 'quiz_scores', path: '/quiz-scores' },
        { name: 'users', path: '/auth/users' } // Students list
      ];

      const results = await Promise.all(
        endpoints.map(ep => fetch(`${API_BASE}${ep.path}`).then(res => {
          if (!res.ok) throw new Error("Fetch failed " + ep.path);
          return res.json();
        }))
      );

      const newDb = {};
      endpoints.forEach((ep, idx) => {
        newDb[ep.name] = results[idx];
      });
      setDb(newDb);
    } catch (e) {
      console.error("Cache sync failed:", e);
      showToast("Server connection error. Running cache offline.", "danger");
    }
  };

  // Handle hash-based routing for browser back/forward support
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash || '#';
      const user = sessionStorage.getItem('sca_current_user');
      
      if (!user) {
        // Guest user (not logged in)
        if (hash === '#signup') {
          setShowLanding(false);
          setAuthMode('signup');
        } else if (hash === '#login') {
          setShowLanding(false);
          setAuthMode('login');
        } else {
          setShowLanding(true);
          const landingSections = ['#features', '#how-it-works', '#benefits', '#testimonials', '#faqs', '#contact'];
          if (hash && hash !== '#' && !landingSections.includes(hash)) {
            window.location.hash = '';
          }
        }
      } else {
        // Authenticated user (logged in)
        const parsedUser = JSON.parse(user);
        setCurrentUser(parsedUser);
        setShowLanding(false);
        
        const view = hash.replace('#', '');
        const validViews = ['dashboard', 'notes', 'assignments', 'attendance', 'quizzes', 'analytics', 'settings'];
        if (validViews.includes(view)) {
          setActiveView(view);
          syncCache();
        } else {
          // If logged in and browsing invalid paths, fall back to dashboard
          window.location.hash = 'dashboard';
        }
      }
    };

    // Run on mount to check initial URL hash
    handleHashChange();

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Auth Submission handler
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (!authEmail || !authPassword) return;

    const email = authEmail.trim();
    const password = authPassword;

    if (authMode === 'login') {
      try {
        const res = await fetch(`${API_BASE}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, role: authRole })
        });
        const data = await res.json();
        if (res.ok) {
          sessionStorage.setItem('sca_current_user', JSON.stringify(data));
          setCurrentUser(data);
          showToast(`Welcome back, ${data.name}!`, 'success');
          // Reset form fields
          setAuthEmail('');
          setAuthPassword('');
          window.location.hash = 'dashboard';
        } else {
          showToast(data.error || 'Login failed.', 'danger');
        }
      } catch (err) {
        showToast('Server offline or connection error.', 'danger');
      }
    } else {
      if (!authName) return;

      if (!/^\d{10}$/.test(authMobile)) {
        showToast("Invalid input. Mobile number must be exactly 10 digits.", "danger");
        return;
      }

      const strongPasswordRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).+$/;
      if (!strongPasswordRegex.test(password)) {
        showToast("Password is not strong. Must contain 1 uppercase letter, 1 number, and 1 special character.", "danger");
        return;
      }

      try {
        const res = await fetch(`${API_BASE}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: authName.trim(), email, password, role: authRole, mobile: authMobile })
        });
        const data = await res.json();
        if (res.ok) {
          sessionStorage.setItem('sca_current_user', JSON.stringify(data));
          setCurrentUser(data);
          showToast('Account registered successfully!', 'success');
          setAuthName('');
          setAuthEmail('');
          setAuthPassword('');
          setAuthMobile('');
          window.location.hash = 'dashboard';
        } else {
          showToast(data.error || 'Registration failed.', 'danger');
        }
      } catch (err) {
        showToast('Server offline or connection error.', 'danger');
      }
    }
  };


  const handleLogout = () => {
    sessionStorage.removeItem('sca_current_user');
    setCurrentUser(null);
    setShowLanding(true);
    showToast('Logged out.', 'info');
    window.location.hash = '';
  };

  // Navigates and auto syncs cache via hash routing
  const navigateTo = (view) => {
    window.location.hash = view;
  };

  // Render view router switcher
  const renderActiveView = () => {
    const props = { currentUser, db, syncCache, showToast, setModalContent, closeModal: () => setModalContent(null) };
    
    switch (activeView) {
      case 'dashboard':
        return <DashboardView {...props} navigateTo={navigateTo} />;
      case 'notes':
        return <NotesView {...props} />;
      case 'assignments':
        return <AssignmentsView {...props} />;
      case 'attendance':
        return <AttendanceView {...props} />;
      case 'quizzes':
        return <QuizView {...props} />;
      case 'analytics':
        return <AnalyticsView {...props} />;
      case 'settings':
        return <SettingsView {...props} />;
      default:
        return <DashboardView {...props} navigateTo={navigateTo} />;
    }
  };

  return (
    <>
      {/* 0. LANDING PAGE - shown first before login */}
      {showLanding && !currentUser && (
        <LandingPage
          onLogin={() => { window.location.hash = 'login'; }}
          onSignup={() => { window.location.hash = 'signup'; }}
        />
      )}

      {/* 1. AUTH SCREEN OVERLAY */}
      {!currentUser && !showLanding && (
        <div id="auth-overlay" className="auth-wrapper">
          <div className="auth-card">
            <div className="auth-header">
              <div className="auth-logo">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                  <path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5" />
                </svg>
              </div>
              <h1 className="auth-title">Classroom AI</h1>
              <p className="auth-subtitle">Smart Learning & Management Portal</p>
            </div>

            <div className="auth-tabs">
              <div className={`auth-tab ${authMode === 'login' ? 'active' : ''}`} onClick={() => { window.location.hash = 'login'; }}>Login</div>
              <div className={`auth-tab ${authMode === 'signup' ? 'active' : ''}`} onClick={() => { window.location.hash = 'signup'; }}>Sign Up</div>
            </div>

            <div className="form-group">
              <label className="form-label">Are you a Teacher or Student?</label>
              <div className="auth-tabs" style={{ marginBottom: 0 }}>
                <div className={`auth-tab ${authRole === 'student' ? 'active' : ''}`} onClick={() => setAuthRole('student')}>Student</div>
                <div className={`auth-tab ${authRole === 'teacher' ? 'active' : ''}`} onClick={() => setAuthRole('teacher')}>Teacher</div>
              </div>
            </div>

            <form onSubmit={handleAuthSubmit}>
              {authMode === 'signup' && (
                <>
                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input type="text" className="input-field" placeholder="Enter your name" required value={authName} onChange={e => setAuthName(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Mobile Number</label>
                    <input type="tel" className="input-field" placeholder="10-digit mobile number" required value={authMobile} onChange={e => setAuthMobile(e.target.value)} />
                  </div>
                </>
              )}

              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input type="email" className="input-field" placeholder="name@school.edu" required value={authEmail} onChange={e => setAuthEmail(e.target.value)} />
              </div>

              <div className="form-group">
                <label className="form-label">Password</label>
                <input type="password" className="input-field" placeholder="••••••••" required value={authPassword} onChange={e => setAuthPassword(e.target.value)} />
              </div>

              <button type="submit" className="btn" style={{ width: '100%', marginTop: '10px' }}>
                <span>Continue to Portal</span>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                  <polyline points="12 5 19 12 12 19"></polyline>
                </svg>
              </button>
            </form>

            <div className="auth-footer">
              <span>{authMode === 'login' ? "Don't have an account? " : "Already have an account? "}</span>
              <a href="#" className="auth-link" onClick={(e) => { e.preventDefault(); window.location.hash = authMode === 'login' ? 'signup' : 'login'; }}>
                {authMode === 'login' ? 'Sign Up' : 'Login'}
              </a>
            </div>
          </div>
        </div>
      )}

      {/* 2. APP SHELL LAYOUT */}
      {currentUser && (
        <div id="app-shell">
          {/* LEFT SIDEBAR NAVIGATION */}
          <aside id="sidebar">
            <div className="sidebar-top">
              <div className="logo-container">
                <div className="logo-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                    <path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5" />
                  </svg>
                </div>
                <span className="logo-text">SmartClass AI</span>
              </div>

              <ul className="nav-links">
                <li className={`nav-item ${activeView === 'dashboard' ? 'active' : ''}`}>
                  <a href="#" onClick={(e) => { e.preventDefault(); navigateTo('dashboard') }}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
                    <span>Dashboard</span>
                  </a>
                </li>
                <li className={`nav-item ${activeView === 'notes' ? 'active' : ''}`}>
                  <a href="#" onClick={(e) => { e.preventDefault(); navigateTo('notes') }}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>
                    <span>AI Notes</span>
                  </a>
                </li>
                <li className={`nav-item ${activeView === 'assignments' ? 'active' : ''}`}>
                  <a href="#" onClick={(e) => { e.preventDefault(); navigateTo('assignments') }}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path><rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect></svg>
                    <span>Assignments</span>
                  </a>
                </li>
                <li className={`nav-item ${activeView === 'attendance' ? 'active' : ''}`}>
                  <a href="#" onClick={(e) => { e.preventDefault(); navigateTo('attendance') }}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                    <span>Attendance</span>
                  </a>
                </li>
                <li className={`nav-item ${activeView === 'quizzes' ? 'active' : ''}`}>
                  <a href="#" onClick={(e) => { e.preventDefault(); navigateTo('quizzes') }}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="7"></circle><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"></polyline></svg>
                    <span>AI Quizzes</span>
                  </a>
                </li>
                <li className={`nav-item ${activeView === 'analytics' ? 'active' : ''}`}>
                  <a href="#" onClick={(e) => { e.preventDefault(); navigateTo('analytics') }}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>
                    <span>Analytics</span>
                  </a>
                </li>
                <li className={`nav-item ${activeView === 'settings' ? 'active' : ''}`}>
                  <a href="#" onClick={(e) => { e.preventDefault(); navigateTo('settings') }}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
                    <span>Settings</span>
                  </a>
                </li>
              </ul>
            </div>

            <div className="sidebar-footer">
              <div className="user-profile-badge">
                <div className="avatar">{currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}</div>
                <div className="user-info">
                  <span className="user-name">{currentUser.name}</span>
                  <span className="user-role">{currentUser.role.toUpperCase()}</span>
                </div>
              </div>
              <button onClick={handleLogout} className="btn btn-secondary" style={{ width: '100%', marginTop: '10px', padding: '8px' }}>
                Logout
              </button>
            </div>
          </aside>

          {/* MAIN CONTENT AREA */}
          <main id="main-content">
            <header id="main-header">
              <h2 className="header-title">{activeView.charAt(0).toUpperCase() + activeView.slice(1)}</h2>
              <div className="header-actions">
              </div>
            </header>

            <div id="view-container">
              {renderActiveView()}
            </div>
          </main>
        </div>
      )}

      {/* 3. DYNAMIC MODALS OVERLAY */}
      {modalContent && (
        <div id="modal-container" className="modal-overlay">
          <div className="modal-content">
            <button className="close-btn" onClick={() => setModalContent(null)}>&times;</button>
            {modalContent}
          </div>
        </div>
      )}

      {/* 4. TOAST NOTIFICATIONS */}
      <div id="toast-container">
        {toasts.map(toast => (
          <div key={toast.id} className={`toast ${toast.type}`}>
            {toast.type === 'success' ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"></polyline></svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
            )}
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </>
  );
}
