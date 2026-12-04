import React from 'react';
import { LayoutDashboard, Camera, UserPlus, Users, Sliders, Shield } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'recognition', label: 'Live Face Recognition', icon: Camera, highlight: true },
  { id: 'register', label: 'Student Enrollment', icon: UserPlus },
  { id: 'students', label: 'Student Directory', icon: Users },
];

export default function Sidebar({ activeTab, setActiveTab, onOpenSettings, stats }) {
  return (
    <aside className="w-64 border-r border-slate-800 bg-slate-950/90 flex flex-col justify-between p-4 shrink-0 hidden md:flex">
      <div className="space-y-6">
        <div>
          <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase px-3">
            Core Modules
          </span>
          <nav className="mt-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl font-medium text-sm transition-all ${
                    isActive
                      ? 'bg-brand-500/15 text-brand-300 border border-brand-500/30 shadow-lg shadow-brand-950/50'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-brand-400' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.id === 'recognition' && (
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                  )}
                  {item.id === 'students' && stats?.total_students > 0 && (
                    <span className="px-1.5 py-0.5 text-[11px] rounded bg-slate-800 text-slate-400">
                      {stats.total_students}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Biometric Compliance Card */}
        <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80 text-xs space-y-2">
          <div className="flex items-center gap-2 text-brand-400 font-semibold">
            <Shield className="w-3.5 h-3.5" />
            <span>Biometric Security</span>
          </div>
          <p className="text-slate-400 text-[11px] leading-relaxed">
            Facial embeddings are encoded as encrypted 128-D Euclidean vectors stored in local SQLite database with explicit student consent.
          </p>
        </div>
      </div>

      {/* Footer system details */}
      <div className="pt-4 border-t border-slate-800/80 space-y-2">
        <button
          onClick={onOpenSettings}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-900 text-xs font-medium transition-colors"
        >
          <Sliders className="w-4 h-4 text-slate-400" />
          <span>Recognition Settings</span>
        </button>
        <div className="px-3 text-[11px] text-slate-400 flex items-center justify-between">
          <span>Engine: OpenCV 4.x</span>
          <span className="text-emerald-500 font-mono">YuNet+SFace</span>
        </div>
      </div>
    </aside>
  );
}
