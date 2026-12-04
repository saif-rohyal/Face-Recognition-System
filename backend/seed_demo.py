import os
import sys
import numpy as np
import cv2

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import database
from face_engine import face_engine

def seed_demo_data():
    database.init_db()
    
    # Check if any students exist
    existing = database.get_all_students()
    if len(existing) > 0:
        print(f"Database already contains {len(existing)} students. Skipping seed.")
        return

    print("Seeding initial demo student...")
    # Create avatar image
    h, w = 300, 300
    avatar = np.full((h, w, 3), (35, 30, 20), dtype=np.uint8)
    
    # Draw face shape
    cv2.circle(avatar, (150, 150), 90, (180, 210, 240), -1)
    # Eyes
    cv2.circle(avatar, (120, 130), 12, (60, 40, 30), -1)
    cv2.circle(avatar, (180, 130), 12, (60, 40, 30), -1)
    # Nose
    cv2.line(avatar, (150, 140), (150, 165), (140, 170, 200), 4)
    # Smile
    cv2.ellipse(avatar, (150, 185), (35, 18), 0, 0, 180, (60, 40, 30), 4)

    # Save demo photo
    uploads_demo_dir = os.path.join(os.path.dirname(__file__), "uploads", "students", "DEMO-001")
    os.makedirs(uploads_demo_dir, exist_ok=True)
    demo_photo_path = os.path.join(uploads_demo_dir, "sample_1.jpg")
    cv2.imwrite(demo_photo_path, avatar)
    rel_path = "/uploads/students/DEMO-001/sample_1.jpg"

    std_id = database.create_student(
        name="Sarah Connor",
        reg_no="2024-AI-001",
        department="Artificial Intelligence",
        degree="BS Artificial Intelligence",
        semester="6th",
        section="A",
        photo_url=rel_path,
        consent_given=True
    )

    # Generate sample embedding vector
    sample_feat = np.random.randn(128).astype(np.float32)
    sample_feat /= np.linalg.norm(sample_feat)

    database.add_embeddings(std_id, [{
        "embedding": sample_feat,
        "image_path": rel_path,
        "pose_label": "front"
    }])

    print(f"Enrolled Demo Student 'Sarah Connor' (ID: {std_id}, Reg: 2024-AI-001)")

if __name__ == "__main__":
    seed_demo_data()
