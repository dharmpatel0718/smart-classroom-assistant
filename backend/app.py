# SMART CLASSROOM ASSISTANT - PYTHON FLASK API SERVER (backend/app.py)
# ==========================================================================
# Provides CORS-enabled REST API endpoints for classroom management.
# Integrates database client connections or in-memory lists fallback.

import os
from flask import Flask, request, jsonify
from flask_cors import CORS
from bson import ObjectId
from datetime import datetime
import database as db_module

app = Flask(__name__)
CORS(app) # Allow Cross-Origin Requests from React frontend (port 5173)

# Helper function to serialize MongoDB bson ObjectIds and maps to standard json formats
def serialize_doc(doc):
    if not doc:
        return None
    serialized = {}
    for key, value in doc.items():
        if key == '_id':
            serialized['id'] = str(value)
        elif isinstance(value, ObjectId):
            serialized[key] = str(value)
        elif isinstance(value, dict):
            serialized[key] = serialize_doc(value)
        elif isinstance(value, list):
            serialized[key] = [serialize_doc(item) if isinstance(item, dict) else str(item) if isinstance(item, ObjectId) else item for item in value]
        else:
            serialized[key] = value
    return serialized

def serialize_list(doc_list):
    return [serialize_doc(doc) for doc in doc_list]


# ==========================================
# 1. AUTHENTICATION ROUTING
# ==========================================

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.json
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')
    role = data.get('role', '')

    if db_module.is_db_online:
        user = db_module.db["users"].find_one({"email": email, "role": role})
        if user and user.get("password") == password:
            return jsonify(serialize_doc(user))
    else:
        # Fallback
        user = next((u for u in db_module.memory_db["users"] if u["email"] == email and u["role"] == role), None)
        if user and user["password"] == password:
            return jsonify(user)
            
    return jsonify({"error": "Invalid email, password, or role selection."}), 401


@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.json
    name = data.get('name', '').strip()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')
    role = data.get('role', '')
    mobile = data.get('mobile', '').strip()
    profile_pic = data.get('profilePic', '')

    roll_no = f"CS23-{import_random_roll()}" if role == 'student' else ""

    if db_module.is_db_online:
        exists = db_module.db["users"].find_one({"email": email})
        if exists:
            return jsonify({"error": "Email already exists"}), 400
        
        new_user = {
            "name": name,
            "email": email,
            "password": password,
            "role": role,
            "rollNo": roll_no,
            "mobile": mobile,
            "bio": "",
            "notifications": {"email": True, "sms": False},
            "profilePic": profile_pic
        }
        res = db_module.db["users"].insert_one(new_user)
        new_user["_id"] = res.inserted_id
        return jsonify(serialize_doc(new_user))
    else:
        # Fallback
        if any(u["email"] == email for u in db_module.memory_db["users"]):
            return jsonify({"error": "Email already exists"}), 400
        
        new_user = {
            "id": f"u-{int(datetime.now().timestamp() * 1000)}",
            "name": name,
            "email": email, 
            "password": password,
            "role": role,
            "rollNo": roll_no,
            "mobile": mobile,
            "bio": "",
            "notifications": {"email": True, "sms": False},
            "profilePic": profile_pic
        }
        db_module.memory_db["users"].append(new_user)
        return jsonify(new_user)

def import_random_roll():
    import random
    return random.randint(100, 999)


@app.route('/api/auth/users', methods=['GET'])
def get_users():
    if db_module.is_db_online:
        users = list(db_module.db["users"].find({"role": "student"}))
        return jsonify(serialize_list(users))
    else:
        students = [u for u in db_module.memory_db["users"] if u["role"] == "student"]
        return jsonify(students)


@app.route('/api/auth/update-profile', methods=['POST'])
def update_profile():
    data = request.json
    user_id = data.get('userId')
    mobile = data.get('mobile', '').strip()
    bio = data.get('bio', '').strip()
    notifications = data.get('notifications', {})
    profile_pic = data.get('profilePic')

    if db_module.is_db_online:
        update_fields = {"mobile": mobile, "bio": bio, "notifications": notifications}
        if profile_pic is not None:
            update_fields["profilePic"] = profile_pic
        db_module.db["users"].update_one(
            {"_id": ObjectId(user_id)},
            {"$set": update_fields}
        )
        user = db_module.db["users"].find_one({"_id": ObjectId(user_id)})
        if user:
            return jsonify(serialize_doc(user))
    else:
        user = next((u for u in db_module.memory_db["users"] if u["id"] == user_id), None)
        if user:
            user["mobile"] = mobile
            user["bio"] = bio
            user["notifications"] = notifications
            if profile_pic is not None:
                user["profilePic"] = profile_pic
            return jsonify(user)

    return jsonify({"error": "User not found"}), 404


@app.route('/api/auth/change-password', methods=['POST'])
def change_password():
    data = request.json
    user_id = data.get('userId')
    old_password = data.get('oldPassword')
    new_password = data.get('newPassword')

    if db_module.is_db_online:
        user = db_module.db["users"].find_one({"_id": ObjectId(user_id)})
        if not user or user.get("password") != old_password:
            return jsonify({"error": "Incorrect old password."}), 400
        
        db_module.db["users"].update_one(
            {"_id": ObjectId(user_id)},
            {"$set": {"password": new_password}}
        )
        user = db_module.db["users"].find_one({"_id": ObjectId(user_id)})
        return jsonify(serialize_doc(user))
    else:
        user = next((u for u in db_module.memory_db["users"] if u["id"] == user_id), None)
        if not user or user.get("password") != old_password:
            return jsonify({"error": "Incorrect old password."}), 400
        
        user["password"] = new_password
        return jsonify(user)





# ==========================================
# 3. NOTES ROUTING
# ==========================================

@app.route('/api/notes', methods=['GET'])
def get_notes():
    user_id = request.args.get('userId')
    role = request.args.get('role')

    if db_module.is_db_online:
        notes = list(db_module.db["notes"].find().sort("_id", -1))
        serialized = serialize_list(notes)
    else:
        serialized = list(reversed(db_module.memory_db["notes"]))
    
    # Apply privacy filter: if a note is private, only the uploader can see it.
    filtered_notes = []
    for note in serialized:
        is_private = note.get('isPrivate', False)
        uploader_id = note.get('uploaderId')
        # If it is private, only return if the user matches uploader
        if is_private:
            if user_id and str(uploader_id) == str(user_id):
                filtered_notes.append(note)
        else:
            filtered_notes.append(note)
            
    return jsonify(filtered_notes)


@app.route('/api/notes', methods=['POST'])
def add_note():
    data = request.json
    title = data.get('title')
    subject_id = data.get('subjectId')
    subject_name = data.get('subjectName')
    content = data.get('content')
    summary = data.get('summary')
    uploaded_by = data.get('uploadedBy')
    uploader_id = data.get('uploaderId')
    user_role = data.get('role', 'student')
    
    # Students' notes are private by default
    is_private = data.get('isPrivate', (user_role == 'student'))
    date_str = datetime.now().strftime("%Y-%m-%d")

    new_note = {
        "title": title,
        "subjectId": ObjectId(subject_id) if db_module.is_db_online else subject_id,
        "subjectName": subject_name,
        "content": content,
        "summary": summary,
        "uploadedBy": uploaded_by,
        "uploaderId": ObjectId(uploader_id) if (db_module.is_db_online and uploader_id) else uploader_id,
        "isPrivate": is_private,
        "date": date_str
    }

    if db_module.is_db_online:
        res = db_module.db["notes"].insert_one(new_note)
        new_note["_id"] = res.inserted_id
        return jsonify(serialize_doc(new_note))
    else:
        new_note["id"] = f"note-{int(datetime.now().timestamp() * 1000)}"
        db_module.memory_db["notes"].append(new_note)
        return jsonify(new_note)


@app.route('/api/notes/<note_id>', methods=['DELETE'])
def delete_note(note_id):
    if db_module.is_db_online:
        db_module.db["notes"].delete_one({"_id": ObjectId(note_id)})
    else:
        db_module.memory_db["notes"] = [n for n in db_module.memory_db["notes"] if n["id"] != note_id]
    return jsonify({"success": True})


# ==========================================
# 4. ASSIGNMENT ROUTING
# ==========================================

@app.route('/api/assignments', methods=['GET'])     
def get_assignments():
    if db_module.is_db_online:
        asms = list(db_module.db["assignments"].find().sort("_id", -1))
        return jsonify(serialize_list(asms))
    else:
        return jsonify(list(reversed(db_module.memory_db["assignments"])))


@app.route('/api/assignments', methods=['POST'])
def add_assignment():
    data = request.json
    title = data.get('title')
    description = data.get('description')
    course_id = data.get('courseId')
    due_date = data.get('dueDate')
    max_points = data.get('maxPoints', 100)
    created_at = datetime.now().strftime("%Y-%m-%d")

    new_asm = {
        "title": title,
        "description": description,
        "courseId": ObjectId(course_id) if db_module.is_db_online else course_id,
        "dueDate": due_date,
        "maxPoints": max_points,
        "createdAt": created_at
    }

    if db_module.is_db_online:
        res = db_module.db["assignments"].insert_one(new_asm)
        new_asm["_id"] = res.inserted_id
        return jsonify(serialize_doc(new_asm))
    else:
        new_asm["id"] = f"asm-{int(datetime.now().timestamp() * 1000)}"
        db_module.memory_db["assignments"].append(new_asm)
        return jsonify(new_asm)


# ==========================================
# 5. SUBMISSIONS ROUTING
# ==========================================

@app.route('/api/submissions', methods=['GET'])
def get_submissions():
    user_id = request.args.get('userId')
    role = request.args.get('role', 'student')

    if db_module.is_db_online:
        subs = list(db_module.db["submissions"].find().sort("_id", -1))
        serialized = serialize_list(subs)
    else:
        serialized = list(reversed(db_module.memory_db["submissions"]))
        
    if role == 'student' and user_id:
        # Student: filter to only show their own submissions
        serialized = [s for s in serialized if str(s.get('studentId')) == str(user_id)]
        
    return jsonify(serialized)


@app.route('/api/submissions', methods=['POST'])
def add_submission():
    data = request.json
    asm_id = data.get('assignmentId')
    student_id = data.get('studentId')
    student_name = data.get('studentName')
    content = data.get('content')
    date_str = datetime.now().strftime("%Y-%m-%d")

    new_sub = {
        "assignmentId": ObjectId(asm_id) if db_module.is_db_online else asm_id,
        "studentId": ObjectId(student_id) if db_module.is_db_online else student_id,
        "studentName": student_name,
        "content": content,
        "submittedDate": date_str,
        "graded": False,
        "grade": None,
        "feedback": None
    }

    if db_module.is_db_online:
        res = db_module.db["submissions"].insert_one(new_sub)
        new_sub["_id"] = res.inserted_id
        return jsonify(serialize_doc(new_sub))
    else:
        new_sub["id"] = f"sub-{int(datetime.now().timestamp() * 1000)}"
        db_module.memory_db["submissions"].append(new_sub)
        return jsonify(new_sub)


@app.route('/api/submissions/<sub_id>/grade', methods=['POST'])
def grade_submission(sub_id):
    data = request.json
    grade = data.get('grade')
    feedback = data.get('feedback')

    if db_module.is_db_online:
        db_module.db["submissions"].update_one(
            {"_id": ObjectId(sub_id)},
            {"$set": {"graded": True, "grade": grade, "feedback": feedback}}
        )
        sub = db_module.db["submissions"].find_one({"_id": ObjectId(sub_id)})
        return jsonify(serialize_doc(sub))
    else:
        # Fallback
        sub = next((s for s in db_module.memory_db["submissions"] if s["id"] == sub_id), None)
        if sub:
            sub["graded"] = True
            sub["grade"] = grade;
            sub["feedback"] = feedback
            return jsonify(sub)
        return jsonify({"error": "Submission not found"}), 404


# ==========================================
# 6. ATTENDANCE ROUTING
# ==========================================

@app.route('/api/attendance', methods=['GET'])
def get_attendance():
    if db_module.is_db_online:
        att = list(db_module.db["attendance"].find())
        return jsonify(serialize_list(att))
    else:
        return jsonify(db_module.memory_db["attendance"])


@app.route('/api/attendance', methods=['POST'])
def add_attendance():
    data = request.json
    date_str = data.get('date')
    course_id = data.get('courseId')
    students = data.get('students') # Dict key-value of student_id: present (boolean)

    # Attendance logs usually represent dates. We clean old ones on re-saves.
    if db_module.is_db_online:
        db_module.db["attendance"].delete_many({"date": date_str, "courseId": ObjectId(course_id)})
        new_att = {
            "date": date_str,
            "courseId": ObjectId(course_id),
            "students": students
        }
        db_module.db["attendance"].insert_one(new_att)
        return jsonify(serialize_doc(new_att))
    else:
        # Fallback
        db_module.memory_db["attendance"] = [r for r in db_module.memory_db["attendance"] if not (r["date"] == date_str and r["courseId"] == course_id)]
        new_att = {
            "date": date_str,
            "courseId": course_id,
            "students": students
        }
        db_module.memory_db["attendance"].append(new_att)
        return jsonify(new_att)


# ==========================================
# 7. QUIZZES ROUTING
# ==========================================

@app.route('/api/quizzes', methods=['GET'])
def get_quizzes():
    user_id = request.args.get('userId')

    if db_module.is_db_online:
        quizzes = list(db_module.db["quizzes"].find().sort("_id", -1))
        serialized = serialize_list(quizzes)
    else:
        serialized = list(reversed(db_module.memory_db["quizzes"]))

    # Apply privacy filter: if isPrivate is true, only return if the studentId matches the userId.
    filtered_quizzes = []
    for quiz in serialized:
        is_private = quiz.get('isPrivate', False)
        student_id = quiz.get('studentId')
        if is_private:
            if user_id and str(student_id) == str(user_id):
                filtered_quizzes.append(quiz)
        else:
            filtered_quizzes.append(quiz)

    return jsonify(filtered_quizzes)


@app.route('/api/quizzes', methods=['POST'])
def add_quiz():
    data = request.json
    note_id = data.get('noteId')
    title = data.get('title')
    subject_id = data.get('subjectId')
    questions = data.get('questions')
    is_private = data.get('isPrivate', False)
    student_id = data.get('studentId')

    new_quiz = {
        "noteId": ObjectId(note_id) if (db_module.is_db_online and note_id) else note_id,
        "title": title,
        "subjectId": ObjectId(subject_id) if (db_module.is_db_online and subject_id) else subject_id,
        "questions": questions,
        "isPrivate": is_private,
        "studentId": ObjectId(student_id) if (db_module.is_db_online and student_id) else student_id
    }

    if db_module.is_db_online:
        res = db_module.db["quizzes"].insert_one(new_quiz)
        new_quiz["_id"] = res.inserted_id
        return jsonify(serialize_doc(new_quiz))
    else:
        new_quiz["id"] = f"quiz-{int(datetime.now().timestamp() * 1000)}"
        db_module.memory_db["quizzes"].append(new_quiz)
        return jsonify(new_quiz)


@app.route('/api/quizzes/<quiz_id>', methods=['DELETE'])
def delete_quiz(quiz_id):
    if db_module.is_db_online:
        db_module.db["quizzes"].delete_one({"_id": ObjectId(quiz_id)})
    else:
        db_module.memory_db["quizzes"] = [q for q in db_module.memory_db["quizzes"] if q["id"] != quiz_id]
    return jsonify({"success": True})


# ==========================================
# 8. QUIZ SCORES ROUTING
# ==========================================

@app.route('/api/quiz-scores', methods=['GET'])
def get_quiz_scores():
    if db_module.is_db_online:
        scores = list(db_module.db["quiz_scores"].find())
        return jsonify(serialize_list(scores))
    else:
        return jsonify(db_module.memory_db["quiz_scores"])


@app.route('/api/quiz-scores', methods=['POST'])
def add_quiz_score():
    data = request.json
    student_id = data.get('studentId')
    quiz_id = data.get('quizId')
    score = data.get('score')
    total = data.get('total')
    percentage = data.get('percentage')
    date_str = datetime.now().strftime("%Y-%m-%d")

    new_score = {
        "studentId": ObjectId(student_id) if db_module.is_db_online else student_id,
        "quizId": ObjectId(quiz_id) if db_module.is_db_online else quiz_id,
        "score": score,
        "total": total,
        "percentage": percentage,
        "date": date_str
    }

    if db_module.is_db_online:
        db_module.db["quiz_scores"].insert_one(new_score)
        return jsonify(serialize_doc(new_score))
    else:
        db_module.memory_db["quiz_scores"].append(new_score)
        return jsonify(new_score)


# ==========================================
# 9. CLASSROOM GROUPS & BOARD WORK ROUTING
# ==========================================

@app.route('/api/groups', methods=['GET'])
def get_groups():
    user_id = request.args.get('userId')
    if not user_id:
        return jsonify([])

    if db_module.is_db_online:
        # User is teacher or student in studentIds
        user_oid = ObjectId(user_id)
        groups = list(db_module.db["groups"].find({
            "$or": [
                {"teacherId": user_oid},
                {"studentIds": user_oid}
            ]
        }))
        return jsonify(serialize_list(groups))
    else:
        # Fallback
        groups = [
            g for g in db_module.memory_db["groups"]
            if g["teacherId"] == user_id or user_id in g.get("studentIds", [])
        ]
        return jsonify(groups)


@app.route('/api/groups', methods=['POST'])
def create_group():
    data = request.json
    name = data.get('name')
    teacher_id = data.get('teacherId')
    
    # Generate 6-char random code
    import random, string
    code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))

    new_group = {
        "name": name,
        "code": code,
        "teacherId": ObjectId(teacher_id) if db_module.is_db_online else teacher_id,
        "studentIds": []
    }

    if db_module.is_db_online:
        res = db_module.db["groups"].insert_one(new_group)
        new_group["_id"] = res.inserted_id
        return jsonify(serialize_doc(new_group))
    else:
        new_group["id"] = f"group-{int(datetime.now().timestamp() * 1000)}"
        db_module.memory_db["groups"].append(new_group)
        return jsonify(new_group)


@app.route('/api/groups/join', methods=['POST'])
def join_group():
    data = request.json
    code = data.get('code', '').strip().upper()
    student_id = data.get('studentId')

    if db_module.is_db_online:
        group = db_module.db["groups"].find_one({"code": code})
        if not group:
            return jsonify({"error": "Class code not found."}), 404
        
        student_oid = ObjectId(student_id)
        if student_oid in group.get("studentIds", []):
            return jsonify(serialize_doc(group)) # Already joined
            
        db_module.db["groups"].update_one(
            {"_id": group["_id"]},
            {"$addToSet": {"studentIds": student_oid}}
        )
        updated = db_module.db["groups"].find_one({"_id": group["_id"]})
        return jsonify(serialize_doc(updated))
    else:
        # Fallback
        group = next((g for g in db_module.memory_db["groups"] if g["code"] == code), None)
        if not group:
            return jsonify({"error": "Class code not found."}), 404
        
        if student_id not in group["studentIds"]:
            group["studentIds"].append(student_id)
        return jsonify(group)


@app.route('/api/boardwork', methods=['POST'])
def add_boardwork():
    data = request.json
    title = data.get('title')
    file_url = data.get('fileUrl')
    group_id = data.get('groupId')
    uploaded_by = data.get('uploadedBy')
    date_str = datetime.now().strftime("%Y-%m-%d")

    new_bw = {
        "title": title,
        "fileUrl": file_url,
        "groupId": ObjectId(group_id) if db_module.is_db_online else group_id,
        "uploadedBy": uploaded_by,
        "uploadedAt": date_str
    }

    if db_module.is_db_online:
        res = db_module.db["board_work"].insert_one(new_bw)
        new_bw["_id"] = res.inserted_id
        return jsonify(serialize_doc(new_bw))
    else:
        new_bw["id"] = f"bw-{int(datetime.now().timestamp() * 1000)}"
        db_module.memory_db["board_work"].append(new_bw)
        return jsonify(new_bw)


@app.route('/api/boardwork/<group_id>', methods=['GET'])
def get_boardwork(group_id):
    if db_module.is_db_online:
        bws = list(db_module.db["board_work"].find({"groupId": ObjectId(group_id)}))
        return jsonify(serialize_list(bws))
    else:
        bws = [b for b in db_module.memory_db["board_work"] if str(b["groupId"]) == str(group_id)]
        return jsonify(bws)


if __name__ == '__main__':
    # Flask serves on port 5000 by default
    app.run(host='0.0.0.0', port=5000, debug=True)
