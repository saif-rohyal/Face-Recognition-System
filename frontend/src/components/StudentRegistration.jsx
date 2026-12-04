import React, { useState, useRef, useEffect } from 'react';
import { 
  Camera, 
  RotateCcw, 
  Check, 
  AlertTriangle, 
  ShieldCheck, 
  Sparkles, 
  User, 
  Hash, 
  Building, 
  GraduationCap, 
  Layers, 
  Users, 
  CheckCircle2, 
  ArrowRight,
  RefreshCw,
  VideoOff
} from 'lucide-react';

const DEPARTMENTS = [
  'Computer Science',
  'Artificial Intelligence',
  'Software Engineering',
  'Data Science',
  'Cybersecurity',
  'Electrical Engineering',
  'Information Technology'
];

const DEGREES = [
  'BS Artificial Intelligence',
  'BS Computer Science',
  'BS Software Engineering',
  'BS Data Science',
  'MS Artificial Intelligence',
  'MS Computer Science',
  'PhD Computer Science'
];

const SEMESTERS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
const SECTIONS = ['A', 'B', 'C', 'D', 'E'];

const POSE_STEPS = [
  { id: 'front', label: 'Frontal Face', hint: 'Look directly into camera with neutral expression' },
  { id: 'left', label: 'Slight Left', hint: 'Turn your head slightly to the left (~15°)' },
  { id: 'right', label: 'Slight Right', hint: 'Turn your head slightly to the right (~15°)' },
  { id: 'smile', label: 'Natural Smile', hint: 'Look straight with a natural friendly expression' }
];

export default function StudentRegistration({ onRegistrationSuccess, onNavigate }) {
  const [formData, setFormData] = useState({
    name: '',
    reg_no: '',
    department: 'Computer Science',
    degree: 'BS Computer Science',
    semester: '1st',
    section: 'A',
    consent: false
  });

  const [currentPoseIdx, setCurrentPoseIdx] = useState(0);
  const [capturedImages, setCapturedImages] = useState([]);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [registeredStudent, setRegisteredStudent] = useState(null);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  // Start webcam
  const startCamera = async () => {
    try {
      setCameraError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setCameraActive(true);
    } catch (err) {
      console.error("Camera access error:", err);
      setCameraError("Camera access denied or unavailable. Please enable webcam permissions in your browser.");
      setCameraActive(false);
    }
  };

  // Stop webcam
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, []);

  // Capture current frame from video element
  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    
    // Draw without horizontal flip for exact camera input
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);

    const currentPose = POSE_STEPS[currentPoseIdx] || { id: `sample_${capturedImages.length + 1}`, label: `Sample ${capturedImages.length + 1}` };

    const newSamples = [...capturedImages, {
      dataUrl,
      poseId: currentPose.id,
      poseLabel: currentPose.label
    }];
    setCapturedImages(newSamples);

    if (currentPoseIdx < POSE_STEPS.length - 1) {
      setCurrentPoseIdx(currentPoseIdx + 1);
    }
  };

  const removeSample = (index) => {
    const updated = capturedImages.filter((_, i) => i !== index);
    setCapturedImages(updated);
    if (currentPoseIdx > 0 && currentPoseIdx >= updated.length) {
      setCurrentPoseIdx(updated.length);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError(null);

    // Validation
    if (!formData.name.trim()) {
      setSubmitError("Student full name is required.");
      return;
    }
    if (!formData.reg_no.trim()) {
      setSubmitError("Registration number is required.");
      return;
    }
    if (!formData.consent) {
      setSubmitError("Biometric consent agreement is mandatory for face enrollment.");
      return;
    }
    if (capturedImages.length === 0) {
      setSubmitError("Please capture at least 1 clear face image (recommended: 3-4 angles).");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        name: formData.name.trim(),
        reg_no: formData.reg_no.trim(),
        department: formData.department,
        degree: formData.degree,
        semester: formData.semester,
        section: formData.section,
        consent: formData.consent,
        images: capturedImages.map(img => img.dataUrl),
        poses: capturedImages.map(img => img.poseLabel)
      };

      const res = await fetch('/api/students/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Registration failed. Please check inputs.");
      }

      setRegisteredStudent({
        ...formData,
        id: data.student_id,
        photo_url: data.photo_url,
        samples_enrolled: data.samples_enrolled
      });

      if (onRegistrationSuccess) {
        onRegistrationSuccess();
      }
    } catch (err) {
      setSubmitError(err.message || "An unexpected error occurred while saving the student.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      reg_no: '',
      department: 'Computer Science',
      degree: 'BS Computer Science',
      semester: '1st',
      section: 'A',
      consent: false
    });
    setCapturedImages([]);
    setCurrentPoseIdx(0);
    setRegisteredStudent(null);
    setSubmitError(null);
    if (!cameraActive) {
      startCamera();
    }
  };

  // If successfully registered, show confirmation screen
  if (registeredStudent) {
    return (
      <div className="max-w-xl mx-auto py-8">
        <div className="glass-panel p-8 rounded-3xl border border-emerald-500/30 text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-white">Student Enrolled Successfully!</h2>
            <p className="text-slate-300 text-sm">
              Face embeddings generated and stored into SQLite database. Ready for instant recognition.
            </p>
          </div>

          {/* Student Badge Card */}
          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 text-left flex items-center gap-4">
            {registeredStudent.photo_url ? (
              <img
                src={registeredStudent.photo_url}
                alt={registeredStudent.name}
                className="w-20 h-20 rounded-2xl object-cover border-2 border-brand-500/40"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-slate-800 flex items-center justify-center font-bold text-xl text-slate-400">
                {registeredStudent.name.charAt(0)}
              </div>
            )}
            <div className="space-y-1">
              <h3 className="font-bold text-white text-lg">{registeredStudent.name}</h3>
              <div className="text-xs font-mono text-brand-400">Reg: {registeredStudent.reg_no}</div>
              <div className="text-xs text-slate-400">{registeredStudent.department} • {registeredStudent.degree}</div>
              <div className="text-xs text-slate-500">
                Semester: {registeredStudent.semester} | Section: {registeredStudent.section} • {registeredStudent.samples_enrolled} Biometric Vectors
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              onClick={() => onNavigate('recognition')}
              className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-brand-500 to-brand-600 hover:from-brand-600 hover:to-brand-700 text-white font-semibold text-sm shadow-lg shadow-brand-500/25 flex items-center justify-center gap-2 transition-all"
            >
              <Camera className="w-4 h-4" />
              Test Live Recognition
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={resetForm}
              className="py-3 px-5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-sm font-medium transition-all"
            >
              Enroll Another Student
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Hidden processing canvas */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Header */}
      <div>
        <h2 className="text-xl md:text-2xl font-bold text-white">Student Registration & Biometric Enrollment</h2>
        <p className="text-xs md:text-sm text-slate-400">
          Register academic details and capture multiple facial angles for robust YuNet + SFace vector representation.
        </p>
      </div>

      {submitError && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-red-200">Registration Failed</div>
            <div className="text-xs mt-0.5">{submitError}</div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Academic & Personal Form (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="glass-panel p-6 rounded-2xl space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
              <User className="w-4 h-4 text-brand-400" />
              <h3 className="text-base font-semibold text-white">Student Academic Information</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Full Name */}
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-slate-400" /> Full Name <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="e.g. Alexander Vance"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-sm text-white placeholder:text-slate-600 outline-none transition-all"
                  required
                />
              </div>

              {/* Registration Number */}
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Hash className="w-3.5 h-3.5 text-slate-400" /> Registration / Roll Number <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  name="reg_no"
                  value={formData.reg_no}
                  onChange={handleInputChange}
                  placeholder="e.g. 2024-AI-042"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-sm text-white placeholder:text-slate-600 outline-none transition-all font-mono"
                  required
                />
              </div>

              {/* Department */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5 text-slate-400" /> Department <span className="text-red-400">*</span>
                </label>
                <select
                  name="department"
                  value={formData.department}
                  onChange={handleInputChange}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 focus:border-brand-500 text-sm text-white outline-none"
                >
                  {DEPARTMENTS.map(dept => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </select>
              </div>

              {/* Degree Program */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5 text-slate-400" /> Degree Program <span className="text-red-400">*</span>
                </label>
                <select
                  name="degree"
                  value={formData.degree}
                  onChange={handleInputChange}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 focus:border-brand-500 text-sm text-white outline-none"
                >
                  {DEGREES.map(deg => (
                    <option key={deg} value={deg}>{deg}</option>
                  ))}
                </select>
              </div>

              {/* Semester */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-slate-400" /> Semester <span className="text-red-400">*</span>
                </label>
                <select
                  name="semester"
                  value={formData.semester}
                  onChange={handleInputChange}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 focus:border-brand-500 text-sm text-white outline-none"
                >
                  {SEMESTERS.map(sem => (
                    <option key={sem} value={sem}>{sem} Semester</option>
                  ))}
                </select>
              </div>

              {/* Section */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-slate-400" /> Section <span className="text-red-400">*</span>
                </label>
                <select
                  name="section"
                  value={formData.section}
                  onChange={handleInputChange}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 focus:border-brand-500 text-sm text-white outline-none"
                >
                  {SECTIONS.map(sec => (
                    <option key={sec} value={sec}>Section {sec}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Biometric Consent Agreement */}
          <div className="glass-panel p-5 rounded-2xl border border-brand-500/20 space-y-3">
            <div className="flex items-center gap-2 text-brand-400 font-semibold text-sm">
              <ShieldCheck className="w-4 h-4" />
              <span>Biometric Enrollment Consent & Privacy Notice</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              I explicitly consent to the capture of my facial images and the mathematical extraction of 128-dimensional biometric embeddings using OpenCV SFace. The vectors and photos are securely retained in the local SQLite institutional registry solely for student identification and real-time attendance verification.
            </p>
            <label className="flex items-start gap-2.5 cursor-pointer pt-1">
              <input
                type="checkbox"
                name="consent"
                checked={formData.consent}
                onChange={handleInputChange}
                className="mt-0.5 w-4 h-4 rounded text-brand-500 bg-slate-900 border-slate-700 focus:ring-brand-500 focus:ring-offset-slate-950"
              />
              <span className="text-xs text-slate-200 font-medium select-none">
                I agree to the biometric enrollment and privacy terms. <span className="text-red-400">*</span>
              </span>
            </label>
          </div>
        </div>

        {/* Right Column: Webcam Capture & Angle Guide (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="glass-panel p-5 rounded-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-brand-400" />
                <h3 className="text-sm font-semibold text-white">Multi-Angle Face Capture</h3>
              </div>
              <span className="text-xs text-slate-400">
                {capturedImages.length} of 4 captured
              </span>
            </div>

            {/* Webcam Viewfinder */}
            <div className="relative aspect-[4/3] rounded-2xl bg-black overflow-hidden border border-slate-800 shadow-inner flex items-center justify-center">
              {cameraActive ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  {/* Face Alignment Oval Overlay */}
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                    <div className="w-48 h-60 border-2 border-dashed border-brand-400/60 rounded-[50%] flex items-center justify-center">
                      <div className="w-1.5 h-1.5 rounded-full bg-brand-400/40"></div>
                    </div>
                  </div>
                  {/* Current Pose Prompt Banner */}
                  <div className="absolute bottom-2 inset-x-2 p-2 rounded-xl bg-slate-950/80 backdrop-blur-md border border-slate-800 text-center">
                    <span className="text-[11px] font-bold text-brand-300 uppercase tracking-wide block">
                      Target: {POSE_STEPS[currentPoseIdx]?.label || 'Additional Angle'}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {POSE_STEPS[currentPoseIdx]?.hint || 'Look at the camera clearly'}
                    </span>
                  </div>
                </>
              ) : (
                <div className="text-center p-6 space-y-3">
                  <VideoOff className="w-10 h-10 mx-auto text-slate-600" />
                  <p className="text-xs text-slate-400">
                    {cameraError || "Webcam is stopped."}
                  </p>
                  <button
                    type="button"
                    onClick={startCamera}
                    className="px-3 py-1.5 rounded-lg bg-brand-500/20 text-brand-300 text-xs font-medium border border-brand-500/30 hover:bg-brand-500/30"
                  >
                    Start Camera
                  </button>
                </div>
              )}
            </div>

            {/* Capture Action Button */}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={capturePhoto}
                disabled={!cameraActive}
                className="flex-1 py-2.5 px-4 rounded-xl bg-brand-500 hover:bg-brand-600 active:scale-95 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg shadow-brand-500/20 disabled:opacity-50 transition-all"
              >
                <Camera className="w-4 h-4" />
                Capture {POSE_STEPS[currentPoseIdx]?.label || 'Sample'}
              </button>
              {cameraActive && (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200"
                  title="Pause Camera"
                >
                  <VideoOff className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Captured Samples Thumbnail Strip */}
            <div className="space-y-2 pt-1">
              <span className="text-xs font-medium text-slate-400 block">
                Captured Samples ({capturedImages.length})
              </span>
              {capturedImages.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-900/40 border border-dashed border-slate-800 text-center text-slate-400 text-xs">
                  No face samples captured yet. Click "Capture" above.
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-2">
                  {capturedImages.map((sample, idx) => (
                    <div key={idx} className="relative group rounded-xl overflow-hidden aspect-square border border-slate-700 bg-slate-900">
                      <img src={sample.dataUrl} alt={sample.poseLabel} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <button
                          type="button"
                          onClick={() => removeSample(idx)}
                          className="p-1 rounded-md bg-red-500/80 text-white hover:bg-red-600"
                          title="Remove photo"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="absolute bottom-0 inset-x-0 bg-slate-950/80 text-[9px] text-center text-slate-300 py-0.5 truncate px-1">
                        {sample.poseLabel}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Submit Registration Button */}
          <button
            type="submit"
            disabled={isSubmitting || capturedImages.length === 0 || !formData.consent}
            className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-brand-500 via-brand-600 to-sky-600 hover:from-brand-600 hover:to-sky-700 text-white font-bold text-sm shadow-xl shadow-brand-500/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all hover:scale-[1.01]"
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Extracting SFace Embeddings & Enrolling...
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                Complete Student Registration
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
