import os
import sys
import numpy as np
import cv2
import json

# Add backend directory to sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import database
from face_engine import face_engine

def run_tests():
    print("=== 1. Testing Database Initialization ===")
    database.init_db()
    stats = database.get_stats()
    print("Initial DB Stats:", stats)

    print("\n=== 2. Testing Face Engine Initialization ===")
    face_engine.initialize()
    print("Engine initialized:", face_engine.initialized)
    print("Score threshold:", face_engine.score_threshold)
    print("Cosine threshold:", face_engine.cosine_threshold)

    print("\n=== 3. Testing Student Database CRUD Operations ===")
    # Insert test student
    test_reg = "2024-TEST-001"
    
    # Clean if exists
    existing = database.get_all_students(search=test_reg)
    for s in existing:
        if s["reg_no"] == test_reg:
            database.delete_student(s["id"])
            
    std_id = database.create_student(
        name="John Test Doe",
        reg_no=test_reg,
        department="Computer Science",
        degree="BS Computer Science",
        semester="4th",
        section="B",
        photo_url="/uploads/test.jpg",
        consent_given=True
    )
    print(f"Created student ID: {std_id}")
    
    # Create fake 128-D embedding
    dummy_feat_1 = np.random.randn(128).astype(np.float32)
    dummy_feat_1 /= np.linalg.norm(dummy_feat_1)
    
    database.add_embeddings(std_id, [{
        "embedding": dummy_feat_1,
        "image_path": "/uploads/test_sample_1.jpg",
        "pose_label": "front"
    }])
    
    student = database.get_student_by_id(std_id)
    assert student is not None, "Failed to fetch student by ID"
    assert student["name"] == "John Test Doe"
    assert student["sample_count"] == 1
    print("Student fetched successfully:", student["name"], f"({student['sample_count']} samples)")

    # Test gallery refresh
    face_engine.refresh_gallery()
    assert len(face_engine.gallery) >= 1, "Gallery should contain at least 1 embedding"
    print("Gallery loaded with entries:", len(face_engine.gallery))

    # Test Similarity calculations
    sim_self = face_engine.calculate_similarity(dummy_feat_1, dummy_feat_1)
    print(f"Self-similarity (should be ~1.0): {sim_self:.4f}")
    assert abs(sim_self - 1.0) < 1e-4, "Self-similarity must be 1.0"

    dummy_feat_2 = np.random.randn(128).astype(np.float32)
    dummy_feat_2 /= np.linalg.norm(dummy_feat_2)
    sim_other = face_engine.calculate_similarity(dummy_feat_1, dummy_feat_2)
    print(f"Random other similarity: {sim_other:.4f}")

    # Clean up test student
    database.delete_student(std_id)
    face_engine.refresh_gallery()
    print("Test student cleaned up.")

    print("\n=== ALL TESTS PASSED! ===")

if __name__ == "__main__":
    run_tests()
