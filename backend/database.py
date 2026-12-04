import sqlite3
import os
import json
import numpy as np
from datetime import datetime
from typing import List, Dict, Any, Optional

DB_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(DB_DIR, "data", "bio_attendance.db")
os.makedirs(os.path.join(DB_DIR, "data"), exist_ok=True)
os.makedirs(os.path.join(DB_DIR, "uploads"), exist_ok=True)

def get_connection():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_connection()
    cursor = conn.cursor()
    
    # Students table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS students (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        reg_no TEXT NOT NULL UNIQUE COLLATE NOCASE,
        department TEXT NOT NULL,
        degree TEXT NOT NULL,
        semester TEXT NOT NULL,
        section TEXT NOT NULL,
        photo_url TEXT,
        consent_given INTEGER DEFAULT 1,
        consent_timestamp TEXT,
        created_at TEXT,
        updated_at TEXT
    );
    """)

    # Face embeddings table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS face_embeddings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER NOT NULL,
        embedding_blob BLOB NOT NULL,
        image_path TEXT,
        pose_label TEXT,
        created_at TEXT,
        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );
    """)

    # Recognition logs
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS recognition_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER,
        student_name TEXT,
        reg_no TEXT,
        similarity REAL,
        confidence REAL,
        status TEXT,
        timestamp TEXT
    );
    """)

    conn.commit()
    conn.close()

# Auto-initialize DB on module import
init_db()

# Helper conversion between numpy array and BLOB
def embedding_to_blob(arr: np.ndarray) -> bytes:
    # Ensure float32 1D array
    flat = np.ascontiguousarray(arr, dtype=np.float32).flatten()
    return flat.tobytes()

def blob_to_embedding(blob: bytes) -> np.ndarray:
    return np.frombuffer(blob, dtype=np.float32)

def create_student(
    name: str,
    reg_no: str,
    department: str,
    degree: str,
    semester: str,
    section: str,
    photo_url: str,
    consent_given: bool = True
) -> int:
    now = datetime.now().isoformat()
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute("""
        INSERT INTO students (
            name, reg_no, department, degree, semester, section,
            photo_url, consent_given, consent_timestamp, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        name.strip(),
        reg_no.strip(),
        department.strip(),
        degree.strip(),
        semester.strip(),
        section.strip(),
        photo_url,
        1 if consent_given else 0,
        now,
        now,
        now
    ))
    student_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return student_id

def add_embeddings(student_id: int, embeddings: List[Dict[str, Any]]):
    now = datetime.now().isoformat()
    conn = get_connection()
    cursor = conn.cursor()
    
    for item in embeddings:
        emb_arr = item["embedding"]
        blob = embedding_to_blob(emb_arr)
        image_path = item.get("image_path", "")
        pose_label = item.get("pose_label", "front")
        
        cursor.execute("""
            INSERT INTO face_embeddings (
                student_id, embedding_blob, image_path, pose_label, created_at
            ) VALUES (?, ?, ?, ?, ?)
        """, (student_id, blob, image_path, pose_label, now))
        
    conn.commit()
    conn.close()

def get_all_students(search: Optional[str] = None, department: Optional[str] = None) -> List[Dict[str, Any]]:
    conn = get_connection()
    cursor = conn.cursor()
    
    query = """
        SELECT s.*, COUNT(e.id) as sample_count
        FROM students s
        LEFT JOIN face_embeddings e ON s.id = e.student_id
        WHERE 1=1
    """
    params = []
    
    if search and isinstance(search, str) and search.strip():
        search_pattern = f"%{search.strip()}%"
        query += " AND (s.name LIKE ? OR s.reg_no LIKE ? OR s.department LIKE ?)"
        params.extend([search_pattern, search_pattern, search_pattern])
        
    if department and isinstance(department, str) and department != "All":
        query += " AND s.department = ?"
        params.append(department)
        
    query += " GROUP BY s.id ORDER BY s.created_at DESC"
    
    cursor.execute(query, params)
    rows = cursor.fetchall()
    students = [dict(r) for r in rows]
    conn.close()
    return students

def get_student_by_id(student_id: int) -> Optional[Dict[str, Any]]:
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute("SELECT * FROM students WHERE id = ?", (student_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        return None
        
    student = dict(row)
    
    # Also fetch embeddings & samples
    cursor.execute("""
        SELECT id, image_path, pose_label, created_at
        FROM face_embeddings
        WHERE student_id = ?
        ORDER BY id ASC
    """, (student_id,))
    samples = [dict(r) for r in cursor.fetchall()]
    student["face_samples"] = samples
    student["sample_count"] = len(samples)
    
    conn.close()
    return student

def update_student(
    student_id: int,
    name: str,
    reg_no: str,
    department: str,
    degree: str,
    semester: str,
    section: str
) -> bool:
    now = datetime.now().isoformat()
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute("""
        UPDATE students
        SET name = ?, reg_no = ?, department = ?, degree = ?, semester = ?, section = ?, updated_at = ?
        WHERE id = ?
    """, (
        name.strip(),
        reg_no.strip(),
        department.strip(),
        degree.strip(),
        semester.strip(),
        section.strip(),
        now,
        student_id
    ))
    affected = cursor.rowcount
    conn.commit()
    conn.close()
    return affected > 0

def delete_student(student_id: int) -> bool:
    conn = get_connection()
    cursor = conn.cursor()
    
    # Retrieve image paths to remove files from disk
    cursor.execute("SELECT photo_url FROM students WHERE id = ?", (student_id,))
    s_row = cursor.fetchone()
    if s_row and s_row["photo_url"]:
        photo_rel = s_row["photo_url"].lstrip("/")
        full_p = os.path.join(DB_DIR, photo_rel)
        if os.path.exists(full_p):
            try:
                os.remove(full_p)
            except Exception:
                pass

    cursor.execute("SELECT image_path FROM face_embeddings WHERE student_id = ?", (student_id,))
    for row in cursor.fetchall():
        if row["image_path"]:
            rel = row["image_path"].lstrip("/")
            full_p = os.path.join(DB_DIR, rel)
            if os.path.exists(full_p):
                try:
                    os.remove(full_p)
                except Exception:
                    pass

    cursor.execute("DELETE FROM students WHERE id = ?", (student_id,))
    affected = cursor.rowcount
    conn.commit()
    conn.close()
    return affected > 0

def load_face_database() -> List[Dict[str, Any]]:
    """Loads all face embeddings paired with student metadata for fast in-memory similarity matching."""
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute("""
        SELECT 
            s.id as student_id,
            s.name,
            s.reg_no,
            s.department,
            s.degree,
            s.semester,
            s.section,
            s.photo_url,
            e.id as embedding_id,
            e.embedding_blob
        FROM face_embeddings e
        JOIN students s ON e.student_id = s.id
    """)
    rows = cursor.fetchall()
    
    db_entries = []
    for r in rows:
        emb_arr = blob_to_embedding(r["embedding_blob"])
        db_entries.append({
            "student_id": r["student_id"],
            "name": r["name"],
            "reg_no": r["reg_no"],
            "department": r["department"],
            "degree": r["degree"],
            "semester": r["semester"],
            "section": r["section"],
            "photo_url": r["photo_url"],
            "embedding": emb_arr
        })
        
    conn.close()
    return db_entries

def log_recognition_event(
    student_id: Optional[int],
    student_name: str,
    reg_no: Optional[str],
    similarity: float,
    confidence: float,
    status: str
):
    now = datetime.now().isoformat()
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO recognition_logs (
            student_id, student_name, reg_no, similarity, confidence, status, timestamp
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (
        student_id,
        student_name,
        reg_no,
        float(similarity),
        float(confidence),
        status,
        now
    ))
    conn.commit()
    conn.close()

def get_recent_logs(limit: int = 50) -> List[Dict[str, Any]]:
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT l.*, s.department, s.photo_url
        FROM recognition_logs l
        LEFT JOIN students s ON l.student_id = s.id
        ORDER BY l.id DESC
        LIMIT ?
    """, (limit,))
    rows = cursor.fetchall()
    logs = [dict(r) for r in rows]
    conn.close()
    return logs

def get_stats() -> Dict[str, Any]:
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute("SELECT COUNT(*) as count FROM students")
    total_students = cursor.fetchone()["count"]
    
    cursor.execute("SELECT COUNT(*) as count FROM face_embeddings")
    total_embeddings = cursor.fetchone()["count"]
    
    today_date = datetime.now().strftime("%Y-%m-%d")
    cursor.execute("SELECT COUNT(*) as count FROM recognition_logs WHERE timestamp LIKE ?", (f"{today_date}%",))
    recognitions_today = cursor.fetchone()["count"]
    
    cursor.execute("""
        SELECT department, COUNT(*) as count
        FROM students
        GROUP BY department
    """)
    dept_distribution = {r["department"]: r["count"] for r in cursor.fetchall()}
    
    conn.close()
    return {
        "total_students": total_students,
        "total_embeddings": total_embeddings,
        "recognitions_today": recognitions_today,
        "dept_distribution": dept_distribution
    }
