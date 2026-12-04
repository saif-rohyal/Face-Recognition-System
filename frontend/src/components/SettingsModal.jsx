import React, { useState, useEffect } from 'react';
import { Sliders, X, Shield, Cpu, Activity, CheckCircle, Save, RefreshCw, Info } from 'lucide-react';

export default function SettingsModal({ isOpen, onClose, onRefreshStats }) {
  const [config, setConfig] = useState({
    score_threshold: 0.6,
    cosine_threshold: 0.363,
    detector_model: 'OpenCV YuNet 2023Mar',
    recognizer_model: 'OpenCV SFace 2021Dec',
    embedding_dimensions: 128
  });
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [healthData, setHealthData] = useState(null);

  useEffect(() => {
    if (isOpen) {
      fetchConfig();
      fetchHealth();
    }
  }, [isOpen]);

  const fetchConfig = async () => {
    try {
      const res = await fetch('/api/config');
      if (res.ok) {
        const data = await res.json();
        setConfig(data);
      }
    } catch (e) {
      console.error("Config fetch error:", e);
    }
  };

  const fetchHealth = async () => {
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        const data = await res.json();
        setHealthData(data);
      }
    } catch (e) {
      console.error("Health fetch error:", e);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveSuccess(false);
    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          score_threshold: parseFloat(config.score_threshold),
          cosine_threshold: parseFloat(config.cosine_threshold)
        })
      });
      if (res.ok) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 2500);
      }
    } catch (e) {
      console.error("Config save error:", e);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 space-y-6 shadow-2xl overflow-y-auto max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-brand-400" />
            <h3 className="text-lg font-bold text-white">AI Engine & Biometric Settings</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* AI Model Specs */}
        <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-slate-300 font-semibold">
              <Cpu className="w-4 h-4 text-sky-400" />
              <span>Loaded Neural Models</span>
            </div>
            <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
              ACTIVE
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2 rounded-xl bg-slate-900/60 border border-slate-800">
              <span className="text-[10px] text-slate-500 block uppercase">Face Detector</span>
              <span className="font-mono text-emerald-400 font-medium">OpenCV YuNet</span>
            </div>
            <div className="p-2 rounded-xl bg-slate-900/60 border border-slate-800">
              <span className="text-[10px] text-slate-500 block uppercase">Recognizer</span>
              <span className="font-mono text-sky-400 font-medium">SFace (128-D)</span>
            </div>
          </div>
        </div>

        {/* Sliders */}
        <div className="space-y-4 text-xs">
          {/* Cosine Similarity Threshold */}
          <div className="space-y-2 p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
            <div className="flex justify-between items-center">
              <div>
                <label className="text-sm font-semibold text-white block">
                  Recognition Cosine Threshold
                </label>
                <span className="text-[11px] text-slate-400">
                  Standard SFace cutoff is 0.363. Higher = stricter match.
                </span>
              </div>
              <span className="font-mono font-bold text-sm text-brand-400 bg-brand-500/10 px-2 py-0.5 rounded">
                {config.cosine_threshold}
              </span>
            </div>
            <input
              type="range"
              min="0.25"
              max="0.60"
              step="0.01"
              value={config.cosine_threshold}
              onChange={(e) => setConfig({ ...config, cosine_threshold: parseFloat(e.target.value) })}
              className="w-full accent-brand-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>0.25 (Lenient)</span>
              <span>0.363 (Recommended)</span>
              <span>0.60 (Strict)</span>
            </div>
          </div>

          {/* Detection Score Threshold */}
          <div className="space-y-2 p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
            <div className="flex justify-between items-center">
              <div>
                <label className="text-sm font-semibold text-white block">
                  Face Detection Score Threshold
                </label>
                <span className="text-[11px] text-slate-400">
                  Minimum confidence to consider a detected bounding box a face.
                </span>
              </div>
              <span className="font-mono font-bold text-sm text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded">
                {config.score_threshold}
              </span>
            </div>
            <input
              type="range"
              min="0.40"
              max="0.95"
              step="0.05"
              value={config.score_threshold}
              onChange={(e) => setConfig({ ...config, score_threshold: parseFloat(e.target.value) })}
              className="w-full accent-sky-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>0.40 (Sensitive)</span>
              <span>0.60 (Default)</span>
              <span>0.95 (High Quality Only)</span>
            </div>
          </div>
        </div>

        {/* Database Health */}
        {healthData && (
          <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 text-xs space-y-1.5">
            <div className="text-slate-400 font-semibold flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-brand-400" />
              <span>Registry Status:</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Enrolled Students:</span>
              <span className="font-mono font-bold text-white">{healthData.registered_students}</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>In-Memory Gallery Vectors:</span>
              <span className="font-mono font-bold text-sky-400">{healthData.gallery_embeddings}</span>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-800">
          {saveSuccess ? (
            <span className="text-xs text-emerald-400 font-medium flex items-center gap-1">
              <CheckCircle className="w-3.5 h-3.5" /> Parameters updated!
            </span>
          ) : <span></span>}

          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium"
            >
              Close
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-brand-500/20"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Apply Thresholds'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
