/**
 * SMART CLASSROOM ASSISTANT - API BACKEND SERVER (server.js)
 * ==========================================================================
 * Connects to MongoDB, seeds initial database values, serves API endpoints
 * for class operations, and hosts the frontend SPA web client.
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');
const models = require('./models');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS and JSON body parser
app.use(cors());
app.use(express.json());

// Host Frontend static files from current directory
app.use(express.static(__dirname));

// DATABASE STATE TRACKER
// If MongoDB is offline, the server runs in "Resilient Memory Fallback" mode,
// which runs completely in RAM memory without crashing! This protects student demos.
let isDatabaseOnline = false;
let memoryFallbackDb = {};

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
    .then(async () => {
        console.log('⚡ Connected to MongoDB successfully.');
        isDatabaseOnline = true;
        await seedDatabase();
    })
    .catch(err => {
        console.error('⚠️ MongoDB connection failed. Running in Resilient Memory Fallback mode.');
        console.error(err.message);
        initializeMemoryFallback();
    });

// -----------------------------------------
// DATABASE SEED DATA DEFINITIONS
// -----------------------------------------
const seedTeachers = [
    { _id: new mongoose.Types.ObjectId("60d5f1f77bcf86cd79943011"), name: "Dr. Sarah Jenkins", email: "sarah@school.edu", role: "teacher", password: "password123" },
    { _id: new mongoose.Types.ObjectId("60d5f1f77bcf86cd79943012"), name: "Prof. Michael Stone", email: "michael@school.edu", role: "teacher", password: "password123" }
];

const seedStudents = [
    { _id: new mongoose.Types.ObjectId("60d5f1f77bcf86cd79943013"), name: "Maharshi", email: "maharshi@school.edu", role: "student", password: "password123", rollNo: "CS23-001" },
    { _id: new mongoose.Types.ObjectId("60d5f1f77bcf86cd79943014"), name: "Alex Smith", email: "alex@school.edu", role: "student", password: "password123", rollNo: "CS23-002" },
    { _id: new mongoose.Types.ObjectId("60d5f1f77bcf86cd79943015"), name: "Emma Watson", email: "emma@school.edu", role: "student", password: "password123", rollNo: "CS23-003" },
    { _id: new mongoose.Types.ObjectId("60d5f1f77bcf86cd79943016"), name: "Sophia Patel", email: "sophia@school.edu", role: "student", password: "password123", rollNo: "CS23-045" },
    { _id: new mongoose.Types.ObjectId("60d5f1f77bcf86cd79943017"), name: "Ryan Reynolds", email: "ryan@school.edu", role: "student", password: "password123", rollNo: "CS23-056" }
];

const seedCourses = [
    { _id: new mongoose.Types.ObjectId("60d5f1f77bcf86cd79943021"), code: "CS101", name: "Artificial Intelligence & ML", teacherId: "60d5f1f77bcf86cd79943011" },
    { _id: new mongoose.Types.ObjectId("60d5f1f77bcf86cd79943022"), code: "CS102", name: "Software Development Lifecycle", teacherId: "60d5f1f77bcf86cd79943012" },
    { _id: new mongoose.Types.ObjectId("60d5f1f77bcf86cd79943023"), code: "CS103", name: "Database Systems & Design", teacherId: "60d5f1f77bcf86cd79943011" }
];

const seedNotes = [
    {
        _id: new mongoose.Types.ObjectId("60d5f1f77bcf86cd79943031"),
        title: "Introduction to Artificial Intelligence",
        subjectId: "60d5f1f77bcf86cd79943021",
        subjectName: "Artificial Intelligence & ML",
        content: `Artificial Intelligence (AI) refers to the simulation of human intelligence in machines that are programmed to think like humans and mimic their actions.
A subset of AI is Machine Learning (ML), which refers to the concept that computer programs can automatically learn from and adapt to new data without being assisted by humans.
AI systems are categorized into:
1. Weak AI: Designed to perform a specific task (e.g. Siri, face recognition).
2. Strong AI: Systems that carry out tasks considered human-like (e.g. self-driving systems).`,
        summary: {
            takeaways: ["AI simulates human intelligence in machines.", "Machine Learning is a subset where systems learn from data.", "Weak AI is task-specific, whereas Strong AI mimics general human reasoning."],
            definitions: [
                { term: "Artificial Intelligence", meaning: "Simulation of human cognitive functions in machines." },
                { term: "Machine Learning", meaning: "A subset of AI that allows systems to automatically adapt and learn from data." }
            ]
        },
        uploadedBy: "Dr. Sarah Jenkins",
        date: "2026-06-10"
    },
    {
        _id: new mongoose.Types.ObjectId("60d5f1f77bcf86cd79943032"),
        title: "Software Development Lifecycle (SDLC)",
        subjectId: "60d5f1f77bcf86cd79943022",
        subjectName: "Software Development Lifecycle",
        content: `The Software Development Lifecycle (SDLC) is a structured process used by the software industry to design, develop, and test high-quality software.
SDLC consists of several key phases:
1. Requirement Collection: Understanding user and system requirements.
2. Design: Creating architecture and system wireframes.
3. Coding: Writing source code in suitable programming languages.
4. Testing: Uncovering bugs and validating functionalities.
5. Deployment: Publishing software to production environments.`,
        summary: {
            takeaways: ["SDLC is a structured process to build high-quality software.", "The main phases are requirements, design, coding, testing, and deployment.", "Agile focuses on speed and feedback, whereas Waterfall is sequential."],
            definitions: [
                { term: "SDLC", meaning: "Software Development Lifecycle, a structured process for building software." }
            ]
        },
        uploadedBy: "Prof. Michael Stone",
        date: "2026-06-12"
    }
];

const seedAssignments = [
    {
        _id: new mongoose.Types.ObjectId("60d5f1f77bcf86cd79943041"),
        title: "AI Terminology Research Paper",
        description: "Write a brief 1-page paper comparing Strong AI and Weak AI, providing modern real-world examples of each.",
        courseId: "60d5f1f77bcf86cd79943021",
        dueDate: "2026-06-25",
        maxPoints: 100,
        createdAt: "2026-06-15"
    },
    {
        _id: new mongoose.Types.ObjectId("60d5f1f77bcf86cd79943042"),
        title: "Waterfall vs Agile Comparison Report",
        description: "Analyze a case study of a startup building a mobile application. Discuss whether Agile or Waterfall is better suited.",
        courseId: "60d5f1f77bcf86cd79943022",
        dueDate: "2026-06-28",
        maxPoints: 50,
        createdAt: "2026-06-16"
    }
];

const seedSubmissions = [
    {
        _id: new mongoose.Types.ObjectId("60d5f1f77bcf86cd79943051"),
        assignmentId: "60d5f1f77bcf86cd79943041",
        studentId: "60d5f1f77bcf86cd79943013",
        studentName: "Maharshi",
        content: "Strong AI represents machines that can think like humans, while Weak AI is narrow. For example, Siri is Weak AI, whereas a hypothetical self-evolving robot is Strong AI.",
        submittedDate: "2026-06-15",
        grade: 95,
        feedback: "Excellent analysis and clear examples. Well done!",
        graded: true
    }
];

const seedAttendance = [
    {
        date: "2026-06-15",
        courseId: "60d5f1f77bcf86cd79943021",
        students: {
            "60d5f1f77bcf86cd79943013": true,
            "60d5f1f77bcf86cd79943014": true,
            "60d5f1f77bcf86cd79943015": false,
            "60d5f1f77bcf86cd79943016": true,
            "60d5f1f77bcf86cd79943017": true
        }
    }
];

const seedQuizzes = [
    {
        _id: new mongoose.Types.ObjectId("60d5f1f77bcf86cd79943061"),
        noteId: "60d5f1f77bcf86cd79943031",
        title: "Artificial Intelligence Concepts Quiz",
        subjectId: "60d5f1f77bcf86cd79943021",
        questions: [
            {
                id: 1,
                question: "What is Machine Learning (ML) in relation to Artificial Intelligence (AI)?",
                options: [
                    "A completely separate branch of computer science",
                    "A subset of AI where systems automatically learn and adapt from data",
                    "The hardware component of robotics",
                    "A tool used only for database index management"
                ],
                correctAnswer: 1,
                explanation: "Machine Learning (ML) is a subset of AI that focuses on enabling computers to learn and improve from experience without being explicitly programmed."
            },
            {
                id: 2,
                question: "Which of the following is an example of Weak AI?",
                options: [
                    "A self-evolving general consciousness",
                    "Siri or face recognition software",
                    "A machine that feels emotions like humans",
                    "A robot that can perform any human task"
                ],
                correctAnswer: 1,
                explanation: "Weak AI (also known as narrow AI) is designed to perform a specific task, such as Siri, translation, or face detection."
            }
        ]
    }
];

const seedQuizScores = [
    {
        studentId: "60d5f1f77bcf86cd79943013",
        quizId: "60d5f1f77bcf86cd79943061",
        score: 2,
        total: 2,
        percentage: 100,
        date: "2026-06-15"
    }
];

// Runs if MongoDB connects. Saves seeding if empty.
async function seedDatabase() {
    try {
        const count = await models.User.countDocuments();
        if (count === 0) {
            console.log('🌱 Database is empty. Seeding defaults...');
            await models.User.insertMany([...seedTeachers, ...seedStudents]);
            await models.Course.insertMany(seedCourses);
            await models.Note.insertMany(seedNotes);
            await models.Assignment.insertMany(seedAssignments);
            await models.Submission.insertMany(seedSubmissions);
            await models.Attendance.insertMany(seedAttendance);
            await models.Quiz.insertMany(seedQuizzes);
            await models.QuizScore.insertMany(seedQuizScores);
            console.log('✅ Seeding completed.');
        } else {
            console.log('📂 Database already populated. Skipping seed.');
        }
    } catch (err) {
        console.error('❌ Seeding error:', err.message);
    }
}

// Runs if MongoDB fails to connect. Loads fallback data structures in RAM memory.
function initializeMemoryFallback() {
    memoryFallbackDb = {
        users: [...seedTeachers, ...seedStudents].map(u => ({ ...u, id: u._id.toString() })),
        courses: seedCourses.map(c => ({ ...c, id: c._id.toString() })),
        notes: seedNotes.map(n => ({ ...n, id: n._id.toString() })),
        assignments: seedAssignments.map(a => ({ ...a, id: a._id.toString() })),
        submissions: seedSubmissions.map(s => ({ ...s, id: s._id.toString() })),
        attendance: seedAttendance.map(att => ({ ...att })),
        quizzes: seedQuizzes.map(q => ({ ...q, id: q._id.toString() })),
        quizScores: seedQuizScores.map(qs => ({ ...qs }))
    };
    console.log('📂 Fallback memory initialized.');
}

// -----------------------------------------
// SERVER ROUTES (REST API)
// -----------------------------------------

// Helper to standard responses
const handleResponse = (res, promise) => {
    promise
        .then(data => res.json(data))
        .catch(err => res.status(500).json({ error: err.message }));
};

// 1. AUTH ROUTES
app.post('/api/auth/login', async (req, res) => {
    const { email, password, role } = req.body;
    
    if (isDatabaseOnline) {
        try {
            const user = await models.User.findOne({ email: email.toLowerCase(), role });
            if (user && user.password === password) {
                res.json({ id: user._id, name: user.name, email: user.email, role: user.role, rollNo: user.rollNo });
            } else {
                res.status(401).json({ error: "Invalid credentials" });
            }
        } catch (e) {
            res.status(500).json({ error: e.message });
        }
    } else {
        // Fallback
        const user = memoryFallbackDb.users.find(u => u.email === email.toLowerCase() && u.role === role);
        if (user && user.password === password) {
            res.json({ id: user.id, name: user.name, email: user.email, role: user.role, rollNo: user.rollNo });
        } else {
            res.status(401).json({ error: "Invalid credentials (Fallback)" });
        }
    }
});

app.post('/api/auth/register', async (req, res) => {
    const { name, email, password, role } = req.body;
    const emailLower = email.toLowerCase();

    if (isDatabaseOnline) {
        try {
            const exists = await models.User.findOne({ email: emailLower });
            if (exists) return res.status(400).json({ error: "Email already exists" });

            const newUser = new models.User({
                name,
                email: emailLower,
                password,
                role,
                rollNo: role === 'student' ? `CS23-${Math.floor(100 + Math.random() * 900)}` : ""
            });
            await newUser.save();
            res.json({ id: newUser._id, name: newUser.name, email: newUser.email, role: newUser.role, rollNo: newUser.rollNo });
        } catch (e) {
            res.status(500).json({ error: e.message });
        }
    } else {
        // Fallback
        if (memoryFallbackDb.users.some(u => u.email === emailLower)) {
            return res.status(400).json({ error: "Email already exists" });
        }
        const newUser = {
            id: `u-${Date.now()}`,
            name,
            email: emailLower,
            password,
            role,
            rollNo: role === 'student' ? `CS23-${Math.floor(100 + Math.random() * 900)}` : ""
        };
        memoryFallbackDb.users.push(newUser);
        res.json(newUser);
    }
});

app.get('/api/auth/users', async (req, res) => {
    if (isDatabaseOnline) {
        try {
            const users = await models.User.find({ role: 'student' });
            res.json(users.map(u => ({ id: u._id, name: u.name, email: u.email, role: u.role, rollNo: u.rollNo })));
        } catch (e) {
            res.status(500).json({ error: e.message });
        }
    } else {
        const students = memoryFallbackDb.users.filter(u => u.role === 'student');
        res.json(students);
    }
});

// 2. COURSE ROUTES
app.get('/api/courses', (req, res) => {
    if (isDatabaseOnline) {
        handleResponse(res, models.Course.find());
    } else {
        res.json(memoryFallbackDb.courses);
    }
});

// 3. NOTES ROUTES
app.get('/api/notes', (req, res) => {
    if (isDatabaseOnline) {
        handleResponse(res, models.Note.find().sort({ _id: -1 }));
    } else {
        res.json([...memoryFallbackDb.notes].reverse());
    }
});

app.post('/api/notes', async (req, res) => {
    const { title, subjectId, subjectName, content, summary, uploadedBy } = req.body;
    const dateStr = new Date().toISOString().split("T")[0];

    if (isDatabaseOnline) {
        try {
            const newNote = new models.Note({
                title, subjectId, subjectName, content, summary, uploadedBy, date: dateStr
            });
            await newNote.save();
            res.json({ id: newNote._id, ...newNote.toObject() });
        } catch (e) {
            res.status(500).json({ error: e.message });
        }
    } else {
        const newNote = {
            id: `note-${Date.now()}`,
            title, subjectId, subjectName, content, summary, uploadedBy, date: dateStr
        };
        memoryFallbackDb.notes.push(newNote);
        res.json(newNote);
    }
});

// 4. ASSIGNMENT ROUTES
app.get('/api/assignments', (req, res) => {
    if (isDatabaseOnline) {
        handleResponse(res, models.Assignment.find().sort({ _id: -1 }));
    } else {
        res.json([...memoryFallbackDb.assignments].reverse());
    }
});

app.post('/api/assignments', async (req, res) => {
    const { title, description, courseId, dueDate, maxPoints } = req.body;
    const createdAtStr = new Date().toISOString().split("T")[0];

    if (isDatabaseOnline) {
        try {
            const newAsm = new models.Assignment({
                title, description, courseId, dueDate, maxPoints, createdAt: createdAtStr
            });
            await newAsm.save();
            res.json({ id: newAsm._id, ...newAsm.toObject() });
        } catch (e) {
            res.status(500).json({ error: e.message });
        }
    } else {
        const newAsm = {
            id: `asm-${Date.now()}`,
            title, description, courseId, dueDate, maxPoints, createdAt: createdAtStr
        };
        memoryFallbackDb.assignments.push(newAsm);
        res.json(newAsm);
    }
});

// 5. SUBMISSIONS ROUTES
app.get('/api/submissions', (req, res) => {
    if (isDatabaseOnline) {
        handleResponse(res, models.Submission.find().sort({ _id: -1 }));
    } else {
        res.json([...memoryFallbackDb.submissions].reverse());
    }
});

app.post('/api/submissions', async (req, res) => {
    const { assignmentId, studentId, studentName, content } = req.body;
    const dateStr = new Date().toISOString().split("T")[0];

    if (isDatabaseOnline) {
        try {
            const newSub = new models.Submission({
                assignmentId, studentId, studentName, content, submittedDate: dateStr
            });
            await newSub.save();
            res.json({ id: newSub._id, ...newSub.toObject() });
        } catch (e) {
            res.status(500).json({ error: e.message });
        }
    } else {
        const newSub = {
            id: `sub-${Date.now()}`,
            assignmentId, studentId, studentName, content, submittedDate: dateStr,
            graded: false, grade: null, feedback: null
        };
        memoryFallbackDb.submissions.push(newSub);
        res.json(newSub);
    }
});

app.post('/api/submissions/:id/grade', async (req, res) => {
    const subId = req.params.id;
    const { grade, feedback } = req.body;

    if (isDatabaseOnline) {
        try {
            const sub = await models.Submission.findByIdAndUpdate(subId, {
                graded: true, grade, feedback
            }, { new: true });
            res.json(sub);
        } catch (e) {
            res.status(500).json({ error: e.message });
        }
    } else {
        const sub = memoryFallbackDb.submissions.find(s => s.id === subId);
        if (sub) {
            sub.graded = true;
            sub.grade = grade;
            sub.feedback = feedback;
            res.json(sub);
        } else {
            res.status(404).json({ error: "Submission not found" });
        }
    }
});

// 6. ATTENDANCE ROUTES
app.get('/api/attendance', (req, res) => {
    if (isDatabaseOnline) {
        handleResponse(res, models.Attendance.find());
    } else {
        res.json(memoryFallbackDb.attendance);
    }
});

app.post('/api/attendance', async (req, res) => {
    const { date, courseId, students } = req.body;

    if (isDatabaseOnline) {
        try {
            // Delete old if exists for same course & date
            await models.Attendance.deleteMany({ date, courseId });
            
            const newAtt = new models.Attendance({ date, courseId, students });
            await newAtt.save();
            res.json(newAtt);
        } catch (e) {
            res.status(500).json({ error: e.message });
        }
    } else {
        // Fallback
        memoryFallbackDb.attendance = memoryFallbackDb.attendance.filter(r => !(r.date === date && r.courseId === courseId));
        const newAtt = { date, courseId, students };
        memoryFallbackDb.attendance.push(newAtt);
        res.json(newAtt);
    }
});

// 7. QUIZZES ROUTES
app.get('/api/quizzes', (req, res) => {
    if (isDatabaseOnline) {
        handleResponse(res, models.Quiz.find().sort({ _id: -1 }));
    } else {
        res.json([...memoryFallbackDb.quizzes].reverse());
    }
});

app.post('/api/quizzes', async (req, res) => {
    const { noteId, title, subjectId, questions } = req.body;

    if (isDatabaseOnline) {
        try {
            const newQuiz = new models.Quiz({ noteId, title, subjectId, questions });
            await newQuiz.save();
            res.json({ id: newQuiz._id, ...newQuiz.toObject() });
        } catch (e) {
            res.status(500).json({ error: e.message });
        }
    } else {
        const newQuiz = { id: `quiz-${Date.now()}`, noteId, title, subjectId, questions };
        memoryFallbackDb.quizzes.push(newQuiz);
        res.json(newQuiz);
    }
});

app.delete('/api/quizzes/:id', async (req, res) => {
    const quizId = req.params.id;
    if (isDatabaseOnline) {
        try {
            await models.Quiz.findByIdAndDelete(quizId);
            res.json({ success: true });
        } catch (e) {
            res.status(500).json({ error: e.message });
        }
    } else {
        memoryFallbackDb.quizzes = memoryFallbackDb.quizzes.filter(q => q.id !== quizId);
        res.json({ success: true });
    }
});

// 8. QUIZ SCORES ROUTES
app.get('/api/quiz-scores', (req, res) => {
    if (isDatabaseOnline) {
        handleResponse(res, models.QuizScore.find());
    } else {
        res.json(memoryFallbackDb.quizScores);
    }
});

app.post('/api/quiz-scores', async (req, res) => {
    const { studentId, quizId, score, total, percentage } = req.body;
    const dateStr = new Date().toISOString().split("T")[0];

    if (isDatabaseOnline) {
        try {
            const newScore = new models.QuizScore({ studentId, quizId, score, total, percentage, date: dateStr });
            await newScore.save();
            res.json(newScore);
        } catch (e) {
            res.status(500).json({ error: e.message });
        }
    } else {
        const newScore = { studentId, quizId, score, total, percentage, date: dateStr };
        memoryFallbackDb.quizScores.push(newScore);
        res.json(newScore);
    }
});

// Wildcard fallback: Serve index.html for SPA router
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Start Web Server
app.listen(PORT, () => {
    console.log(`🚀 Smart Classroom Assistant server listening on http://localhost:${PORT}`);
});
