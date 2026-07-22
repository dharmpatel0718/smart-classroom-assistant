import React, { useState, useEffect, useRef } from 'react';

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
import ClassroomView from './views/ClassroomView';

const DEFAULT_AVATARS = [
  { id: 'av1', emoji: '👦', bg: '#e0f2fe', label: 'Male Student' },
  { id: 'av2', emoji: '👧', bg: '#fce7f3', label: 'Female Student' },
  { id: 'av3', emoji: '👨‍🏫', bg: '#fef3c7', label: 'Male Teacher' },
  { id: 'av4', emoji: '👩‍🏫', bg: '#dcfce7', label: 'Female Teacher' },
  { id: 'av5', emoji: '🎓', bg: '#f3e8ff', label: 'Graduate' },
  { id: 'av6', emoji: '🧠', bg: '#e0e7ff', label: 'Brain' },
  { id: 'av7', emoji: '🤖', bg: '#ffe4e6', label: 'AI Robot' },
  { id: 'av8', emoji: '🚀', bg: '#ecfdf5', label: 'Explorer' },
  { id: 'av9', emoji: '💻', bg: '#f0fdf4', label: 'Developer' },
  { id: 'av10', emoji: '🎨', bg: '#fff7ed', label: 'Creative' }
];

const makeAvatarDataUrl = (emoji, bgColor) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
    <rect width="100" height="100" fill="${encodeURIComponent(bgColor)}" rx="50"/>
    <text x="50" y="65" font-family="system-ui, sans-serif" font-size="52" text-anchor="middle">${emoji}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${svg}`;
};

function renderUserAvatar(user, sizeClass = '') {
  if (user && user.profilePic) {
    return <img src={user.profilePic} alt={user.name} className={`avatar ${sizeClass}`} style={{ objectFit: 'cover' }} />;
  }
  return (
    <div className={`avatar ${sizeClass}`}>
      {user && user.name ? user.name.charAt(0).toUpperCase() : 'U'}
    </div>
  );
}

function ProfilePictureSelector({ value, onChange }) {
  const [method, setMethod] = useState('avatar'); // 'avatar' | 'upload' | 'camera'
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  // Stop camera stream on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    try {
      setCameraActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 300, height: 300, facingMode: 'user' }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) {
      console.error("Camera access failed:", err);
      alert("Could not access camera. Please check permissions.");
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = 300;
      canvas.height = 300;
      const ctx = canvas.getContext('2d');
      // Mirror the captured image
      ctx.translate(300, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(videoRef.current, 0, 0, 300, 300);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      onChange(dataUrl);
      stopCamera();
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        onChange(event.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="profile-pic-setup">
      <div className="profile-pic-preview-area">
        {value ? (
          <img src={value} alt="Profile Preview" className="avatar-large-preview" />
        ) : (
          <div className="avatar-large-initials">U</div>
        )}
        <div className="profile-pic-helper">
          <span className="profile-pic-title">Profile Photo / Avatar</span>
          <span className="profile-pic-desc">Choose a default academic avatar, upload a file, or take a live picture.</span>
        </div>
      </div>

      <div className="avatar-methods">
        <button
          type="button"
          className={`avatar-method-btn ${method === 'avatar' ? 'active' : ''}`}
          onClick={() => { stopCamera(); setMethod('avatar'); }}
        >
          Default Avatars
        </button>
        <button
          type="button"
          className={`avatar-method-btn ${method === 'upload' ? 'active' : ''}`}
          onClick={() => { stopCamera(); setMethod('upload'); }}
        >
          Upload Photo
        </button>
        <button
          type="button"
          className={`avatar-method-btn ${method === 'camera' ? 'active' : ''}`}
          onClick={() => { setMethod('camera'); }}
        >
          Take Picture
        </button>
      </div>

      <div className="avatar-method-content">
        {method === 'avatar' && (
          <div className="avatar-grid">
            {DEFAULT_AVATARS.map(av => {
              const url = makeAvatarDataUrl(av.emoji, av.bg);
              return (
                <button
                  key={av.id}
                  type="button"
                  className={`avatar-grid-item ${value === url ? 'selected' : ''}`}
                  onClick={() => onChange(url)}
                  title={av.label}
                >
                  {av.emoji}
                </button>
              );
            })}
          </div>
        )}

        {method === 'upload' && (
          <label className="upload-panel">
            <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFileUpload} />
            <div className="upload-icon">📁</div>
            <span className="upload-text">Click to choose image file from device</span>
          </label>
        )}

        {method === 'camera' && (
          <div className="webcam-panel">
            {cameraActive ? (
              <>
                <video ref={videoRef} className="webcam-video-preview" playsInline muted></video>
                <div className="webcam-controls">
                  <button type="button" className="btn btn-secondary" onClick={stopCamera}>Cancel</button>
                  <button type="button" className="btn" onClick={capturePhoto}>Capture Photo</button>
                </div>
              </>
            ) : (
              <button type="button" className="btn btn-secondary" onClick={startCamera}>
                📷 Start Web Camera
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function StudyBackground() {
  const icons = [
    // Graduation Cap
    {
      viewBox: "0 0 24 24",
      paths: (
        <>
          <path d="M2 10L12 5L22 10L12 15L2 10Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
          <path d="M6 12V17C6 18.5 8.7 20 12 20C15.3 20 18 18.5 18 17V12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
          <path d="M21 10V16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none"/>
        </>
      )
    },
    // Book
    {
      viewBox: "0 0 24 24",
      paths: (
        <path d="M4 19.5V15M4 15V4.5C4 3.7 4.7 3 5.5 3H20V17H6.5C5.1 17 4 18.1 4 19.5ZM4 19.5C4 20.9 5.1 22 6.5 22H20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
      )
    },
    // Pencil
    {
      viewBox: "0 0 24 24",
      paths: (
        <path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
      )
    },
    // Lightbulb
    {
      viewBox: "0 0 24 24",
      paths: (
        <path d="M15 14c.8-.7 1.3-1.8 1.3-3a5 5 0 0 0-10 0c0 1.2.5 2.3 1.3 3m1.4 3h6m-5 3h4m-2-12v2m-3.5 1.5l1.4 1.4m5.6 0l1.4-1.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none"/>
      )
    },
    // Atom
    {
      viewBox: "0 0 24 24",
      paths: (
        <>
          <circle cx="12" cy="12" r="2" fill="currentColor"/>
          <ellipse cx="12" cy="12" rx="10" ry="3" stroke="currentColor" strokeWidth="1.5" fill="none" transform="rotate(30 12 12)"/>
          <ellipse cx="12" cy="12" rx="10" ry="3" stroke="currentColor" strokeWidth="1.5" fill="none" transform="rotate(90 12 12)"/>
          <ellipse cx="12" cy="12" rx="10" ry="3" stroke="currentColor" strokeWidth="1.5" fill="none" transform="rotate(150 12 12)"/>
        </>
      )
    },
    // Globe
    {
      viewBox: "0 0 24 24",
      paths: (
        <>
          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" fill="none"/>
          <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
        </>
      )
    },
    // Certificate
    {
      viewBox: "0 0 24 24",
      paths: (
        <>
          <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z M8.2 13.5L5 21l3-2 3 2-1.8-4.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
          <path d="M2 12H5M19 12h3M12 2v3M12 19v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none"/>
        </>
      )
    }
  ];

  const [items] = useState(() => {
    return Array.from({ length: 15 }).map((_, i) => {
      const icon = icons[i % icons.length];
      return {
        id: i,
        icon,
        left: `${(i * 7.5 + Math.random() * 5) % 95 + 2.5}%`,
        top: `${(i * 11 + Math.random() * 8) % 90 + 5}%`,
        size: Math.round(Math.random() * 25 + 30),
        delay: `${Math.random() * -20}s`,
        duration: `${Math.random() * 15 + 25}s`,
        scale: (Math.random() * 0.4 + 0.8).toFixed(2),
        rotSpeed: `${(Math.random() * 20 + 20).toFixed(1)}s`
      };
    });
  });

  return (
    <div className="animated-study-bg">
      {items.map(item => (
        <div
          key={item.id}
          className="floating-3d-element"
          style={{
            left: item.left,
            top: item.top,
            width: `${item.size}px`,
            height: `${item.size}px`,
            animationDelay: item.delay,
            animationDuration: item.duration,
            '--el-scale': item.scale,
            '--rot-speed': item.rotSpeed
          }}
        >
          <svg viewBox={item.icon.viewBox} className="floating-svg">
            {item.icon.paths}
          </svg>
        </div>
      ))}
    </div>
  );
}

function ProfileModalContent({ currentUser, setCurrentUser, db, showToast }) {
  const [activeTab, setActiveTab] = useState('profile');
  
  // Tab 1: Profile State
  const [mobile, setMobile] = useState(currentUser.mobile || '');
  const [bio, setBio] = useState(currentUser.bio || '');
  const [profilePic, setProfilePic] = useState(currentUser.profilePic || '');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Tab 2: Security State
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // Tab 3: Preferences State
  const [darkMode, setDarkMode] = useState(() => {
    return document.body.classList.contains('dark-theme');
  });
  const [emailNotifications, setEmailNotifications] = useState(
    currentUser.notifications?.email !== false
  );
  const [smsNotifications, setSmsNotifications] = useState(
    currentUser.notifications?.sms === true
  );
  const [isSavingPrefs, setIsSavingPrefs] = useState(false);

  // Handle Dark Theme Toggle
  const handleThemeToggle = (e) => {
    const checked = e.target.checked;
    setDarkMode(checked);
    if (checked) {
      document.body.classList.add('dark-theme');
      localStorage.setItem('sca_dark_theme', 'true');
    } else {
      document.body.classList.remove('dark-theme');
      localStorage.setItem('sca_dark_theme', 'false');
    }
    showToast(`Dark Mode ${checked ? 'enabled' : 'disabled'}`, 'info');
  };

  // Handle Save Profile Details (Mobile & Bio)
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!/^\d{10}$/.test(mobile)) {
      showToast("Mobile number must be exactly 10 digits.", "danger");
      return;
    }

    setIsSavingProfile(true);
    try {
      const res = await fetch(`${API_BASE}/auth/update-profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id || currentUser._id,
          mobile,
          bio,
          profilePic,
          notifications: currentUser.notifications || { email: true, sms: false }
        })
      });
      const data = await res.json();
      if (res.ok) {
        sessionStorage.setItem('sca_current_user', JSON.stringify(data));
        setCurrentUser(data);
        showToast("Profile details updated successfully!", "success");
      } else {
        showToast(data.error || "Failed to update profile.", "danger");
      }
    } catch (err) {
      showToast("Server connection error.", "danger");
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Handle Save System Preferences (Notifications)
  const handleSavePreferences = async (e) => {
    e.preventDefault();
    setIsSavingPrefs(true);
    try {
      const res = await fetch(`${API_BASE}/auth/update-profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id || currentUser._id,
          mobile: currentUser.mobile || '',
          bio: currentUser.bio || '',
          notifications: { email: emailNotifications, sms: smsNotifications }
        })
      });
      const data = await res.json();
      if (res.ok) {
        sessionStorage.setItem('sca_current_user', JSON.stringify(data));
        setCurrentUser(data);
        showToast("Preferences saved successfully!", "success");
      } else {
        showToast(data.error || "Failed to save preferences.", "danger");
      }
    } catch (err) {
      showToast("Server connection error.", "danger");
    } finally {
      setIsSavingPrefs(false);
    }
  };

  // Handle Update Password
  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (!oldPassword || !newPassword || !confirmPassword) {
      showToast("All password fields are required.", "danger");
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast("New passwords do not match.", "danger");
      return;
    }
    const strongPasswordRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).+$/;
    if (!strongPasswordRegex.test(newPassword)) {
      showToast("Password must contain at least 1 uppercase letter, 1 number, and 1 special character.", "danger");
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const res = await fetch(`${API_BASE}/auth/change-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id || currentUser._id,
          oldPassword,
          newPassword
        })
      });
      const data = await res.json();
      if (res.ok) {
        sessionStorage.setItem('sca_current_user', JSON.stringify(data));
        setCurrentUser(data);
        showToast("Password changed successfully!", "success");
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        showToast(data.error || "Failed to update password.", "danger");
      }
    } catch (err) {
      showToast("Server connection error.", "danger");
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  // Export Data JSON Function
  const handleExportData = () => {
    try {
      const userId = currentUser.id || currentUser._id;
      const userName = currentUser.name || '';
      
      const userCourses = db.courses.filter(c => 
        currentUser.role === 'teacher' ? c.teacherId === userId : true
      );

      const userNotes = db.notes.filter(n => 
        currentUser.role === 'teacher' ? n.uploadedBy === userName : true
      );

      const userSubmissions = db.submissions.filter(s => 
        currentUser.role === 'student' ? s.studentId === userId : true
      );

      const userQuizScores = db.quiz_scores.filter(qs => 
        qs.studentId === userId
      );

      const userAttendance = db.attendance.map(att => {
        if (currentUser.role === 'student') {
          return {
            date: att.date,
            courseId: att.courseId,
            status: att.students[userId] ? 'Present' : 'Absent'
          };
        }
        return att;
      });

      const exportObj = {
        exportedAt: new Date().toISOString(),
        profile: {
          name: currentUser.name,
          email: currentUser.email,
          role: currentUser.role,
          rollNo: currentUser.rollNo || null,
          mobile: currentUser.mobile || null,
          bio: currentUser.bio || null,
          notifications: currentUser.notifications || { email: true, sms: false }
        },
        classroomHistory: {
          coursesCount: userCourses.length,
          notesCount: userNotes.length,
          submissionsCount: userSubmissions.length,
          quizScoresCount: userQuizScores.length,
          courses: userCourses,
          notes: userNotes,
          submissions: userSubmissions,
          quizScores: userQuizScores,
          attendance: userAttendance
        }
      };

      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportObj, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", "my_classroom_data.json");
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      showToast("Data exported successfully as JSON!", "success");
    } catch (err) {
      console.error(err);
      showToast("Failed to export data.", "danger");
    }
  };

  return (
    <div className="profile-modal-layout">
      {/* Sidebar Tabs */}
      <div className="profile-sidebar-tabs">
        <button 
          className={`profile-tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => setActiveTab('profile')}
        >
          My Profile
        </button>
        <button 
          className={`profile-tab-btn ${activeTab === 'security' ? 'active' : ''}`}
          onClick={() => setActiveTab('security')}
        >
          Security
        </button>
        <button 
          className={`profile-tab-btn ${activeTab === 'preferences' ? 'active' : ''}`}
          onClick={() => setActiveTab('preferences')}
        >
          Preferences
        </button>
      </div>

      {/* Main Content Pane */}
      <div className="profile-content-pane">
        {activeTab === 'profile' && (
          <div>
            <h3 className="profile-section-title">Academic Profile</h3>
            
            {/* Read-Only Displays */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
              <div style={{ background: 'var(--bg-item)', border: '1px solid var(--border-color)', padding: '12px', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Full Name</div>
                <div style={{ fontWeight: '600', color: 'var(--text-main)' }}>{currentUser.name}</div>
              </div>
              <div style={{ background: 'var(--bg-item)', border: '1px solid var(--border-color)', padding: '12px', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Email Address</div>
                <div style={{ fontWeight: '600', color: 'var(--text-main)', wordBreak: 'break-all' }}>{currentUser.email}</div>
              </div>
              <div style={{ background: 'var(--bg-item)', border: '1px solid var(--border-color)', padding: '12px', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Academic Role</div>
                <div style={{ fontWeight: '600', color: 'var(--color-secondary)' }}>{currentUser.role.toUpperCase()}</div>
              </div>
              {currentUser.rollNo && (
                <div style={{ background: 'var(--bg-item)', border: '1px solid var(--border-color)', padding: '12px', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Roll Number</div>
                  <div style={{ fontWeight: '600', color: 'var(--text-main)' }}>{currentUser.rollNo}</div>
                </div>
              )}
            </div>

            {/* Editable Profile Form */}
            <form onSubmit={handleSaveProfile}>
              <div className="form-group">
                <label className="form-label">Mobile Number</label>
                <input 
                  type="tel" 
                  className="input-field" 
                  placeholder="Enter 10-digit number"
                  value={mobile}
                  onChange={e => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Status Bio</label>
                <textarea 
                  className="input-field" 
                  placeholder="Describe your research interests, teaching philosophy, or status..."
                  rows="3"
                  value={bio}
                  onChange={e => setBio(e.target.value)}
                  style={{ resize: 'none', fontFamily: 'inherit' }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Profile Picture</label>
                <ProfilePictureSelector value={profilePic} onChange={setProfilePic} />
              </div>

              <button type="submit" className="btn" disabled={isSavingProfile} style={{ width: '100%', marginTop: '8px' }}>
                <span>{isSavingProfile ? 'Saving...' : 'Save Profile Details'}</span>
              </button>
            </form>
          </div>
        )}

        {activeTab === 'security' && (
          <div>
            <h3 className="profile-section-title">Security & Password</h3>
            <form onSubmit={handleUpdatePassword}>
              <div className="form-group">
                <label className="form-label">Current Password</label>
                <input 
                  type="password" 
                  className="input-field" 
                  placeholder="••••••••"
                  value={oldPassword}
                  onChange={e => setOldPassword(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">New Password</label>
                <input 
                  type="password" 
                  className="input-field" 
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  required
                />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                  Must contain at least 1 uppercase letter, 1 number, and 1 special character.
                </span>
              </div>

              <div className="form-group">
                <label className="form-label">Confirm New Password</label>
                <input 
                  type="password" 
                  className="input-field" 
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="btn" disabled={isUpdatingPassword} style={{ width: '100%', marginTop: '8px' }}>
                <span>{isUpdatingPassword ? 'Updating...' : 'Change Password'}</span>
              </button>
            </form>
          </div>
        )}

        {activeTab === 'preferences' && (
          <div>
            <h3 className="profile-section-title">App Preferences</h3>

            {/* Dark Mode Switcher */}
            <div className="settings-preference-row">
              <div className="settings-preference-info">
                <span className="settings-preference-title">Sleek Dark Mode</span>
                <span className="settings-preference-desc">Switch between light and dark academic palettes.</span>
              </div>
              <label className="att-switch" style={{ position: 'relative', display: 'inline-block', width: '44px', height: '24px' }}>
                <input 
                  type="checkbox" 
                  className="att-checkbox-input" 
                  style={{ opacity: 0, width: 0, height: 0 }}
                  checked={darkMode}
                  onChange={handleThemeToggle}
                />
                <span className="att-slider" style={{ position: 'absolute', cursor: 'pointer', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: darkMode ? 'var(--color-secondary)' : 'var(--text-muted)', transition: '.3s', borderRadius: '24px' }}></span>
              </label>
            </div>

            {/* System Notification Toggles */}
            <form onSubmit={handleSavePreferences} style={{ marginTop: '16px' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-main)', marginBottom: '10px' }}>Notification Channels</div>
              
              <div className="settings-preference-row">
                <div className="settings-preference-info">
                  <span className="settings-preference-title">Email Notifications</span>
                  <span className="settings-preference-desc">Receive updates about assignments, notes, and grades via email.</span>
                </div>
                <label className="att-switch" style={{ position: 'relative', display: 'inline-block', width: '44px', height: '24px' }}>
                  <input 
                    type="checkbox" 
                    className="att-checkbox-input" 
                    style={{ opacity: 0, width: 0, height: 0 }}
                    checked={emailNotifications}
                    onChange={e => setEmailNotifications(e.target.checked)}
                  />
                  <span className="att-slider" style={{ position: 'absolute', cursor: 'pointer', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: emailNotifications ? 'var(--color-secondary)' : 'var(--text-muted)', transition: '.3s', borderRadius: '24px' }}></span>
                </label>
              </div>

              <div className="settings-preference-row">
                <div className="settings-preference-info">
                  <span className="settings-preference-title">SMS Notifications</span>
                  <span className="settings-preference-desc">Receive critical alerts and exam reminders directly to your mobile phone.</span>
                </div>
                <label className="att-switch" style={{ position: 'relative', display: 'inline-block', width: '44px', height: '24px' }}>
                  <input 
                    type="checkbox" 
                    className="att-checkbox-input" 
                    style={{ opacity: 0, width: 0, height: 0 }}
                    checked={smsNotifications}
                    onChange={e => setSmsNotifications(e.target.checked)}
                  />
                  <span className="att-slider" style={{ position: 'absolute', cursor: 'pointer', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: smsNotifications ? 'var(--color-secondary)' : 'var(--text-muted)', transition: '.3s', borderRadius: '24px' }}></span>
                </label>
              </div>

              <button type="submit" className="btn btn-secondary" disabled={isSavingPrefs} style={{ width: '100%', marginTop: '8px' }}>
                <span>{isSavingPrefs ? 'Saving Preferences...' : 'Save Notification Preferences'}</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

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
    quiz_scores: [],
    groups: []
  });

  // Auth Overlay Form States
  const [authMode, setAuthMode] = useState('login'); // 'login' or 'signup'
  const [authRole, setAuthRole] = useState('student'); // 'student' or 'teacher'
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authMobile, setAuthMobile] = useState('');
  const [authProfilePic, setAuthProfilePic] = useState('');

  // Initialize dark theme from localStorage on mount
  useEffect(() => {
    const isDark = localStorage.getItem('sca_dark_theme') === 'true';
    if (isDark) {
      document.body.classList.add('dark-theme');
    } else {
      document.body.classList.remove('dark-theme');
    }
  }, []);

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
        { name: 'notes', path: '/notes' },
        { name: 'assignments', path: '/assignments' },
        { name: 'submissions', path: '/submissions' },
        { name: 'attendance', path: '/attendance' },
        { name: 'quizzes', path: '/quizzes' },
        { name: 'quiz_scores', path: '/quiz-scores' },
        { name: 'users', path: '/auth/users' }, // Students list
        { name: 'groups', path: '/groups' }
      ];

      const results = await Promise.all(
        endpoints.map(ep => {
          const query = currentUser ? `?userId=${currentUser.id}&role=${currentUser.role}` : '';
          return fetch(`${API_BASE}${ep.path}${query}`).then(res => {
            if (!res.ok) throw new Error("Fetch failed " + ep.path);
            return res.json();
          });
        })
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
          const landingSections = ['#features', '#how-it-works', '#benefits', '#faqs', '#contact'];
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
        const validViews = ['dashboard', 'classrooms', 'notes', 'assignments', 'attendance', 'quizzes', 'analytics', 'settings'];
        if (validViews.includes(view)) {
          setActiveView(view);
          syncCache();
        } else {
          window.location.hash = 'dashboard';
        }
      }
    };

    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (!authEmail || !authPassword) return;

    const email = authEmail.trim().replace(/\s+/g, '').toLowerCase();
    const password = authPassword;

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      showToast("Please enter a valid email address without spaces.", "danger");
      return;
    }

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
          body: JSON.stringify({ name: authName.trim(), email, password, role: authRole, mobile: authMobile, profilePic: authProfilePic })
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
          setAuthProfilePic('');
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
      case 'classrooms':
        return <ClassroomView {...props} />;
      default:
        return <DashboardView {...props} navigateTo={navigateTo} />;
    }
  };

  return (
    <>
      <StudyBackground />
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
          {authMode === 'login' ? (
            /* DEDICATED LOGIN EXPERIENCE */
            <div className="auth-card">
              <div className="auth-header">
                <div className="auth-logo">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                    <path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5" />
                  </svg>
                </div>
                <h1 className="auth-title">Welcome Back</h1>
                <p className="auth-subtitle">Log in to manage your smart classroom hub</p>
              </div>

              <form onSubmit={handleAuthSubmit} noValidate>
                <div className="form-group">
                  <label className="form-label">Are you a Student or Teacher?</label>
                  <div className="auth-tabs" style={{ marginBottom: 0 }}>
                    <div className={`auth-tab ${authRole === 'student' ? 'active' : ''}`} onClick={() => setAuthRole('student')}>Student</div>
                    <div className={`auth-tab ${authRole === 'teacher' ? 'active' : ''}`} onClick={() => setAuthRole('teacher')}>Teacher</div>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <input 
                    type="email" 
                    className="input-field" 
                    placeholder="name@school.edu" 
                    required 
                    autoComplete="off"
                    value={authEmail} 
                    onChange={e => setAuthEmail(e.target.value.replace(/\s+/g, '').toLowerCase())} 
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Password</label>
                  <input 
                    type="password" 
                    className="input-field" 
                    placeholder="••••••••" 
                    required 
                    autoComplete="current-password"
                    value={authPassword} 
                    onChange={e => setAuthPassword(e.target.value)} 
                  />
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
                <span>Don't have an account? </span>
                <a href="#signup" className="auth-link" onClick={() => { setAuthEmail(''); setAuthPassword(''); setAuthName(''); window.location.hash = 'signup'; }}>
                  Sign Up
                </a>
              </div>
            </div>
          ) : (
            /* DEDICATED SIGNUP EXPERIENCE */
            <div className="auth-card signup-card">
              <div className="auth-header">
                <div className="auth-logo">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                    <path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5" />
                  </svg>
                </div>
                <h1 className="auth-title">Create Account</h1>
                <p className="auth-subtitle">Join the Smart Classroom Assistant ecosystem</p>
              </div>

              <form onSubmit={handleAuthSubmit} noValidate autoComplete="off">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input type="text" className="input-field" placeholder="Enter your name" required autoComplete="off" value={authName} onChange={e => setAuthName(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Mobile Number</label>
                    <input 
                      type="tel" 
                      className="input-field" 
                      placeholder="10-digit number" 
                      required 
                      autoComplete="off"
                      value={authMobile} 
                      onChange={e => setAuthMobile(e.target.value.replace(/\D/g, '').slice(0, 10))} 
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Are you a Student or Teacher?</label>
                  <div className="auth-tabs">
                    <div className={`auth-tab ${authRole === 'student' ? 'active' : ''}`} onClick={() => setAuthRole('student')}>Student</div>
                    <div className={`auth-tab ${authRole === 'teacher' ? 'active' : ''}`} onClick={() => setAuthRole('teacher')}>Teacher</div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div className="form-group">
                    <label className="form-label">Email Address</label>
                    <input 
                      type="email" 
                      className="input-field" 
                      placeholder="name@school.edu" 
                      required 
                      autoComplete="off"
                      value={authEmail} 
                      onChange={e => setAuthEmail(e.target.value.replace(/\s+/g, '').toLowerCase())} 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Password</label>
                    <input type="password" className="input-field" placeholder="••••••••" required autoComplete="new-password" value={authPassword} onChange={e => setAuthPassword(e.target.value)} />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Choose Profile Picture</label>
                  <ProfilePictureSelector value={authProfilePic} onChange={setAuthProfilePic} />
                </div>

                <button type="submit" className="btn" style={{ width: '100%', marginTop: '10px' }}>
                  <span>Register & Enter Portal</span>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                    <polyline points="12 5 19 12 12 19"></polyline>
                  </svg>
                </button>
              </form>

              <div className="auth-footer">
                <span>Already have an account? </span>
                <a href="#login" className="auth-link" onClick={() => { setAuthEmail(''); setAuthPassword(''); setAuthName(''); window.location.hash = 'login'; }}>
                  Login
                </a>
              </div>
            </div>
          )}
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
                <li className={`nav-item ${activeView === 'classrooms' ? 'active' : ''}`}>
                  <a href="#" onClick={(e) => { e.preventDefault(); navigateTo('classrooms') }}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
                    <span>Classrooms</span>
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
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
                    <span>AI Engine Setup</span>
                  </a>
                </li>
              </ul>
            </div>

            <div className="sidebar-footer">
              <div 
                className="user-profile-badge"
                onClick={() => setModalContent(
                  <ProfileModalContent 
                    currentUser={currentUser} 
                    setCurrentUser={setCurrentUser} 
                    db={db} 
                    showToast={showToast} 
                  />
                )}
              >
                {renderUserAvatar(currentUser)}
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
