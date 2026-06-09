import React, { useState } from 'react';
import { useAuthStore, useUIStore } from './store/index';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { Dashboard } from './pages/Dashboard';
import { Insights } from './pages/Insights';
import { Goals } from './pages/Goals';
import { Report } from './pages/Report';
import { Leaf, BarChart3, Trophy, Sparkles, FileSpreadsheet, Sun, Moon, LogOut } from 'lucide-react';

export const App: React.FC = () => {
  const { isAuthenticated, token, user, clearAuth } = useAuthStore();
  const { activeTab, setActiveTab, isDarkMode, toggleTheme } = useUIStore();
  
  // Navigation states before login
  const [preAuthMode, setPreAuthMode] = useState<'home' | 'login' | 'register'>('home');

  if (!isAuthenticated) {
    if (preAuthMode === 'home') {
      return <LandingPage onStart={(mode) => setPreAuthMode(mode)} />;
    }
    return (
      <AuthPage
        initialMode={preAuthMode === 'register' ? 'register' : 'login'}
        onBack={() => setPreAuthMode('home')}
        onSuccess={() => setPreAuthMode('home')}
      />
    );
  }

  // Active page renderer
  const renderActivePage = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard token={token!} />;
      case 'insights':
      case 'chat':
        return <Insights token={token!} />;
      case 'goals':
        return <Goals token={token!} />;
      case 'report':
        return <Report token={token!} />;
      default:
        return <Dashboard token={token!} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-forest-950 flex transition-colors duration-300">
      {/* Sidebar navigation */}
      <aside className="w-64 bg-white dark:bg-forest-950 border-r border-slate-200/50 dark:border-forest-900/50 flex flex-col justify-between flex-shrink-0 z-30">
        <div className="p-6">
          <div className="flex items-center space-x-2 text-forest-800 dark:text-forest-200 mb-8">
            <Leaf className="w-6 h-6 fill-current text-forest-600" />
            <span className="font-bold text-lg tracking-tight">CarbonWise AI</span>
          </div>

          <nav className="space-y-1.5">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`w-full flex items-center space-x-3 px-4 py-3 text-sm font-semibold rounded-2xl transition-all ${
                activeTab === 'dashboard'
                  ? 'bg-forest-100 text-forest-800 dark:bg-forest-900 dark:text-forest-300'
                  : 'text-slate-600 dark:text-forest-400 hover:bg-slate-50 dark:hover:bg-forest-900/40'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Dashboard</span>
            </button>

            <button
              onClick={() => setActiveTab('insights')}
              className={`w-full flex items-center space-x-3 px-4 py-3 text-sm font-semibold rounded-2xl transition-all ${
                activeTab === 'insights' || activeTab === 'chat'
                  ? 'bg-forest-100 text-forest-800 dark:bg-forest-900 dark:text-forest-300'
                  : 'text-slate-600 dark:text-forest-400 hover:bg-slate-50 dark:hover:bg-forest-900/40'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>AI Insights & Chat</span>
            </button>

            <button
              onClick={() => setActiveTab('goals')}
              className={`w-full flex items-center space-x-3 px-4 py-3 text-sm font-semibold rounded-2xl transition-all ${
                activeTab === 'goals'
                  ? 'bg-forest-100 text-forest-800 dark:bg-forest-900 dark:text-forest-300'
                  : 'text-slate-600 dark:text-forest-400 hover:bg-slate-50 dark:hover:bg-forest-900/40'
              }`}
            >
              <Trophy className="w-4 h-4" />
              <span>Reduction Goals</span>
            </button>

            <button
              onClick={() => setActiveTab('report')}
              className={`w-full flex items-center space-x-3 px-4 py-3 text-sm font-semibold rounded-2xl transition-all ${
                activeTab === 'report'
                  ? 'bg-forest-100 text-forest-800 dark:bg-forest-900 dark:text-forest-300'
                  : 'text-slate-600 dark:text-forest-400 hover:bg-slate-50 dark:hover:bg-forest-900/40'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Audit Reports</span>
            </button>
          </nav>
        </div>

        {/* User profile details & footer */}
        <div className="p-6 border-t border-slate-100 dark:border-forest-900/50 space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-forest-400">
            <span className="font-semibold truncate max-w-40">{user?.email}</span>
            <button
              onClick={toggleTheme}
              className="p-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-forest-900 dark:hover:bg-forest-800 rounded-full transition-colors text-slate-700 dark:text-forest-200"
              aria-label="Toggle Theme"
            >
              {isDarkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>

          <button
            onClick={() => {
              clearAuth();
              setPreAuthMode('home');
            }}
            className="w-full flex items-center space-x-3 px-4 py-2.5 text-xs font-semibold rounded-xl text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main content container */}
      <main className="flex-1 overflow-y-auto">
        {renderActivePage()}
      </main>
    </div>
  );
};

export default App;
