import os
import sys
import base64
import time
import cv2
import numpy as np
from datetime import datetime
from typing import List, Optional, Dict, Any

from fastapi import FastAPI, HTTPException, Body, Query, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

import database
from face_engine import face_engine

from contextlib import asynccontextmanager

@asynccontextmanager
async def lifespan(app: FastAPI):
    print("Initializing Database...")
    database.init_db()
    print("Initializing Face Engine (YuNet + SFace)...")
    try:
        face_engine.initialize()
    except Exception as e:
        print(f"Warning: Model download or initialization deferred until first request: {e}")
    yield

app = FastAPI(
    title="BioVision Face Recognition & Student Registration API",
    description="Backend API powered by OpenCV YuNet Face Detection and SFace Face Recognition",
    version="1.0.0",
    lifespan=lifespan
)

# Enable CORS for local Vite dev server and production clients
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOADS_DIR = os.path.join(BASE_DIR, "uploads")
os.makedirs(UPLOADS_DIR, exist_ok=True)

# Mount static uploads directory for student photos
app.mount("/uploads", StaticFiles(directory=UPLOADS_DIR), name="uploads")

# Pydantic Schemas
class StudentRegisterPayload(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    reg_no: str = Field(..., min_length=2, max_length=50)
    department: str = Field(..., min_length=2, max_length=100)
    degree: str = Field(..., min_length=2, max_length=100)
    semester: str = Field(..., min_length=1, max_length=20)
    section: str = Field(..., min_length=1, max_length=20)
    consent: bool = Field(True, description="Biometric enrollment consent")
    images: List[str] = Field(..., min_items=1, description="List of base64 data URLs for face enrollment")
    poses: Optional[List[str]] = Field(default=[], description="Pose labels for captured images")

class StudentUpdatePayload(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    reg_no: str = Field(..., min_length=2, max_length=50)
    department: str = Field(..., min_length=2, max_length=100)
    degree: str = Field(..., min_length=2, max_length=100)
    semester: str = Field(..., min_length=1, max_length=20)
    section: str = Field(..., min_length=1, max_length=20)

class RecognizePayload(BaseModel):
    image: str = Field(..., description="Base64 encoded frame image")
    threshold: Optional[float] = Field(None, description="Optional custom cosine similarity threshold")

class DetectPayload(BaseModel):
    image: str = Field(..., description="Base64 encoded frame for live face quality inspection")

class ConfigUpdatePayload(BaseModel):
    score_threshold: Optional[float] = Field(None, ge=0.1, le=0.99)
    cosine_threshold: Optional[float] = Field(None, ge=0.1, le=0.99)

def decode_base64_image(data_url: str) -> np.ndarray:
    """Decodes a base64 Data URL (e.g., 'data:image/jpeg;base64,...') into an OpenCV BGR ndarray."""
    try:
        if "," in data_url:
            _, encoded = data_url.split(",", 1)
        else:
            encoded = data_url
        img_bytes = base64.b64decode(encoded)
        np_arr = np.frombuffer(img_bytes, np.uint8)
        img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
        if img is None:
            raise ValueError("Failed to decode image data.")
        return img
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid image format: {str(e)}")

# Recognition debounce cache: prevents spamming the SQLite log table multiple times a second for the same face
_last_log_times: Dict[str, float] = {}

def debounce_recognition_log(label: str, student_id: Optional[int], reg_no: Optional[str], similarity: float, confidence: float, status: str, interval: float = 3.0):
    now = time.time()
    key = f"{label}_{status}"
    last_time = _last_log_times.get(key, 0.0)
    if now - last_time >= interval:
        _last_log_times[key] = now
        database.log_recognition_event(student_id, label, reg_no, similarity, confidence, status)



@app.get("/api/health")
def health_check():
    stats = database.get_stats()
    return {
        "status": "online",
        "engine_ready": face_engine.initialized,
        "models": {
            "detector": "YuNet (face_detection_yunet_2023mar.onnx)",
            "recognizer": "SFace (face_recognition_sface_2021dec.onnx)"
        },
        "registered_students": stats["total_students"],
        "gallery_embeddings": len(face_engine.gallery),
        "timestamp": datetime.now().isoformat()
    }

@app.get("/api/stats")
def get_system_stats():
    return database.get_stats()

@app.get("/api/config")
def get_config():
    return {
        "score_threshold": face_engine.score_threshold,
        "cosine_threshold": face_engine.cosine_threshold,
        "detector_model": "OpenCV YuNet 2023Mar",
        "recognizer_model": "OpenCV SFace 2021Dec",
        "embedding_dimensions": 128
    }

@app.post("/api/config")
def update_config(payload: ConfigUpdatePayload):
    if payload.score_threshold is not None:
        face_engine.score_threshold = payload.score_threshold
    if payload.cosine_threshold is not None:
        face_engine.cosine_threshold = payload.cosine_threshold
    return {
        "message": "Configuration updated successfully",
        "score_threshold": face_engine.score_threshold,
        "cosine_threshold": face_engine.cosine_threshold
    }

@app.post("/api/detect")
def detect_faces_endpoint(payload: DetectPayload):
    """
    Lightweight endpoint for registration preview.
    Returns detected faces, landmarks, and position quality flags (e.g. centered, size).
    """
    img = decode_base64_image(payload.image)
    h, w, _ = img.shape
    faces = face_engine.detect_faces(img)
    
    detected = []
    for face_row in faces:
        bbox = face_row[0:4]
        det_score = float(face_row[14])
        x, y, bw, bh = int(bbox[0]), int(bbox[1]), int(bbox[2]), int(bbox[3])
        
        # Quality check: is face reasonably centered and sized?
        face_center_x = x + bw / 2
        face_center_y = y + bh / 2
        is_centered = (0.25 * w < face_center_x < 0.75 * w) and (0.20 * h < face_center_y < 0.80 * h)
        is_good_size = (bw >= 80 and bh >= 80)
        
        detected.append({
            "bbox": [x, y, bw, bh],
            "score": round(det_score, 3),
            "is_centered": is_centered,
            "is_good_size": is_good_size,
            "quality_pass": is_centered and is_good_size and (det_score >= 0.70)
        })
        
    return {
        "count": len(detected),
        "faces": detected,
        "frame_size": [w, h]
    }

@app.post("/api/students/register", status_code=status.HTTP_201_CREATED)
def register_student(payload: StudentRegisterPayload):
    if not payload.consent:
        raise HTTPException(
            status_code=400,
            detail="Biometric consent is mandatory before registering facial templates."
        )

    # Check for duplicate registration number
    existing = database.get_all_students(search=payload.reg_no)
    for s in existing:
        if s["reg_no"].lower() == payload.reg_no.strip().lower():
            raise HTTPException(
                status_code=409,
                detail=f"Student with Registration Number '{payload.reg_no}' already exists."
            )

    student_folder = os.path.join(UPLOADS_DIR, "students", payload.reg_no.replace("/", "_").replace("\\", "_"))
    os.makedirs(student_folder, exist_ok=True)

    extracted_embeddings = []
    primary_photo_url = None

    for idx, img_b64 in enumerate(payload.images):
        img_bgr = decode_base64_image(img_b64)
        faces = face_engine.detect_faces(img_bgr)
        
        if len(faces) == 0:
            raise HTTPException(
                status_code=400,
                detail=f"No face detected in sample #{idx+1}. Please ensure your face is clearly visible and well-lit."
            )
            
        if len(faces) > 1:
            raise HTTPException(
                status_code=400,
                detail=f"Multiple faces detected in sample #{idx+1}. Please ensure only the student is in frame."
            )

        face_row = faces[0]
        embedding = face_engine.extract_embedding(img_bgr, face_row)
        
        filename = f"sample_{idx+1}_{int(time.time()*1000)}.jpg"
        file_path = os.path.join(student_folder, filename)
        cv2.imwrite(file_path, img_bgr)
        
        rel_url = f"/uploads/students/{os.path.basename(student_folder)}/{filename}"
        if primary_photo_url is None:
            primary_photo_url = rel_url
            
        pose_label = payload.poses[idx] if (payload.poses and idx < len(payload.poses)) else f"sample_{idx+1}"
        extracted_embeddings.append({
            "embedding": embedding,
            "image_path": rel_url,
            "pose_label": pose_label
        })

    # Save to SQLite
    student_id = database.create_student(
        name=payload.name,
        reg_no=payload.reg_no,
        department=payload.department,
        degree=payload.degree,
        semester=payload.semester,
        section=payload.section,
        photo_url=primary_photo_url,
        consent_given=payload.consent
    )

    database.add_embeddings(student_id, extracted_embeddings)
    
    # Refresh live memory gallery
    face_engine.refresh_gallery()

    return {
        "success": True,
        "message": f"Student '{payload.name}' registered successfully with {len(extracted_embeddings)} face samples.",
        "student_id": student_id,
        "photo_url": primary_photo_url,
        "samples_enrolled": len(extracted_embeddings)
    }

@app.get("/api/students")
def list_students(
    search: Optional[str] = None,
    department: Optional[str] = None
):
    search_val = search if isinstance(search, str) else None
    dept_val = department if isinstance(department, str) else None
    students = database.get_all_students(search=search_val, department=dept_val)
    return {"students": students, "total": len(students)}

@app.get("/api/students/{student_id}")
def get_student_details(student_id: int):
    student = database.get_student_by_id(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found.")
    return student

@app.put("/api/students/{student_id}")
def update_student_details(student_id: int, payload: StudentUpdatePayload):
    student = database.get_student_by_id(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found.")
        
    # Check registration number conflict with other students
    existing = database.get_all_students(search=payload.reg_no)
    for s in existing:
        if s["id"] != student_id and s["reg_no"].lower() == payload.reg_no.strip().lower():
            raise HTTPException(
                status_code=409,
                detail=f"Registration Number '{payload.reg_no}' is already used by another student."
            )

    success = database.update_student(
        student_id=student_id,
        name=payload.name,
        reg_no=payload.reg_no,
        department=payload.department,
        degree=payload.degree,
        semester=payload.semester,
        section=payload.section
    )
    
    if not success:
        raise HTTPException(status_code=500, detail="Failed to update student.")
        
    # Refresh live memory gallery
    face_engine.refresh_gallery()
    
    return {"success": True, "message": "Student updated successfully."}

@app.delete("/api/students/{student_id}")
def delete_student_record(student_id: int):
    student = database.get_student_by_id(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found.")
        
    success = database.delete_student(student_id)
    if not success:
        raise HTTPException(status_code=500, detail="Failed to delete student.")
        
    # Refresh live memory gallery
    face_engine.refresh_gallery()
    
    return {"success": True, "message": f"Student '{student['name']}' deleted successfully."}

@app.post("/api/recognize")
def recognize_faces(payload: RecognizePayload):
    """
    Main real-time recognition endpoint.
    Processes live frame, detects all faces simultaneously with YuNet,
    extracts SFace embeddings, matches against gallery, and returns bounding boxes + student details.
    """
    img_bgr = decode_base64_image(payload.image)
    results = face_engine.process_and_recognize_frame(img_bgr, custom_threshold=payload.threshold)
    
    # Asynchronously log recognitions
    for face in results:
        if face["is_recognized"]:
            std = face["student"]
            debounce_recognition_log(
                label=std["name"],
                student_id=std["id"],
                reg_no=std["reg_no"],
                similarity=face["similarity"],
                confidence=face["confidence_pct"],
                status="RECOGNIZED"
            )
        else:
            debounce_recognition_log(
                label="UNKNOWN",
                student_id=None,
                reg_no=None,
                similarity=face["similarity"],
                confidence=face["confidence_pct"],
                status="UNKNOWN"
            )
            
    return {
        "face_count": len(results),
        "faces": results,
        "timestamp": datetime.now().isoformat()
    }

@app.get("/api/logs")
def get_recognition_logs(limit: int = 50):
    limit_val = limit if isinstance(limit, int) else 50
    logs = database.get_recent_logs(limit=limit_val)
    return {"logs": logs, "total": len(logs)}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
