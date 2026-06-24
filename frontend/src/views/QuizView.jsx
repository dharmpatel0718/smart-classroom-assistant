import React, { useState, useEffect } from 'react';
import { API_BASE } from '../App';

export default function QuizView({ currentUser, db, syncCache, showToast, setModalContent, closeModal }) {
  const [noteId, setNoteId] = useState('');
  const [difficulty, setDifficulty] = useState('medium');
  const [isGenerating, setIsGenerating] = useState(false);

  const notes = db.notes || [];
  const quizzes = db.quizzes || [];
  const scores = db.quiz_scores || [];
  const myScores = scores.filter(s => s.studentId === currentUser.id);

  // Initialize selected note ID
  useEffect(() => {
    if (notes.length > 0 && !noteId) {
      setNoteId(notes[0].id);
    }
  }, [notes]);

  // AI Quiz Questions Generator
  const generateQuiz = async () => {
    if (!noteId) {
      showToast("Please select a study note first.", "warning");
      return;
    }

    const note = notes.find(n => n.id === noteId);
    if (!note) return;

    setIsGenerating(true);
    showToast(`AI is composing your quiz (${difficulty})...`, "info");

    let questions;
    try {
      questions = await fetchAIQuestions(note.content, difficulty);
    } catch (err) {
      console.error(err);
      questions = generateOfflineQuestions(note);
    }

    const payload = {
      noteId: noteId,
      title: `${note.title} Quiz`,
      subjectId: note.subjectId,
      questions: questions
    };

    try {
      const res = await fetch(`${API_BASE}/quizzes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        showToast("AI Quiz compiled successfully!", "success");
        await syncCache();
      } else {
        showToast("Failed to compile quiz on server.", "danger");
      }
    } catch (err) {
      showToast("Connection error.", "danger");
    } finally {
      setIsGenerating(false);
    }
  };

  const fetchAIQuestions = async (text, diff) => {
    const settings = JSON.parse(localStorage.getItem('sca_settings')) || { geminiKey: "" };
    const key = settings.geminiKey;

    if (!key || !key.startsWith("AIzaSy")) {
      throw new Error("No Gemini Key configured.");
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`;
    const systemPrompt = `You are an AI exam administrator. Create a multiple-choice quiz based on the provided text.
Difficulty: ${diff}. Create exactly 3 distinct questions. Each question must have exactly 4 options.
Include a conceptual explanation explaining why the correct answer is right.
You MUST respond STRICTLY in JSON format matching this schema:
[
  {
    "id": 1,
    "question": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": 0, // 0-based index of correct option
    "explanation": "Why this is correct..."
  },
  ...
]`;

    const requestBody = {
      contents: [{ parts: [{ text: `${systemPrompt}\n\nNote Text:\n${text}` }] }],
      generationConfig: { responseMimeType: "application/json" }
    };

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody)
    });

    if (!res.ok) throw new Error("HTTP error " + res.status);
    const data = await res.json();
    return JSON.parse(data.candidates[0].content.parts[0].text);
  };

  const generateOfflineQuestions = (note) => {
    // 1. Return high quality seed templates for default notes
    if (note.title.toLowerCase().includes("artificial") || note.id === "note-1") {
      return [
        {
          id: 1,
          question: "Which term describes a machine designed to perform a single, specific task?",
          options: ["Weak AI / Narrow AI", "Strong AI / General AI", "Super-intelligent Machine", "SDLC Model"],
          correctAnswer: 0,
          explanation: "Weak AI (Narrow AI) is programmed to focus on one specific function, such as virtual assistants or facial scanners."
        },
        {
          id: 2,
          question: "What is Machine Learning (ML)?",
          options: [
            "A hardware component of robots",
            "A subset of AI where systems automatically learn and adapt from data",
            "A sequential software testing cycle",
            "A mechanism that hardcodes rules for robots"
          ],
          correctAnswer: 1,
          explanation: "Machine Learning is a subset of AI that allows systems to adapt and learn from data without explicit manual programming."
        }
      ];
    }

    if (note.title.toLowerCase().includes("software") || note.title.toLowerCase().includes("sdlc")) {
      return [
        {
          id: 1,
          question: "Which SDLC model is strictly linear and sequential?",
          options: ["Agile model", "Waterfall model", "V-Model", "Spiral model"],
          correctAnswer: 1,
          explanation: "The Waterfall model is a linear sequential flow, where each phase must be completed before the next phase begins."
        },
        {
          id: 2,
          question: "What is the primary objective of the SDLC 'Testing' phase?",
          options: [
            "Writing raw program code",
            "Conducting financial feasibility studies",
            "Uncovering software defects and validating functionalities",
            "Deploying files to production servers"
          ],
          correctAnswer: 2,
          explanation: "The Testing phase aims to find bugs and ensure the software aligns correctly with customer requirements."
        }
      ];
    }

    // 2. Fallback using glossary definitions
    const summary = note.summary;
    const questions = [];
    if (summary && summary.definitions && summary.definitions.length > 0) {
      summary.definitions.forEach((def, index) => {
        if (index >= 2) return;
        const options = [
          def.meaning,
          "A tool for compiling stylesheet configurations",
          "A backend server management structure",
          "An offline database synchronization model"
        ];
        // Shuffling
        const shuffled = options
          .map((opt, i) => ({ opt, isCorrect: i === 0 }))
          .sort(() => Math.random() - 0.5);

        const correctIdx = shuffled.findIndex(o => o.isCorrect);
        questions.push({
          id: index + 1,
          question: `According to the lecture summary, what is the definition of '${def.term}'?`,
          options: shuffled.map(o => o.opt),
          correctAnswer: correctIdx,
          explanation: `'${def.term}' refers specifically to: ${def.meaning}`
        });
      });
    }

    if (questions.length === 0) {
      questions.push({
        id: 1,
        question: `What is the main topic discussed in the note '${note.title}'?`,
        options: [
          `${note.title} core concepts`,
          "Unrelated CSS styles and selectors",
          "Setting up database tables",
          "Evaluating student GPA averages"
        ],
        correctAnswer: 0,
        explanation: "The lecture note centers around explaining concepts relevant to " + note.title
      });
    }

    return questions;
  };

  const handleDeleteQuiz = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/quizzes/${id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast("Quiz deleted.", "info");
        await syncCache();
      } else {
        showToast("Failed to delete quiz.", "danger");
      }
    } catch (err) {
      showToast("Connection error.", "danger");
    }
  };

  // ==========================================
  // PLAYING ACTIVE QUIZ MODAL (REACT STATE)
  // ==========================================

  const ActiveQuizModal = ({ quiz }) => {
    const [qIndex, setQIndex] = useState(0);
    const [answers, setAnswers] = useState([]);
    const [timeLeft, setTimeLeft] = useState(quiz.questions.length * 20);

    // Timer Interval
    useEffect(() => {
      const timer = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            submitQuiz(answers);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }, [answers]);

    const selectOption = (optIdx) => {
      const newAnswers = [...answers, optIdx];
      setAnswers(newAnswers);

      if (qIndex < quiz.questions.length - 1) {
        setQIndex(qIndex + 1);
      } else {
        submitQuiz(newAnswers);
      }
    };

    const submitQuiz = async (finalAnswers) => {
      // Pad missing answers if timed out
      const paddedAnswers = [...finalAnswers];
      while (paddedAnswers.length < quiz.questions.length) {
        paddedAnswers.push(null);
      }

      let correct = 0;
      quiz.questions.forEach((q, idx) => {
        if (paddedAnswers[idx] === q.correctAnswer) correct++;
      });
      const percentage = Math.round((correct / quiz.questions.length) * 100);

      const payload = {
        studentId: currentUser.id,
        quizId: quiz.id,
        score: correct,
        total: quiz.questions.length,
        percentage
      };

      try {
        const res = await fetch(`${API_BASE}/quiz-scores`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          showToast("Quiz submitted!", "success");
          await syncCache();
        }
      } catch (err) {
        console.error(err);
      }

      // Show results report card in modal
      setModalContent(
        <div>
          <div style={{ textAlign: 'center', marginBottom: '24px', borderBottom: '1px solid var(--border-color)', paddingBottom: '20px' }}>
            <h2 style={{ fontFamily: 'var(--font-heading)', marginBottom: '8px' }}>Quiz Completed!</h2>
            <div style={{ fontSize: '3.5rem', fontFamily: 'var(--font-heading)', fontWeight: '800', color: percentage >= 70 ? 'var(--color-success)' : 'var(--color-warning)' }}>
              {percentage}%
            </div>
            <p className="text-muted">You answered {correct} out of {quiz.questions.length} correctly</p>
            <button onClick={closeModal} className="btn" style={{ marginTop: '16px' }}>Back to Classroom</button>
          </div>
          
          <h3 style={{ fontFamily: 'var(--font-heading)', marginBottom: '12px', textAlign: 'left' }}>Detailed Report Card</h3>
          <div style={{ maxHeight: '40vh', overflowY: 'auto', paddingRight: '5px', textAlign: 'left' }}>
            {quiz.questions.map((q, idx) => {
              const userAns = paddedAnswers[idx];
              const isCorrect = userAns === q.correctAnswer;
              return (
                <div key={q.id} style={{ borderBottom: '1px solid var(--border-color)', padding: '16px 0' }}>
                  <p style={{ fontWeight: '600', fontSize: '0.95rem', marginBottom: '8px' }}>{idx + 1}. {q.question}</p>
                  <span className={`badge ${isCorrect ? 'badge-success' : 'badge-danger'}`} style={{ display: 'inline-block', marginBottom: '6px' }}>
                    {isCorrect ? 'Correct' : userAns === null ? 'Timed Out' : 'Incorrect'}
                  </span>
                  <div style={{ fontSize: '0.85rem', marginTop: '4px' }}>
                    <span style={{ display: 'block', marginBottom: '2px' }}>Your Answer: <strong style={{ color: isCorrect ? 'var(--color-success)' : 'var(--color-danger)' }}>{userAns !== null ? q.options[userAns] : 'None'}</strong></span>
                    <span style={{ display: 'block', marginBottom: '6px' }}>Correct Answer: <strong style={{ color: 'var(--color-success)' }}>{q.options[q.correctAnswer]}</strong></span>
                    <p style={{ background: 'rgba(255,255,255,0.02)', borderLeft: '2px solid var(--color-primary)', padding: '8px', borderRadius: 'var(--radius-sm)', color: 'var(--text-muted)' }}>{q.explanation}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    };

    const q = quiz.questions[qIndex];
    const progress = Math.round((qIndex / quiz.questions.length) * 100);

    return (
      <div style={{ textAlign: 'left' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
          <h3 style={{ fontFamily: 'var(--font-heading)' }}>{quiz.title}</h3>
          <div style={{ background: 'var(--color-primary-glow)', padding: '4px 10px', borderRadius: '20px', fontFamily: 'var(--font-heading)', fontWeight: '600', fontSize: '0.85rem', color: timeLeft < 10 ? 'var(--color-danger)' : 'var(--color-primary)' }}>
            Timer: {timeLeft}s
          </div>
        </div>

        <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '10px', marginBottom: '24px', overflow: 'hidden' }}>
          <div style={{ width: `${progress}%`, height: '100%', background: 'var(--color-primary)', transition: 'var(--transition)' }}></div>
        </div>

        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px' }}>
          Question {qIndex + 1} of {quiz.questions.length}
        </p>
        <h4 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.1rem', fontWeight: '600', marginBottom: '24px', lineHeight: '1.4' }}>
          {q.question}
        </h4>

        <div>
          {q.options.map((opt, idx) => (
            <button key={idx} className="input-field list-item" style={{ width: '100%', textAlign: 'left', marginBottom: '10px', cursor: 'pointer', display: 'flex', fontWeight: '500' }} onClick={() => selectOption(idx)}>
              <span style={{ color: 'var(--color-primary)', marginRight: '12px', fontWeight: '700' }}>{String.fromCharCode(65 + idx)}.</span>
              {opt}
            </button>
          ))}
        </div>
      </div>
    );
  };

  const openQuizModal = (quiz) => {
    setModalContent(<ActiveQuizModal quiz={quiz} />);
  };

  return (
    <div className="dashboard-grid" style={{ gridTemplateColumns: '1fr 2fr' }}>
      {/* Quiz Generator (Left) */}
      <div className="glass-card" style={{ textAlign: 'left' }}>
        <h3 className="card-title">AI Quiz Generator</h3>
        <div className="form-group">
          <label className="form-label">Generate Quiz From:</label>
          <select className="input-field" value={noteId} onChange={e => setNoteId(e.target.value)}>
            {notes.map(n => (
              <option key={n.id} value={n.id}>{n.title}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Difficulty Level</label>
          <select className="input-field" value={difficulty} onChange={e => setDifficulty(e.target.value)}>
            <option value="easy">Easy / Core Concepts</option>
            <option value="medium">Medium / Comprehensive</option>
            <option value="hard">Hard / Deep Evaluation</option>
          </select>
        </div>
        <button onClick={generateQuiz} className="btn" style={{ width: '100%', marginTop: '10px' }} disabled={isGenerating}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '8px' }}><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>
          <span>{isGenerating ? "Composing Quiz..." : "Generate AI Quiz"}</span>
        </button>
      </div>

      {/* Quiz List (Right) */}
      <div className="glass-card">
        <h3 className="card-title">Available Interactive Assessments</h3>
        <div className="item-list">
          {quizzes.map(q => {
            const scoreRecord = myScores.find(s => s.quizId === q.id);
            return (
              <div key={q.id} className="list-item">
                <div className="item-meta">
                  <span className="item-title">{q.title}</span>
                  <span className="item-subtitle">{q.questions.length} Multiple Choice Questions</span>
                </div>
                <div className="flex align-center gap-sm">
                  {scoreRecord ? (
                    <span className="badge badge-success">Attempted: {scoreRecord.percentage}%</span>
                  ) : (
                    <span className="badge badge-warning">Not Attempted</span>
                  )}
                  {currentUser.role === 'student' ? (
                    <button className="btn" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={() => openQuizModal(q)}>
                      {scoreRecord ? "Retake" : "Take Quiz"}
                    </button>
                  ) : (
                    <button className="btn btn-danger" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={() => handleDeleteQuiz(q.id)}>Delete</button>
                  )}
                </div>
              </div>
            );
          })}
          {quizzes.length === 0 && (
            <div className="text-center text-muted" style={{ padding: '40px 0' }}>
              <p>No quizzes available yet. Select a note to generate one!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
