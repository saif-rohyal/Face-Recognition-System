import React from 'react';
import { ShieldCheck, Cpu, Camera, Users, Sparkles, Sliders } from 'lucide-react';

export default function Navbar({ activeTab, onOpenSettings, stats, engineStatus }) {
  return (
    <header className="h-16 border-b border-slate-800 bg-slate-950/80 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-sky-500 flex items-center justify-center shadow-lg shadow-brand-500/20 text-white font-black text-xl tracking-wider">
          BV
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
              BioVision AI
            </h1>
            <span className="px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase rounded-full bg-brand-500/10 text-brand-400 border border-brand-500/20">
              Enterprise Biometrics
            </span>
          </div>
          <p className="text-xs text-slate-400 hidden sm:block">
            Autonomous Student Registration & Real-Time Face Recognition System
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        {/* Model status pill */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs">
          <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            YuNet Detector
          </div>
          <span className="text-slate-600">|</span>
          <div className="flex items-center gap-1.5 text-sky-400 font-medium">
            <Cpu className="w-3.5 h-3.5" />
            SFace 128-D
          </div>
        </div>

        {/* Database indicator */}
        <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300">
          <Users className="w-3.5 h-3.5 text-brand-400" />
          <span>{stats?.total_students || 0} Registered</span>
        </div>

        {/* Settings button */}
        <button
          onClick={onOpenSettings}
          className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition-colors"
          title="System & AI Settings"
        >
          <Sliders className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
