import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import RealtimeRecognition from './components/RealtimeRecognition';
import StudentRegistration from './components/StudentRegistration';
import StudentManagement from './components/StudentManagement';
import SettingsModal from './components/SettingsModal';
import { LayoutDashboard, Camera, UserPlus, Users } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState('recognition');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [stats, setStats] = useState({
    total_students: 0,
    total_embeddings: 0,
    recognitions_today: 0,
    dept_distribution: {}
  });
  const [engineHealth, setEngineHealth] = useState(null);

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/stats');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (e) {
      console.error("Failed to fetch stats:", e);
    }
  };

  const fetchHealth = async () => {
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        const data = await res.json();
        setEngineHealth(data);
      }
    } catch (e) {
      console.error("Failed to fetch health:", e);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchHealth();
    const interval = setInterval(fetchStats, 6000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      {/* Top Navigation */}
      <Navbar
        activeTab={activeTab}
        onOpenSettings={() => setIsSettingsOpen(true)}
        stats={stats}
        engineStatus={engineHealth}
      />

      <div className="flex-1 flex overflow-hidden">
        {/* Desktop Sidebar */}
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onOpenSettings={() => setIsSettingsOpen(true)}
          stats={stats}
        />

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 pb-24 md:pb-8">
          <div className="max-w-7xl mx-auto">
            {activeTab === 'dashboard' && (
              <Dashboard
                stats={stats}
                onNavigate={(tab) => setActiveTab(tab)}
                onRefreshStats={fetchStats}
              />
            )}

            {activeTab === 'recognition' && (
              <RealtimeRecognition
                stats={stats}
                onNavigate={(tab) => setActiveTab(tab)}
              />
            )}

            {activeTab === 'register' && (
              <StudentRegistration
                onRegistrationSuccess={() => {
                  fetchStats();
                }}
                onNavigate={(tab) => setActiveTab(tab)}
              />
            )}

            {activeTab === 'students' && (
              <StudentManagement
                onRefreshStats={fetchStats}
              />
            )}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 h-16 bg-slate-950/90 backdrop-blur-md border-t border-slate-800 flex items-center justify-around px-2 z-40">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center gap-1 text-[10px] font-medium ${
            activeTab === 'dashboard' ? 'text-brand-400' : 'text-slate-400'
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span>Dashboard</span>
        </button>

        <button
          onClick={() => setActiveTab('recognition')}
          className={`flex flex-col items-center gap-1 text-[10px] font-medium relative ${
            activeTab === 'recognition' ? 'text-brand-400' : 'text-slate-400'
          }`}
        >
          <Camera className="w-5 h-5" />
          <span>Live Face</span>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 absolute top-0 right-3"></span>
        </button>

        <button
          onClick={() => setActiveTab('register')}
          className={`flex flex-col items-center gap-1 text-[10px] font-medium ${
            activeTab === 'register' ? 'text-brand-400' : 'text-slate-400'
          }`}
        >
          <UserPlus className="w-5 h-5" />
          <span>Register</span>
        </button>

        <button
          onClick={() => setActiveTab('students')}
          className={`flex flex-col items-center gap-1 text-[10px] font-medium ${
            activeTab === 'students' ? 'text-brand-400' : 'text-slate-400'
          }`}
        >
          <Users className="w-5 h-5" />
          <span>Directory</span>
        </button>
      </nav>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onRefreshStats={fetchStats}
      />
    </div>
  );
}
