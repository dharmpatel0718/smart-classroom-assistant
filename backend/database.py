# SMART CLASSROOM ASSISTANT - PYTHON FLASK DATABASE CLIENT (backend/database.py)
# ==========================================================================
# Connects to MongoDB via PyMongo, seeds initial tables on first run,
# and implements a memory fallback in case MongoDB is offline.

import os
from pymongo import MongoClient
from bson import ObjectId
from dotenv import load_dotenv

load_dotenv()

# Read from Environment or fallback to local
MONGO_URI = os.getenv("MONGODB_URI", "mongodb://127.0.0.1:27017/smart-classroom")

db_client = None
db = None
is_db_online = False

# Memory storage database fallback in case local MongoDB service is offline
memory_db = {
    "users": [],
    "courses": [],
    "notes": [],
    "assignments": [],
    "submissions": [],
    "attendance": [],
    "quizzes": [],
    "quiz_scores": []
}

try:
    # Try connecting with short timeout so it doesn't hang
    # tlsAllowInvalidCertificates=True fixes SSL handshake errors on Python 3.14
    db_client = MongoClient(
        MONGO_URI,
        serverSelectionTimeoutMS=5000,
        tlsAllowInvalidCertificates=True
    )
    # Ping database to verify connection
    db_client.admin.command('ping')
    db = db_client.get_database("smart-classroom")
    is_db_online = True
    print("⚡ MongoDB Connected successfully in Flask Backend.")
except Exception as e:
    print("⚠️ MongoDB connection failed. Running in memory fallback mode.")
    print("Reason:", e)
    is_db_online = False

# Default Seed data
seed_users = [
    { "_id": ObjectId("60d5f1f77bcf86cd79943011"), "name": "Dr. Sarah Jenkins", "email": "sarah@school.edu", "role": "teacher", "password": "password123" },
    { "_id": ObjectId("60d5f1f77bcf86cd79943012"), "name": "Prof. Michael Stone", "email": "michael@school.edu", "role": "teacher", "password": "password123" },
    { "_id": ObjectId("60d5f1f77bcf86cd79943013"), "name": "Maharshi", "email": "maharshi@school.edu", "role": "student", "password": "password123", "rollNo": "CS23-001" },
    { "_id": ObjectId("60d5f1f77bcf86cd79943014"), "name": "Alex Smith", "email": "alex@school.edu", "role": "student", "password": "password123", "rollNo": "CS23-002" },
    { "_id": ObjectId("60d5f1f77bcf86cd79943015"), "name": "Emma Watson", "email": "emma@school.edu", "role": "student", "password": "password123", "rollNo": "CS23-003" },
    { "_id": ObjectId("60d5f1f77bcf86cd79943016"), "name": "Sophia Patel", "email": "sophia@school.edu", "role": "student", "password": "password123", "rollNo": "CS23-045" },
    { "_id": ObjectId("60d5f1f77bcf86cd79943017"), "name": "Ryan Reynolds", "email": "ryan@school.edu", "role": "student", "password": "password123", "rollNo": "CS23-056" }
]

seed_courses = [
    { "_id": ObjectId("60d5f1f77bcf86cd79943021"), "code": "CS101", "name": "Artificial Intelligence & ML", "teacherId": ObjectId("60d5f1f77bcf86cd79943011") },
    { "_id": ObjectId("60d5f1f77bcf86cd79943022"), "code": "CS102", "name": "Software Development Lifecycle", "teacherId": ObjectId("60d5f1f77bcf86cd79943012") },
    { "_id": ObjectId("60d5f1f77bcf86cd79943023"), "code": "CS103", "name": "Database Systems & Design", "teacherId": ObjectId("60d5f1f77bcf86cd79943011") }
]

seed_notes = [
    {
        "_id": ObjectId("60d5f1f77bcf86cd79943031"),
        "title": "Introduction to Artificial Intelligence",
        "subjectId": ObjectId("60d5f1f77bcf86cd79943021"),
        "subjectName": "Artificial Intelligence & ML",
        "content": "Artificial Intelligence (AI) refers to the simulation of human intelligence in machines that are programmed to think like humans and mimic their actions.\nA subset of AI is Machine Learning (ML), which refers to the concept that computer programs can automatically learn from and adapt to new data without being assisted by humans.",
        "summary": {
            "takeaways": ["AI simulates human intelligence in machines.", "Machine Learning is a subset where systems learn from data.", "Weak AI is task-specific, whereas Strong AI mimics general human reasoning."],
            "definitions": [
                { "term": "Artificial Intelligence", "meaning": "Simulation of human cognitive functions in machines." },
                { "term": "Machine Learning", "meaning": "A subset of AI that allows systems to automatically adapt and learn from data." }
            ]
        },
        "uploadedBy": "Dr. Sarah Jenkins",
        "date": "2026-06-10"
    }
]

seed_assignments = [
    {
        "_id": ObjectId("60d5f1f77bcf86cd79943041"),
        "title": "AI Terminology Research Paper",
        "description": "Write a brief 1-page paper comparing Strong AI and Weak AI, providing modern real-world examples of each.",
        "courseId": ObjectId("60d5f1f77bcf86cd79943021"),
        "dueDate": "2026-06-25",
        "maxPoints": 100,
        "createdAt": "2026-06-15"
    }
]

# Seeds MongoDB collections if online and empty
def seed_database():
    if not is_db_online:
        # Load seeds directly into RAM memory arrays
        # Ensure we remove all bson ObjectId instances from memory database to prevent json serialization crashes.
        
        memory_db["users"] = []
        for u in seed_users:
            item = {k: v for k, v in u.items() if k != "_id"}
            item["id"] = str(u["_id"])
            memory_db["users"].append(item)
            
        memory_db["courses"] = []
        for c in seed_courses:
            item = {k: v for k, v in c.items() if k not in ("_id", "teacherId")}
            item["id"] = str(c["_id"])
            item["teacherId"] = str(c["teacherId"])
            memory_db["courses"].append(item)
            
        memory_db["notes"] = []
        for n in seed_notes:
            item = {k: v for k, v in n.items() if k not in ("_id", "subjectId")}
            item["id"] = str(n["_id"])
            item["subjectId"] = str(n["subjectId"])
            memory_db["notes"].append(item)
            
        memory_db["assignments"] = []
        for a in seed_assignments:
            item = {k: v for k, v in a.items() if k not in ("_id", "courseId")}
            item["id"] = str(a["_id"])
            item["courseId"] = str(a["courseId"])
            memory_db["assignments"].append(item)
            
        print("🌱 Seeding fallback memory arrays completed.")
        return

    # Seed MongoDB collections
    if db["users"].count_documents({}) == 0:
        db["users"].insert_many(seed_users)
        db["courses"].insert_many(seed_courses)
        db["notes"].insert_many(seed_notes)
        db["assignments"].insert_many(seed_assignments)
        print("🌱 Seed data successfully injected into MongoDB.")
    else:
        print("📂 MongoDB collections already seeded.")

seed_database()
