import React, { useEffect, useState } from 'react';
import { 
  Users, 
  Camera, 
  UserCheck, 
  Award, 
  ArrowRight, 
  Activity, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  Database,
  Building,
  RefreshCw
} from 'lucide-react';

export default function Dashboard({ stats, onNavigate, onRefreshStats }) {
  const [recentLogs, setRecentLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  const fetchLogs = async () => {
    try {
      setLoadingLogs(true);
      const res = await fetch('/api/logs?limit=8');
      if (res.ok) {
        const data = await res.json();
        setRecentLogs(data.logs || []);
      }
    } catch (e) {
      console.error("Error fetching logs:", e);
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    fetchLogs();
    const interval = setInterval(fetchLogs, 4000);
    return () => clearInterval(interval);
  }, []);

  const totalStudents = stats?.total_students || 0;
  const totalEmbeddings = stats?.total_embeddings || 0;
  const recognitionsToday = stats?.recognitions_today || 0;
  const deptDistribution = stats?.dept_distribution || {};

  return (
    <div className="space-y-6">
      {/* Top Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-950 via-slate-900 to-slate-950 border border-brand-500/20 p-6 md:p-8">
        <div className="absolute top-0 right-0 w-96 h-96 bg-brand-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
        <div className="relative z-10 max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-300 text-xs font-semibold">
            <Activity className="w-3.5 h-3.5 text-brand-400 animate-pulse" />
            AI Face Detection & Recognition Ready
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            Student Identification & Enrollment Hub
          </h2>
          <p className="text-slate-300 text-sm leading-relaxed">
            High-speed facial detection powered by <strong className="text-brand-400">OpenCV YuNet</strong> and deep metric vector representation with <strong className="text-sky-400">SFace</strong>. Detect, track, and verify student attendance instantly.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <button
              onClick={() => onNavigate('recognition')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-500 to-brand-600 hover:from-brand-600 hover:to-brand-700 text-white font-medium text-sm shadow-lg shadow-brand-500/25 transition-all hover:scale-[1.02]"
            >
              <Camera className="w-4 h-4" />
              Launch Real-Time Camera
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigate('register')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-slate-200 font-medium text-sm transition-all"
            >
              <Users className="w-4 h-4 text-brand-400" />
              Enroll New Student
            </button>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Students */}
        <div className="glass-panel p-5 rounded-2xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">
              Enrolled Students
            </span>
            <div className="text-2xl font-bold text-white">{totalStudents}</div>
            <span className="text-[11px] text-emerald-400 flex items-center gap-1 font-medium">
              <CheckCircle2 className="w-3 h-3" /> Biometrics Enrolled
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center text-brand-400">
            <Users className="w-6 h-6" />
          </div>
        </div>

        {/* Gallery Embeddings */}
        <div className="glass-panel p-5 rounded-2xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">
              Face Vectors (128-D)
            </span>
            <div className="text-2xl font-bold text-sky-400">{totalEmbeddings}</div>
            <span className="text-[11px] text-slate-400">
              Multi-angle embeddings
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
            <Database className="w-6 h-6" />
          </div>
        </div>

        {/* Recognitions Today */}
        <div className="glass-panel p-5 rounded-2xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">
              Recognitions Today
            </span>
            <div className="text-2xl font-bold text-emerald-400">{recognitionsToday}</div>
            <span className="text-[11px] text-slate-400">
              Live webcam verifications
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <UserCheck className="w-6 h-6" />
          </div>
        </div>

        {/* Departments Count */}
        <div className="glass-panel p-5 rounded-2xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">
              Departments Active
            </span>
            <div className="text-2xl font-bold text-indigo-400">
              {Object.keys(deptDistribution).length}
            </div>
            <span className="text-[11px] text-slate-400">
              Academic departments
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Building className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Grid: Live Activity & Department Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Recent Recognition Activity Stream */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-brand-400" />
              <h3 className="text-base font-semibold text-white">Live Recognition Feed</h3>
            </div>
            <button
              onClick={fetchLogs}
              className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
              title="Refresh logs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingLogs ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="overflow-x-auto">
            {recentLogs.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-sm space-y-2">
                <Camera className="w-8 h-8 mx-auto text-slate-600" />
                <p>No recognition events recorded yet today.</p>
                <p className="text-xs text-slate-400">
                  Switch to the "Live Face Recognition" tab and turn on your camera to start detecting faces!
                </p>
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs text-slate-400 font-medium uppercase">
                    <th className="pb-3 pl-2">Student</th>
                    <th className="pb-3">Reg. Number</th>
                    <th className="pb-3">Department</th>
                    <th className="pb-3">Match Confidence</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3 pr-2 text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {recentLogs.map((log) => {
                    const isKnown = log.status === 'RECOGNIZED';
                    return (
                      <tr key={log.id} className="hover:bg-slate-900/50 transition-colors">
                        <td className="py-3 pl-2">
                          <div className="flex items-center gap-2.5">
                            {log.photo_url ? (
                              <img
                                src={log.photo_url}
                                alt={log.student_name}
                                className="w-8 h-8 rounded-full object-cover border border-slate-700"
                              />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-slate-400">
                                {isKnown ? log.student_name.charAt(0) : '?'}
                              </div>
                            )}
                            <span className="font-medium text-slate-200">
                              {log.student_name}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 text-slate-400 font-mono text-xs">
                          {log.reg_no || '—'}
                        </td>
                        <td className="py-3 text-slate-400 text-xs">
                          {log.department || '—'}
                        </td>
                        <td className="py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-16 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className={`h-full ${
                                  isKnown ? 'bg-brand-400' : 'bg-amber-400'
                                }`}
                                style={{ width: `${Math.min(100, log.confidence || 0)}%` }}
                              ></div>
                            </div>
                            <span className="text-xs font-mono text-slate-300">
                              {log.confidence ? `${log.confidence}%` : '—'}
                            </span>
                          </div>
                        </td>
                        <td className="py-3">
                          <span
                            className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border ${
                              isKnown
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                        <td className="py-3 pr-2 text-right text-xs text-slate-400 font-mono">
                          {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Right Col: Department Distribution & System Status */}
        <div className="space-y-6">
          <div className="glass-panel p-6 rounded-2xl space-y-4">
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Building className="w-4 h-4 text-brand-400" />
              Department Breakdown
            </h3>
            {Object.keys(deptDistribution).length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                No students enrolled in departments yet.
              </p>
            ) : (
              <div className="space-y-3">
                {Object.entries(deptDistribution).map(([dept, count]) => {
                  const pct = totalStudents > 0 ? Math.round((count / totalStudents) * 100) : 0;
                  return (
                    <div key={dept} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-300 font-medium">{dept}</span>
                        <span className="text-slate-400">{count} ({pct}%)</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-brand-500 to-sky-400 rounded-full"
                          style={{ width: `${pct}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="glass-panel p-6 rounded-2xl space-y-3">
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400" />
              AI Recognition Architecture
            </h3>
            <div className="space-y-2 text-xs text-slate-300">
              <div className="flex justify-between p-2 rounded-lg bg-slate-900/60 border border-slate-800">
                <span className="text-slate-400">Detector</span>
                <span className="font-mono text-emerald-400">OpenCV YuNet ONNX</span>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-slate-900/60 border border-slate-800">
                <span className="text-slate-400">Recognizer</span>
                <span className="font-mono text-sky-400">SFace ONNX (128-D)</span>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-slate-900/60 border border-slate-800">
                <span className="text-slate-400">Distance Metric</span>
                <span className="font-mono text-slate-200">Cosine Similarity (Threshold: 0.363)</span>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-slate-900/60 border border-slate-800">
                <span className="text-slate-400">Database</span>
                <span className="font-mono text-slate-200">SQLite + Vector Blob Cache</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
