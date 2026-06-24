/**
 * SMART CLASSROOM ASSISTANT - DATABASE MODELS
 * ==========================================================================
 * This file defines the MongoDB collections using Mongoose schemas.
 * It maps out our Users, Courses, Notes, Assignments, Submissions, 
 * Attendance logsheets, and Quiz attempts.
 */

const mongoose = require('mongoose');

// 1. USER SCHEMA
const UserSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    role: { type: String, enum: ['student', 'teacher'], required: true },
    password: { type: String, required: true }, // Simple plain-text password for demo purposes
    rollNo: { type: String, default: "" } // Only applicable for Students
});

// 2. COURSE SCHEMA
const CourseSchema = new mongoose.Schema({
    code: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
});

// 3. STUDY NOTE SCHEMA
const NoteSchema = new mongoose.Schema({
    title: { type: String, required: true },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    subjectName: { type: String, required: true },
    content: { type: String, required: true },
    summary: {
        takeaways: [String],
        definitions: [{
            term: String,
            meaning: String
        }]
    },
    uploadedBy: { type: String, required: true },
    date: { type: String, required: true }
});

// 4. ASSIGNMENT SCHEMA
const AssignmentSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String, required: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    dueDate: { type: String, required: true },
    maxPoints: { type: Number, required: true, default: 100 },
    createdAt: { type: String, required: true }
});

// 5. SUBMISSION SCHEMA
const SubmissionSchema = new mongoose.Schema({
    assignmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Assignment', required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    studentName: { type: String, required: true },
    content: { type: String, required: true },
    submittedDate: { type: String, required: true },
    graded: { type: Boolean, default: false },
    grade: { type: Number, default: null },
    feedback: { type: String, default: null }
});

// 6. ATTENDANCE SCHEMA
const AttendanceSchema = new mongoose.Schema({
    date: { type: String, required: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    students: {
        type: Map,
        of: Boolean // Key: studentId (String), Value: Present (Boolean)
    }
});

// 7. QUIZ SCHEMA
const QuizSchema = new mongoose.Schema({
    noteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Note', required: true },
    title: { type: String, required: true },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    questions: [{
        id: Number,
        question: String,
        options: [String],
        correctAnswer: Number, // 0-based index
        explanation: String
    }]
});

// 8. QUIZ SCORE SCHEMA
const QuizScoreSchema = new mongoose.Schema({
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    quizId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
    score: { type: Number, required: true },
    total: { type: Number, required: true },
    percentage: { type: Number, required: true },
    date: { type: String, required: true }
});

// Export all schemas as Mongoose models
module.exports = {
    User: mongoose.model('User', UserSchema),
    Course: mongoose.model('Course', CourseSchema),
    Note: mongoose.model('Note', NoteSchema),
    Assignment: mongoose.model('Assignment', AssignmentSchema),
    Submission: mongoose.model('Submission', SubmissionSchema),
    Attendance: mongoose.model('Attendance', AttendanceSchema),
    Quiz: mongoose.model('Quiz', QuizSchema),
    QuizScore: mongoose.model('QuizScore', QuizScoreSchema)
};
