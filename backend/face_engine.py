import os
import urllib.request
import logging
import cv2
import numpy as np
from typing import List, Dict, Any, Optional, Tuple
from database import load_face_database

logger = logging.getLogger("face_engine")
logger.setLevel(logging.INFO)

MODELS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "models")
os.makedirs(MODELS_DIR, exist_ok=True)

YUNET_FILENAME = "face_detection_yunet_2023mar.onnx"
SFACE_FILENAME = "face_recognition_sface_2021dec.onnx"

YUNET_PATH = os.path.join(MODELS_DIR, YUNET_FILENAME)
SFACE_PATH = os.path.join(MODELS_DIR, SFACE_FILENAME)

# Official OpenCV Zoo URLs
YUNET_URLS = [
    f"https://github.com/opencv/opencv_zoo/raw/main/models/face_detection_yunet/{YUNET_FILENAME}",
    f"https://raw.githubusercontent.com/opencv/opencv_zoo/main/models/face_detection_yunet/{YUNET_FILENAME}"
]
SFACE_URLS = [
    f"https://github.com/opencv/opencv_zoo/raw/main/models/face_recognition_sface/{SFACE_FILENAME}",
    f"https://raw.githubusercontent.com/opencv/opencv_zoo/main/models/face_recognition_sface/{SFACE_FILENAME}"
]

def download_file(urls: List[str], target_path: str, min_size: int = 10000):
    if os.path.exists(target_path) and os.path.getsize(target_path) > min_size:
        return
        
    last_err = None
    for url in urls:
        try:
            print(f"Downloading model from {url} to {target_path}...")
            # Set user agent to avoid 403 on github raw/releases
            req = urllib.request.Request(
                url,
                headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}
            )
            with urllib.request.urlopen(req, timeout=30) as response, open(target_path, 'wb') as out_file:
                out_file.write(response.read())
            if os.path.getsize(target_path) > min_size:
                print(f"Successfully downloaded {os.path.basename(target_path)} ({os.path.getsize(target_path)} bytes)")
                return
        except Exception as e:
            print(f"Failed to download from {url}: {e}")
            last_err = e
            if os.path.exists(target_path):
                os.remove(target_path)
                
    if not (os.path.exists(target_path) and os.path.getsize(target_path) > min_size):
        raise RuntimeError(f"Could not download model {target_path}: {last_err}")

class FaceEngine:
    def __init__(self, score_threshold: float = 0.6, cosine_threshold: float = 0.363):
        self.score_threshold = score_threshold
        self.cosine_threshold = cosine_threshold
        self.detector = None
        self.recognizer = None
        self.gallery: List[Dict[str, Any]] = []
        self.initialized = False
        
    def initialize(self):
        """Ensures models are present and initializes OpenCV FaceDetectorYN and FaceRecognizerSF."""
        try:
            download_file(YUNET_URLS, YUNET_PATH, min_size=200000)
            download_file(SFACE_URLS, SFACE_PATH, min_size=1000000)
            
            # YuNet Detector initialization
            self.detector = cv2.FaceDetectorYN.create(
                model=YUNET_PATH,
                config="",
                input_size=(320, 320),
                score_threshold=self.score_threshold,
                nms_threshold=0.3,
                top_k=5000
            )
            
            # SFace Recognizer initialization
            self.recognizer = cv2.FaceRecognizerSF.create(
                model=SFACE_PATH,
                config=""
            )
            
            self.initialized = True
            print("FaceEngine initialized successfully with YuNet and SFace!")
            self.refresh_gallery()
        except Exception as e:
            print(f"FaceEngine initialization error: {e}")
            raise e

    def refresh_gallery(self):
        """Reloads all face embeddings and student information into memory for zero-latency matching."""
        entries = load_face_database()
        self.gallery = entries
        print(f"Face gallery loaded: {len(self.gallery)} embeddings registered.")

    def detect_faces(self, image_bgr: np.ndarray) -> np.ndarray:
        """Detects faces using YuNet in image_bgr. Returns Nx15 array or empty array."""
        if not self.initialized:
            self.initialize()
            
        h, w, _ = image_bgr.shape
        self.detector.setInputSize((w, h))
        self.detector.setScoreThreshold(self.score_threshold)
        
        _, faces = self.detector.detect(image_bgr)
        if faces is None:
            return np.empty((0, 15), dtype=np.float32)
        return faces

    def extract_embedding(self, image_bgr: np.ndarray, face_row: np.ndarray) -> np.ndarray:
        """Aligns and crops face using SFace recognizer, then extracts 128-D float32 embedding."""
        if not self.initialized:
            self.initialize()
            
        aligned_face = self.recognizer.alignCrop(image_bgr, face_row)
        feat = self.recognizer.feature(aligned_face) # 1x128 float32 array
        # Flatten and L2 normalize
        feat_flat = feat.flatten().astype(np.float32)
        norm = np.linalg.norm(feat_flat)
        if norm > 1e-6:
            feat_flat = feat_flat / norm
        return feat_flat

    def calculate_similarity(self, emb1: np.ndarray, emb2: np.ndarray) -> float:
        """Computes Cosine Similarity between two 128-D normalized embeddings (-1.0 to 1.0)."""
        dot = float(np.dot(emb1, emb2))
        return dot

    def similarity_to_confidence_percent(self, sim: float) -> float:
        """Maps cosine similarity into human-readable confidence percentage."""
        # For SFace, typical cosine range:
        # < 0.20 -> different person (< 30%)
        # 0.363 -> threshold (~60-70%)
        # 0.50 -> strong match (~85%)
        # > 0.70 -> near-identical (> 95%)
        if sim <= 0.15:
            pct = max(0.0, sim * 100)
        elif sim < self.cosine_threshold:
            # Map [0.15, threshold] to [15%, 55%]
            t = (sim - 0.15) / max(0.01, (self.cosine_threshold - 0.15))
            pct = 15.0 + t * 40.0
        else:
            # Map [threshold, 0.75] to [65%, 99.5%]
            t = (sim - self.cosine_threshold) / max(0.01, (0.75 - self.cosine_threshold))
            pct = 65.0 + min(1.0, t) * 34.5
        return round(float(pct), 1)

    def process_and_recognize_frame(
        self,
        image_bgr: np.ndarray,
        custom_threshold: Optional[float] = None
    ) -> List[Dict[str, Any]]:
        """
        Runs YuNet multi-face detection, SFace alignment & feature extraction,
        and gallery matching. Returns bounding boxes and identification metadata.
        """
        threshold = custom_threshold if custom_threshold is not None else self.cosine_threshold
        faces = self.detect_faces(image_bgr)
        results = []
        
        h_img, w_img, _ = image_bgr.shape
        
        for face_row in faces:
            bbox = face_row[0:4] # x, y, w, h
            landmarks = face_row[4:14].reshape((5, 2))
            det_score = float(face_row[14])
            
            # Boundary clamp
            x = max(0, int(bbox[0]))
            y = max(0, int(bbox[1]))
            w = min(w_img - x, int(bbox[2]))
            h = min(h_img - y, int(bbox[3]))
            
            # Skip invalid small boxes
            if w < 10 or h < 10:
                continue
                
            # Extract 128-D face embedding
            probe_emb = self.extract_embedding(image_bgr, face_row)
            
            # Match against gallery
            best_match = None
            best_sim = -1.0
            
            for item in self.gallery:
                sim = self.calculate_similarity(probe_emb, item["embedding"])
                if sim > best_sim:
                    best_sim = sim
                    best_match = item
                    
            is_match = (best_sim >= threshold) and (best_match is not None)
            conf_pct = self.similarity_to_confidence_percent(best_sim if is_match else max(0.0, best_sim))
            
            landmarks_list = [[int(pt[0]), int(pt[1])] for pt in landmarks]
            
            if is_match and best_match:
                results.append({
                    "bbox": [x, y, w, h],
                    "landmarks": landmarks_list,
                    "detection_confidence": round(det_score, 3),
                    "is_recognized": True,
                    "label": best_match["name"],
                    "similarity": round(float(best_sim), 4),
                    "confidence_pct": conf_pct,
                    "student": {
                        "id": best_match["student_id"],
                        "name": best_match["name"],
                        "reg_no": best_match["reg_no"],
                        "department": best_match["department"],
                        "degree": best_match["degree"],
                        "semester": best_match["semester"],
                        "section": best_match["section"],
                        "photo_url": best_match["photo_url"],
                    }
                })
            else:
                results.append({
                    "bbox": [x, y, w, h],
                    "landmarks": landmarks_list,
                    "detection_confidence": round(det_score, 3),
                    "is_recognized": False,
                    "label": "UNKNOWN",
                    "similarity": round(float(max(0.0, best_sim)), 4),
                    "confidence_pct": conf_pct if best_sim > 0.1 else 0.0,
                    "student": None
                })
                
        return results

# Singleton instance
face_engine = FaceEngine()
