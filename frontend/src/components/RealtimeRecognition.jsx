import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Camera, 
  VideoOff, 
  Scan, 
  UserCheck, 
  AlertCircle, 
  ShieldAlert, 
  Users, 
  Sparkles, 
  Sliders, 
  Maximize2,
  CheckCircle,
  HelpCircle,
  Clock,
  Zap,
  Activity
} from 'lucide-react';

export default function RealtimeRecognition({ stats, onNavigate }) {
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [fps, setFps] = useState(0);
  const [latencyMs, setLatencyMs] = useState(0);
  const [facesDetected, setFacesDetected] = useState([]);
  const [activeIdentifiedStudents, setActiveIdentifiedStudents] = useState([]);
  const [selectedStudentForModal, setSelectedStudentForModal] = useState(null);
  const [recognitionLogs, setRecognitionLogs] = useState([]);
  const [mirrorVideo, setMirrorVideo] = useState(false);

  // Settings
  const [threshold, setThreshold] = useState(0.363);
  const [showLandmarks, setShowLandmarks] = useState(true);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const captureCanvasRef = useRef(null);
  const streamRef = useRef(null);
  const animFrameIdRef = useRef(null);
  const lastFrameTimeRef = useRef(Date.now());
  const frameCountRef = useRef(0);
  const lastFpsCalcTimeRef = useRef(Date.now());

  // Start Camera
  const startCamera = async () => {
    try {
      setCameraError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user'
        },
        audio: false
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch (err) {
      console.error("Camera access error:", err);
      setCameraError("Webcam access denied or unavailable. Please grant camera permission to use live face recognition.");
      setCameraActive(false);
    }
  };

  // Stop Camera
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (animFrameIdRef.current) {
      cancelAnimationFrame(animFrameIdRef.current);
    }
    setCameraActive(false);
    setFacesDetected([]);
    setActiveIdentifiedStudents([]);
    // Clear canvas
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  };

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, []);

  // Frame processing loop
  const processFrame = useCallback(async () => {
    if (!videoRef.current || !cameraActive || isProcessing) {
      return;
    }

    const video = videoRef.current;
    if (video.readyState !== 4) {
      return;
    }

    const captureCanvas = captureCanvasRef.current || document.createElement('canvas');
    captureCanvasRef.current = captureCanvas;
    captureCanvas.width = video.videoWidth || 640;
    captureCanvas.height = video.videoHeight || 480;

    const ctx = captureCanvas.getContext('2d');
    ctx.drawImage(video, 0, 0, captureCanvas.width, captureCanvas.height);

    const dataUrl = captureCanvas.toDataURL('image/jpeg', 0.82);

    const startTime = performance.now();
    setIsProcessing(true);

    try {
      const res = await fetch('/api/recognize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: dataUrl,
          threshold: parseFloat(threshold)
        })
      });

      if (res.ok) {
        const data = await res.json();
        const duration = Math.round(performance.now() - startTime);
        setLatencyMs(duration);

        const faces = data.faces || [];
        setFacesDetected(faces);

        // Extract identified students
        const identified = [];
        faces.forEach(f => {
          if (f.is_recognized && f.student) {
            identified.push({
              ...f.student,
              confidence: f.confidence_pct,
              similarity: f.similarity
            });
          }
        });
        setActiveIdentifiedStudents(identified);

        // Draw bounding boxes on canvas
        drawOverlay(faces, captureCanvas.width, captureCanvas.height);

        // Calculate FPS
        frameCountRef.current += 1;
        const now = Date.now();
        if (now - lastFpsCalcTimeRef.current >= 1000) {
          setFps(frameCountRef.current);
          frameCountRef.current = 0;
          lastFpsCalcTimeRef.current = now;
        }
      }
    } catch (err) {
      console.error("Frame recognition error:", err);
    } finally {
      setIsProcessing(false);
    }
  }, [cameraActive, isProcessing, threshold, showLandmarks, mirrorVideo]);

  // Main animation / inference tick
  useEffect(() => {
    let intervalId;
    if (cameraActive) {
      // Send frames at roughly 10-12 FPS to balance real-time accuracy and performance
      intervalId = setInterval(() => {
        processFrame();
      }, 90);
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [cameraActive, processFrame]);

  // Draw bounding boxes, student names, landmarks on overlay canvas
  const drawOverlay = (faces, width, height) => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, width, height);

    faces.forEach((face) => {
      const [x, y, w, h] = face.bbox;
      const isRecognized = face.is_recognized;
      const label = face.label; // Student name or "UNKNOWN"
      const confidence = face.confidence_pct;
      const similarity = face.similarity;

      // Color scheme
      const strokeColor = isRecognized ? '#10b981' : '#f59e0b'; // Emerald if known, Amber if UNKNOWN
      const fillColor = isRecognized ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.12)';

      // 1. Draw Bounding Box with sleek rounded corners
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 3;
      if (!isRecognized) {
        ctx.setLineDash([6, 4]); // Dashed box for UNKNOWN
      } else {
        ctx.setLineDash([]);
      }
      ctx.fillStyle = fillColor;

      // Rounded rectangle
      const radius = 8;
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + w - radius, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
      ctx.lineTo(x + w, y + h - radius);
      ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
      ctx.lineTo(x + radius, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();

      // Reset dash
      ctx.setLineDash([]);

      // 2. Corner Bracket Highlights
      const bracketLen = Math.min(18, w / 4);
      ctx.strokeStyle = isRecognized ? '#34d399' : '#fbbf24';
      ctx.lineWidth = 4;
      // Top-left
      ctx.beginPath();
      ctx.moveTo(x, y + bracketLen);
      ctx.lineTo(x, y);
      ctx.lineTo(x + bracketLen, y);
      ctx.stroke();
      // Top-right
      ctx.beginPath();
      ctx.moveTo(x + w - bracketLen, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w, y + bracketLen);
      ctx.stroke();
      // Bottom-left
      ctx.beginPath();
      ctx.moveTo(x, y + h - bracketLen);
      ctx.lineTo(x, y + h);
      ctx.lineTo(x + bracketLen, y + h);
      ctx.stroke();
      // Bottom-right
      ctx.beginPath();
      ctx.moveTo(x + w - bracketLen, y + h);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x + w, y + h - bracketLen);
      ctx.stroke();

      // 3. Facial Landmarks (5 key points: eyes, nose tip, mouth corners)
      if (showLandmarks && face.landmarks) {
        face.landmarks.forEach(([lx, ly]) => {
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(lx, ly, 3, 0, 2 * Math.PI);
          ctx.fill();
        });
      }

      // 4. Header Badge Pill: Label + Score
      const badgeText = isRecognized 
        ? `${label} (${confidence}%)` 
        : `UNKNOWN (${Math.round(face.detection_confidence * 100)}% DET)`;

      ctx.font = 'bold 13px "Plus Jakarta Sans", system-ui, sans-serif';
      const textMetrics = ctx.measureText(badgeText);
      const textWidth = textMetrics.width;
      const badgeHeight = 24;
      const badgeY = Math.max(0, y - badgeHeight - 6);

      // Badge background
      ctx.fillStyle = isRecognized ? 'rgba(6, 78, 59, 0.92)' : 'rgba(120, 53, 15, 0.92)';
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.5;

      ctx.beginPath();
      ctx.roundRect(x, badgeY, textWidth + 18, badgeHeight, 6);
      ctx.fill();
      ctx.stroke();

      // Badge text
      ctx.fillStyle = '#ffffff';
      ctx.fillText(badgeText, x + 8, badgeY + 16);

      // If recognized, draw secondary pill below with Reg No & Department
      if (isRecognized && face.student) {
        const subText = `${face.student.reg_no} • ${face.student.department}`;
        ctx.font = '11px "JetBrains Mono", monospace';
        const subMetrics = ctx.measureText(subText);
        const subBadgeY = y + h + 6;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.lineWidth = 1;

        ctx.beginPath();
        ctx.roundRect(x, subBadgeY, subMetrics.width + 16, 20, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#38bdf8';
        ctx.fillText(subText, x + 8, subBadgeY + 14);
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Live Indicators */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl md:text-2xl font-bold text-white">Live Real-Time Face Recognition</h2>
            <span className="relative flex h-2.5 w-2.5">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${cameraActive ? 'bg-emerald-400' : 'bg-slate-600'}`}></span>
              <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${cameraActive ? 'bg-emerald-500' : 'bg-slate-600'}`}></span>
            </span>
          </div>
          <p className="text-xs md:text-sm text-slate-400">
            Real-time multi-face detection with OpenCV YuNet & Euclidean match verification via SFace.
          </p>
        </div>

        {/* Live Metrics bar */}
        <div className="flex items-center gap-3">
          <div className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-2 text-xs">
            <Activity className="w-3.5 h-3.5 text-brand-400" />
            <span className="text-slate-400">FPS:</span>
            <span className="font-mono font-bold text-white">{fps}</span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-2 text-xs">
            <Zap className="w-3.5 h-3.5 text-sky-400" />
            <span className="text-slate-400">Latency:</span>
            <span className="font-mono font-bold text-white">{latencyMs}ms</span>
          </div>
          {cameraActive ? (
            <button
              onClick={stopCamera}
              className="px-4 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 text-xs font-semibold flex items-center gap-2 transition-all"
            >
              <VideoOff className="w-3.5 h-3.5" />
              Stop Camera
            </button>
          ) : (
            <button
              onClick={startCamera}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all"
            >
              <Camera className="w-3.5 h-3.5" />
              Start Camera
            </button>
          )}
        </div>
      </div>

      {cameraError && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
          <span>{cameraError}</span>
        </div>
      )}

      {/* Main Grid: Video Stream + Identification Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Live Webcam Viewfinder & Overlay (8 Cols) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="relative rounded-2xl bg-black border border-slate-800 overflow-hidden shadow-2xl aspect-[4/3] flex items-center justify-center">
            {cameraActive ? (
              <>
                {/* Video Element */}
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${mirrorVideo ? 'scale-x-[-1]' : ''}`}
                />

                {/* Synchronized Canvas Overlay */}
                <canvas
                  ref={canvasRef}
                  className={`absolute inset-0 w-full h-full object-cover pointer-events-none ${mirrorVideo ? 'scale-x-[-1]' : ''}`}
                />

                {/* Visual Radar Scan Effect */}
                <div className="radar-scan-line pointer-events-none"></div>

                {/* Status Badges Overlay */}
                <div className="absolute top-3 left-3 flex items-center gap-2 pointer-events-none">
                  <div className="px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md border border-white/10 text-[11px] font-mono text-emerald-400 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    LIVE STREAM
                  </div>
                  <div className="px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md border border-white/10 text-[11px] font-mono text-slate-300">
                    {facesDetected.length} {facesDetected.length === 1 ? 'Face' : 'Faces'} in Frame
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center p-8 space-y-3">
                <VideoOff className="w-12 h-12 mx-auto text-slate-600" />
                <h3 className="text-base font-semibold text-white">Camera is Turned Off</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  Click the button below to activate your webcam and start real-time YuNet detection & SFace matching.
                </p>
                <button
                  onClick={startCamera}
                  className="px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-medium text-xs shadow-lg shadow-brand-500/20 transition-all"
                >
                  Turn On Webcam
                </button>
              </div>
            )}
          </div>

          {/* Camera controls toolbar */}
          <div className="glass-panel p-3.5 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer text-slate-300 select-none">
                <input
                  type="checkbox"
                  checked={mirrorVideo}
                  onChange={(e) => setMirrorVideo(e.target.checked)}
                  className="rounded bg-slate-800 border-slate-700 text-brand-500 focus:ring-0"
                />
                <span>Mirror Video</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-slate-300 select-none">
                <input
                  type="checkbox"
                  checked={showLandmarks}
                  onChange={(e) => setShowLandmarks(e.target.checked)}
                  className="rounded bg-slate-800 border-slate-700 text-brand-500 focus:ring-0"
                />
                <span>Show Facial Landmarks</span>
              </label>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-400">Match Threshold:</span>
              <span className="font-mono font-bold text-brand-400">{threshold}</span>
              <input
                type="range"
                min="0.25"
                max="0.55"
                step="0.01"
                value={threshold}
                onChange={(e) => setThreshold(parseFloat(e.target.value))}
                className="w-24 accent-brand-500 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Right Column: Identified Student Profile Card(s) (4 Cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="glass-panel p-5 rounded-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-semibold text-white">Identified Student</h3>
              </div>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-mono">
                {activeIdentifiedStudents.length} Verified
              </span>
            </div>

            {activeIdentifiedStudents.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center mx-auto text-slate-600">
                  <Scan className="w-8 h-8 animate-pulse" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-medium text-slate-300">Awaiting Faces in Frame</h4>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto">
                    When an enrolled student appears before the camera, their academic profile and similarity confidence score will appear here immediately.
                  </p>
                </div>
                {stats?.total_students === 0 && (
                  <button
                    onClick={() => onNavigate('register')}
                    className="mt-2 text-xs text-brand-400 hover:text-brand-300 underline font-medium"
                  >
                    No students enrolled yet. Click here to enroll.
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {activeIdentifiedStudents.map((student, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/30 border border-emerald-500/30 p-4 space-y-4 shadow-xl"
                  >
                    {/* Header: Photo + Name + Verification Pill */}
                    <div className="flex items-center gap-3.5">
                      {student.photo_url ? (
                        <img
                          src={student.photo_url}
                          alt={student.name}
                          className="w-16 h-16 rounded-xl object-cover border-2 border-emerald-500/50 shadow-md"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-xl bg-slate-800 border-2 border-emerald-500/50 flex items-center justify-center font-bold text-lg text-emerald-400">
                          {student.name.charAt(0)}
                        </div>
                      )}
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
                            Verified Match
                          </span>
                        </div>
                        <h4 className="font-bold text-white text-base truncate">{student.name}</h4>
                        <div className="text-xs font-mono text-brand-400">{student.reg_no}</div>
                      </div>
                    </div>

                    {/* Academic Details Matrix */}
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
                        <span className="text-[10px] text-slate-500 block uppercase">Department</span>
                        <span className="font-semibold text-slate-200 truncate block">{student.department}</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
                        <span className="text-[10px] text-slate-500 block uppercase">Degree Program</span>
                        <span className="font-semibold text-slate-200 truncate block">{student.degree}</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
                        <span className="text-[10px] text-slate-500 block uppercase">Semester</span>
                        <span className="font-semibold text-slate-200 block">{student.semester} Semester</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
                        <span className="text-[10px] text-slate-500 block uppercase">Section</span>
                        <span className="font-semibold text-slate-200 block">Section {student.section}</span>
                      </div>
                    </div>

                    {/* Similarity & Confidence Meter */}
                    <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-400">Match Confidence:</span>
                        <span className="font-bold text-emerald-400 font-mono text-sm">
                          {student.confidence}%
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full"
                          style={{ width: `${Math.min(100, student.confidence)}%` }}
                        ></div>
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                        <span>Cosine Sim: {student.similarity}</span>
                        <span>Threshold: {threshold}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
