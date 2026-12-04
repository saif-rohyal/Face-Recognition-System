# 🎯 BioVision AI: Real-Time Student Registration & Face Recognition System

BioVision AI is an end-to-end institutional web application for student registration and real-time facial detection and identification. It combines a **React + Vite** frontend with a high-throughput **Python + FastAPI** backend, storing 128-dimensional biometric embeddings in **SQLite** and performing real-time inference using OpenCV's official deep learning models: **YuNet** (detection) and **SFace** (recognition).

---

## https://facerecognitionsystem-5r2i.vercel.app/

---
## 🌟 Key Features

### 1. 🎓 Student Registration & Biometric Enrollment
- Complete academic profile capture:
  - **Full Name**
  - **Registration / Roll Number** (unique constraint)
  - **Department** (Computer Science, Artificial Intelligence, Software Engineering, etc.)
  - **Degree Program** (BS AI, BS CS, MS AI, etc.)
  - **Semester** (1st to 8th)
  - **Section** (A, B, C, D, E)
- **Webcam Multi-Angle Face Capture**:
  - Live viewfinder with face alignment guide.
  - Guided multi-pose capture (Frontal Face, Slight Left, Slight Right, Natural Smile).
  - Thumbnail strip with instant retake and removal options.
- **Biometric Consent Enforcement**: Explicit data protection checkbox ensuring informed consent before computing and saving facial embeddings.

### 2. ⚡ Live Real-Time Face Recognition
- **Webcam Stream Controls**: Start and stop webcam feed anytime.
- **Multi-Face Detection with YuNet**: High-speed detection of multiple faces in a single frame.
- **Bounding Boxes & Facial Landmarks**:
  - 🟢 **Green Solid Boxes** + Student Name + Confidence % for recognized students.
  - 🟠 **Amber Dashed Boxes** + **"UNKNOWN"** tag for unregistered individuals.
  - 5-point facial landmarks (eyes, nose, mouth corners) rendered subtly in real time.
- **Real-Time Student Identification Card**: When a registered student is detected, an identification card displays:
  - Student Photo
  - Full Name
  - Registration Number
  - Department
  - Degree Program
  - Semester & Section
  - Recognition Confidence / Cosine Similarity Score

### 3. 📊 Dashboard & Student Management
- **Dashboard Metrics**: Total Enrolled Students, 128-D Biometric Vectors in Gallery, Recognitions Today, Department Distribution.
- **Live Recognition Activity Feed**: Real-time logging of verified matches and unknown face events.
- **Student Directory Table**:
  - Search by student name, roll number, or department.
  - Department filter dropdown.
  - **View Face Profile**: Modal showing all enrolled multi-angle face crops, date of enrollment, and consent status.
  - **Edit Student Record**: Update name, registration number, department, semester, section.
  - **Delete Record**: Safely purges student data, face photos, and 128-D embeddings from SQLite.

### 4. 🎛️ Biometric & AI Settings
- Configurable **Cosine Similarity Threshold** (default: `0.363` as per official OpenCV SFace specifications).
- Configurable **Detection Score Threshold** (default: `0.60`).
- Mirror Video toggle and Facial Landmarks toggle.

---

## 🏗️ Technology Stack

| Component | Technology | Description |
|---|---|---|
| **Frontend** | React 18 + Vite | Lightning-fast reactive interface, glassmorphism UI, Lucide icons, Tailwind CSS |
| **Backend** | Python 3 + FastAPI | Asynchronous REST API, CORS middleware, Static uploads mounting |
| **Face Detection** | OpenCV YuNet (`cv2.FaceDetectorYN`) | Ultra-lightweight (~230 KB) ONNX model designed for real-time edge face detection |
| **Face Recognition** | OpenCV SFace (`cv2.FaceRecognizerSF`) | ResNet-based ONNX model (~37 MB) extracting 128-D normalized Euclidean vectors |
| **Database** | SQLite3 | Relational registry storing student metadata, binary vector blobs, and event logs |
| **Biometric Store** | 128-D Float32 BLOBs | In-memory cached gallery with NumPy cosine dot-product vectorized matching |

---

## 📁 Project Structure

```
atd/
├── .venv/                         # Python virtual environment
├── backend/
│   ├── data/
│   │   └── bio_attendance.db      # SQLite institutional database
│   ├── models/
│   │   ├── face_detection_yunet_2023mar.onnx   # OpenCV YuNet model
│   │   └── face_recognition_sface_2021dec.onnx # OpenCV SFace model
│   ├── uploads/
│   │   └── students/              # Enrolled student face crops
│   ├── database.py                # SQLite schema, CRUD operations & vector BLOB cache
│   ├── face_engine.py             # OpenCV YuNet + SFace initialization & matching
│   ├── main.py                    # FastAPI application & API endpoints
│   ├── seed_demo.py               # Seed sample student record
│   └── test_pipeline.py           # Integration test suite
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard.jsx            # Overview analytics & live logs
│   │   │   ├── Navbar.jsx               # Header & AI status pills
│   │   │   ├── RealtimeRecognition.jsx  # Live webcam & bounding box canvas
│   │   │   ├── SettingsModal.jsx        # AI threshold sliders & health
│   │   │   ├── Sidebar.jsx              # Navigation sidebar
│   │   │   ├── StudentManagement.jsx    # Searchable directory & profile modals
│   │   │   └── StudentRegistration.jsx  # Multi-sample webcam enrollment
│   │   ├── App.jsx                      # Main application shell
│   │   ├── index.css                    # Tailwind directives & radar scan effect
│   │   └── main.jsx                     # React entrypoint
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── run_backend.bat                # Windows batch launcher for backend
├── run_frontend.bat               # Windows batch launcher for frontend
├── run_project.ps1                # PowerShell one-click launcher
└── README.md                      # Documentation
```

---

## 🚀 Quick Start Guide

### Prerequisites
- Python 3.10+ (Python 3.14 tested)
- Node.js 18+ (Node v24 tested)
- A connected webcam

---

### Step 1: Start the Backend (FastAPI)

Open a terminal or command prompt in the project root:

```bash
# Activate virtual environment
.\.venv\Scripts\activate

# Navigate to backend and run
cd backend
python main.py
```
> The FastAPI backend will start at: `http://127.0.0.1:8000`  
> Interactive OpenAPI documentation: `http://127.0.0.1:8000/docs`

---

### Step 2: Start the Frontend (React + Vite)

Open a second terminal or command prompt in the project root:

```bash
cd frontend
npm run dev
```

or Direct click on this 
https://facerecognitionsystem-5r2i.vercel.app/

> The React dashboard will start at: `http://localhost:5173`


---

## 🧪 Verifying with Integration Tests

Run the backend test suite:
```bash
.\.venv\Scripts\python.exe backend/test_pipeline.py
```
Expected output:
```
=== 1. Testing Database Initialization ===
=== 2. Testing Face Engine Initialization ===
FaceEngine initialized successfully with YuNet and SFace!
=== 3. Testing Student Database CRUD Operations ===
Self-similarity (should be ~1.0): 1.0000
Random other similarity: 0.0086
=== ALL TESTS PASSED! ===
```

---

## 🔒 Biometric Privacy & Security Design
- **128-D Euclidean Vectors**: Face images are aligned and converted into mathematical floating-point vectors.
- **Local Storage**: All facial representations and student information remain strictly on your local institution's SQLite database. No third-party cloud APIs are used.
- **Informed Consent**: Every registration requires explicit user consent acknowledgement with timestamp logging before processing facial embeddings.
