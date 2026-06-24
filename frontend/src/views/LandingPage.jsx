import React, { useState } from 'react';

export default function LandingPage({ onLogin, onSignup }) {
  // FAQ accordion state
  const [activeFaq, setActiveFaq] = useState(null);

  // Contact Form states
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const toggleFaq = (index) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  const handleContactSubmit = (e) => {
    e.preventDefault();
    if (!contactName || !contactEmail || !contactMessage) return;

    setIsSubmitting(true);
    // Simulate API call
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSubmitted(true);
      // Reset form
      setContactName('');
      setContactEmail('');
      setContactSubject('');
      setContactMessage('');
    }, 1200);
  };

  const features = [
    {
      icon: (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
          <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
        </svg>
      ),
      title: 'AI Lecture Notes',
      desc: 'Upload class notes and get instant AI-generated key takeaways, definitions, and flashcards.',
      color: '#4f46e5'
    },
    {
      icon: (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/>
        </svg>
      ),
      title: 'Interactive Quizzes',
      desc: 'Timed multiple-choice quizzes auto-generated from lecture content with detailed score reports.',
      color: '#9333ea'
    },
    {
      icon: (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/>
          <line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
        </svg>
      ),
      title: 'Attendance Tracking',
      desc: 'Mark and monitor student attendance with calendar logs and daily roster grids.',
      color: '#16a34a'
    },
    {
      icon: (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>
          <rect x="8" y="2" width="8" height="4" rx="1" ry="1"/>
        </svg>
      ),
      title: 'Assignment Management',
      desc: 'Create assignments, collect submissions, grade work, and send feedback — all in one place.',
      color: '#d97706'
    },
    {
      icon: (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/>
          <line x1="6" y1="20" x2="6" y2="14"/>
        </svg>
      ),
      title: 'Performance Analytics',
      desc: 'Visual bar charts showing quiz averages, grade distributions, and attendance percentages.',
      color: '#0891b2'
    },
    {
      icon: (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
          <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
        </svg>
      ),
      title: 'Secure Role System',
      desc: 'Separate Teacher and Student dashboards with role-based access control and secure login.',
      color: '#dc2626'
    }
  ];

  const steps = [
    {
      step: '01',
      title: 'Upload Notes',
      desc: 'Teachers paste lecture contents or upload text files directly into their study vault.'
    },
    {
      step: '02',
      title: 'AI Processing',
      desc: 'Our Gemini AI summarizes key takeaways, extracts concepts, and writes flashcards.'
    },
    {
      step: '03',
      title: 'Interactive Study',
      desc: 'Students take timed quizzes, submit homework, and track their attendance records.'
    }
  ];

  const studentBenefits = [
    {
      title: 'Active Recall Training',
      desc: 'Timed, AI-generated multiple-choice questions prepare students for actual exams.'
    },
    {
      title: 'Dynamic Study Aids',
      desc: 'Takeaways and definition card stacks help digest heavy syllabus subjects quickly.'
    },
    {
      title: 'Live Roster Tracking',
      desc: 'Live percentages keep students updated on whether they meet college attendance criteria.'
    }
  ];

  const teacherBenefits = [
    {
      title: 'Instant Quiz Creation',
      desc: 'Generate interactive mock assessments from note content in one click, saving prep hours.'
    },
    {
      title: 'All-in-One Classroom Hub',
      desc: 'Log student attendance, assign tasks, review homework, and record grades in one tab.'
    },
    {
      title: 'Class Insights',
      desc: 'Visualize overall performance averages and homework submission distributions with SVG charts.'
    }
  ];

  const testimonials = [
    {
      quote: "SmartClass AI helped me prep for my midterms. The AI generated quizzes are exactly what I needed to test myself!",
      name: "Maharshi P.",
      role: "Computer Science Student",
      stars: 5,
      avatar: "M"
    },
    {
      quote: "Drafting practice questions used to take me hours. Now I just upload my slides and get a high-quality quiz in seconds.",
      name: "Dr. Sarah Jenkins",
      role: "Professor of Artificial Intelligence",
      stars: 5,
      avatar: "S"
    },
    {
      quote: "The analytics chart showing my attendance rate really keeps me on track. Super clean interface!",
      name: "Alex Smith",
      role: "Software Engineering Student",
      stars: 5,
      avatar: "A"
    }
  ];

  const faqs = [
    {
      question: "How does the AI generate summaries and quizzes?",
      answer: "It processes the text of your uploaded notes. If you add your Google Gemini API Key in Settings, it uses Google's latest Gemini 1.5 Flash model for generation. Otherwise, it runs a smart local grammar parser fallback."
    },
    {
      question: "Does it work if I don't have a database configured?",
      answer: "Yes! The system includes an auto-detecting Sandboxed Memory Fallback. If MongoDB is offline, it stores inputs temporarily in the server RAM so you can still run, test, and demo the entire app without database crashes."
    },
    {
      question: "Is there a limit on how many notes I can upload?",
      answer: "No. There are no restrictions. You can upload as many text lecture files as you need to build your class study vault."
    }
  ];

  return (
    <div className="landing-page" style={{ width: '100%', overflowY: 'auto' }}>

      {/* ── NAVBAR ── */}
      <nav className="landing-nav">
        <div className="landing-nav-logo">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
            <path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5"/>
          </svg>
          <span>SmartClass AI</span>
        </div>
        <div className="landing-nav-links" style={{ display: 'flex', gap: '24px', fontWeight: '500', fontSize: '0.95rem' }}>
          <a href="#features" style={{ color: 'var(--text-main)', textDecoration: 'none', transition: 'color 0.2s' }} onMouseOver={e => e.target.style.color = 'var(--color-primary)'} onMouseOut={e => e.target.style.color = 'var(--text-main)'}>Features</a>
          <a href="#how-it-works" style={{ color: 'var(--text-main)', textDecoration: 'none', transition: 'color 0.2s' }} onMouseOver={e => e.target.style.color = 'var(--color-primary)'} onMouseOut={e => e.target.style.color = 'var(--text-main)'}>How It Works</a>
          <a href="#benefits" style={{ color: 'var(--text-main)', textDecoration: 'none', transition: 'color 0.2s' }} onMouseOver={e => e.target.style.color = 'var(--color-primary)'} onMouseOut={e => e.target.style.color = 'var(--text-main)'}>Benefits</a>
          <a href="#testimonials" style={{ color: 'var(--text-main)', textDecoration: 'none', transition: 'color 0.2s' }} onMouseOver={e => e.target.style.color = 'var(--color-primary)'} onMouseOut={e => e.target.style.color = 'var(--text-main)'}>Testimonials</a>
          <a href="#faqs" style={{ color: 'var(--text-main)', textDecoration: 'none', transition: 'color 0.2s' }} onMouseOver={e => e.target.style.color = 'var(--color-primary)'} onMouseOut={e => e.target.style.color = 'var(--text-main)'}>FAQs</a>
          <a href="#contact" style={{ color: 'var(--text-main)', textDecoration: 'none', transition: 'color 0.2s' }} onMouseOver={e => e.target.style.color = 'var(--color-primary)'} onMouseOut={e => e.target.style.color = 'var(--text-main)'}>Contact</a>
        </div>
        <div className="landing-nav-actions">
          <button className="btn btn-secondary landing-nav-btn" onClick={onLogin}>Login</button>
          <button className="btn landing-nav-btn" onClick={onSignup}>Sign Up Free</button>
        </div>
      </nav>

      {/* ── HERO SECTION ── */}
      <section className="landing-hero">
        <div className="hero-badge">🎓 College Project 2026</div>
        <h1 className="hero-title">
          Smart Classroom
          <span className="hero-title-accent"> Assistant</span>
        </h1>
        <p className="hero-subtitle">
          The modern all-in-one platform for smarter learning. Upload notes, track attendance,
          run AI-powered quizzes, and manage assignments — all from one beautiful dashboard.
        </p>
        <div className="hero-actions">
          <button className="btn hero-btn-primary" onClick={onSignup}>
            Get Started Free
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
            </svg>
          </button>
          <button className="btn btn-secondary hero-btn-secondary" onClick={onLogin}>
            Already have an account? Login
          </button>
        </div>

        {/* Stats Bar */}
        <div className="hero-stats">
          <div className="hero-stat-item">
            <span className="hero-stat-value">6+</span>
            <span className="hero-stat-label">Core Features</span>
          </div>
          <div className="hero-stat-item">
            <span className="hero-stat-value">2</span>
            <span className="hero-stat-label">User Roles</span>
          </div>
          <div className="hero-stat-item">
            <span className="hero-stat-value">100%</span>
            <span className="hero-stat-label">Cloud Backed</span>
          </div>
          <div className="hero-stat-item">
            <span className="hero-stat-value">3</span>
            <span className="hero-stat-label">Tech Stack</span>
          </div>
        </div>
      </section>

      {/* ── FEATURES SECTION ── */}
      <section id="features" className="landing-section">
        <div className="section-header">
          <div className="section-badge">✨ Features</div>
          <h2 className="section-title">Everything you need in one place</h2>
          <p className="section-subtitle">
            Built for modern college environments — no complex setup, works offline, demo-ready anytime.
          </p>
        </div>

        <div className="features-grid">
          {features.map((f, i) => (
            <div key={i} className="feature-card">
              <div className="feature-icon" style={{ background: `${f.color}15`, color: f.color }}>
                {f.icon}
              </div>
              <h3 className="feature-title">{f.title}</h3>
              <p className="feature-desc">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="how-it-works" className="landing-section" style={{ background: 'linear-gradient(180deg, var(--bg-main) 0%, #f9f9fb 100%)' }}>
        <div className="section-header">
          <div className="section-badge">⚙️ How It Works</div>
          <h2 className="section-title">Simple 3-Step Process</h2>
          <p className="section-subtitle">Learn how SmartClass AI bridges the gap between study materials and interactive learning.</p>
        </div>

        <div className="how-it-works-grid">
          {steps.map((s, i) => (
            <div key={i} className="step-card">
              <div className="step-number">{s.step}</div>
              <h3 className="step-title">{s.title}</h3>
              <p className="step-desc">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── BENEFITS SECTION ── */}
      <section id="benefits" className="landing-section">
        <div className="section-header">
          <div className="section-badge">🎯 Benefits</div>
          <h2 className="section-title">Designed for Students & Teachers</h2>
          <p className="section-subtitle">Custom benefits that optimize academic workflows on both sides.</p>
        </div>

        <div className="benefits-split-grid">
          {/* Students column */}
          <div className="benefits-col" style={{ borderTop: '4px solid var(--color-secondary)' }}>
            <h3 className="benefits-col-title">
              <span style={{ fontSize: '2rem' }}>👨‍🎓</span>
              <span>For Students</span>
            </h3>
            <div className="benefits-list">
              {studentBenefits.map((b, i) => (
                <div key={i} className="benefit-card-item student-benefit">
                  <div className="benefit-bullet-icon">✓</div>
                  <div>
                    <h4 className="benefit-text-title">{b.title}</h4>
                    <p className="benefit-text-desc">{b.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Teachers column */}
          <div className="benefits-col" style={{ borderTop: '4px solid var(--color-primary)' }}>
            <h3 className="benefits-col-title">
              <span style={{ fontSize: '2rem' }}>👨‍🏫</span>
              <span>For Teachers</span>
            </h3>
            <div className="benefits-list">
              {teacherBenefits.map((b, i) => (
                <div key={i} className="benefit-card-item">
                  <div className="benefit-bullet-icon">✓</div>
                  <div>
                    <h4 className="benefit-text-title">{b.title}</h4>
                    <p className="benefit-text-desc">{b.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ── */}
      <section id="testimonials" className="landing-section" style={{ background: 'linear-gradient(180deg, #f9f9fb 0%, var(--bg-main) 100%)' }}>
        <div className="section-header">
          <div className="section-badge">💬 Testimonials</div>
          <h2 className="section-title">What Users Are Saying</h2>
          <p className="section-subtitle">Feedback from teachers and students who tested the SmartClass platform.</p>
        </div>

        <div className="testimonials-grid">
          {testimonials.map((t, i) => (
            <div key={i} className="testimonial-card">
              <div>
                <div className="testimonial-stars">
                  {Array.from({ length: t.stars }).map((_, sIdx) => (
                    <span key={sIdx}>★</span>
                  ))}
                </div>
                <p className="testimonial-quote">"{t.quote}"</p>
              </div>
              <div className="testimonial-user">
                <div className="testimonial-avatar">{t.avatar}</div>
                <div className="testimonial-details">
                  <span className="testimonial-name">{t.name}</span>
                  <span className="testimonial-role">{t.role}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── FAQS Accordion ── */}
      <section id="faqs" className="landing-section">
        <div className="section-header">
          <div className="section-badge">❓ FAQs</div>
          <h2 className="section-title">Frequently Asked Questions</h2>
          <p className="section-subtitle">Find quick answers to common questions about setting up and running SmartClass AI.</p>
        </div>

        <div className="faq-max-container">
          {faqs.map((f, i) => (
            <div key={i} className={`faq-card-item ${activeFaq === i ? 'active' : ''}`}>
              <button className="faq-trigger-btn" onClick={() => toggleFaq(i)}>
                <span>{f.question}</span>
                <svg className="faq-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </button>
              <div className="faq-collapse-body">
                <div className="faq-content-inner">
                  {f.answer}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── CONTACT SECTION ── */}
      <section id="contact" className="landing-section" style={{ borderBottom: '1px solid var(--border-color)' }}>
        <div className="section-header">
          <div className="section-badge">📞 Contact</div>
          <h2 className="section-title">Get In Touch</h2>
          <p className="section-subtitle">Have questions or feedback? Drop us a message below and we will get back to you.</p>
        </div>

        <div className="contact-grid">
          {/* Info Card */}
          <div className="contact-info-card">
            <div>
              <h3 className="contact-info-title">SmartClass HQ</h3>
              <p className="contact-info-text">
                Built for modern Indian classrooms and campuses. Contact us for deployment questions or technical support.
              </p>
            </div>
            <div className="contact-details-list">
              <div className="contact-detail-row">
                <div className="contact-detail-icon">✉️</div>
                <div>
                  <div className="contact-detail-label">Email Support</div>
                  <div className="contact-detail-value">smartclassai@gmail.com</div>
                </div>
              </div>
              <div className="contact-detail-row">
                <div className="contact-detail-icon">📞</div>
                <div>
                  <div className="contact-detail-label">Phone Hotline</div>
                  <div className="contact-detail-value">+91 98750 32873, +91 97267 68048, +91 87674 06068</div>
                </div>
              </div>
              <div className="contact-detail-row">
                <div className="contact-detail-icon">📍</div>
                <div>
                  <div className="contact-detail-label">Headquarters</div>
                  <div className="contact-detail-value">Gandhinagar, Gujarat, India</div>
                </div>
              </div>
            </div>
          </div>

          {/* Form Card */}
          <div className="contact-form-card">
            {isSubmitted ? (
              <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🎉</div>
                <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.4rem', marginBottom: '8px', color: 'var(--color-success)' }}>Message Sent!</h3>
                <p className="text-muted" style={{ fontSize: '0.92rem' }}>
                  Thank you for reaching out. Our support team will get in touch with you shortly.
                </p>
                <button className="btn" style={{ marginTop: '24px' }} onClick={() => setIsSubmitted(false)}>Send Another Message</button>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="contact-form">
                <div className="contact-form-row">
                  <div className="form-group">
                    <label className="form-label">Your Name</label>
                    <input type="text" className="input-field" placeholder="Enter name" required value={contactName} onChange={e => setContactName(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email Address</label>
                    <input type="email" className="input-field" placeholder="name@email.com" required value={contactEmail} onChange={e => setContactEmail(e.target.value)} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Subject</label>
                  <input type="text" className="input-field" placeholder="How can we help?" value={contactSubject} onChange={e => setContactSubject(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Message / Details</label>
                  <textarea className="input-field" rows="5" placeholder="Write your message here..." required value={contactMessage} onChange={e => setContactMessage(e.target.value)}></textarea>
                </div>
                <button type="submit" className="btn" style={{ width: '100%' }} disabled={isSubmitting}>
                  <span>{isSubmitting ? "Sending Message..." : "Send Message"}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* ── CTA SECTION ── */}
      <section className="landing-cta">
        <h2 className="cta-title">Ready to get started?</h2>
        <p className="cta-subtitle">
          Join the Smart Classroom Assistant today. Free to use, no complex setup required.
        </p>
        <div className="hero-actions">
          <button className="btn hero-btn-primary" onClick={onSignup}>
            Create Your Account
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
            </svg>
          </button>
          <button className="btn btn-secondary hero-btn-secondary" onClick={onLogin}>Sign In</button>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="landing-footer">
        <div className="footer-logo">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
            <path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5"/>
          </svg>
          SmartClass AI
        </div>
        <p className="footer-credits">
          Designed & Built by <strong>Dharm Patel</strong>, <strong>Jeel Patel</strong>, <strong>Dhairya Patel</strong> & <strong>Devansh Patel</strong> · College Project 2026
        </p>
        <p className="footer-stack">React.js · Python Flask · MongoDB Atlas · CSS3</p>
      </footer>
    </div>
  );
}
