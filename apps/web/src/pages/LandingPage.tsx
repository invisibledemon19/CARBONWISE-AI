import React, { useState } from 'react';
import { Leaf, Shield, Sparkles, BarChart3, Sun, Moon, ArrowRight } from 'lucide-react';
import { useUIStore } from '../store/index';

interface LandingPageProps {
  onStart: (mode: 'login' | 'register') => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onStart }) => {
  const { isDarkMode, toggleTheme } = useUIStore();
  
  // Slide state values for footprint estimator
  const [kmDriven, setKmDriven] = useState(50);
  const [electricityKwh, setElectricityKwh] = useState(200);
  const [mealsWeekly, setMealsWeekly] = useState(14); // beef meals

  // Calculate estimated weekly carbon footprint
  // Car: 0.17 kg CO2/km, Electricity: 0.4 kg/kWh, Beef meal: 3.12 kg/meal
  const estimatedFootprint = (kmDriven * 0.17) + (electricityKwh * 0.4) + (mealsWeekly * 3.12);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-forest-950 transition-colors duration-300">
      {/* Navigation Header */}
      <header className="sticky top-0 bg-white/70 dark:bg-forest-950/70 backdrop-blur-md border-b border-slate-200/50 dark:border-forest-900/50 z-40 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-2 text-forest-800 dark:text-forest-200">
          <Leaf className="w-6 h-6 fill-current text-forest-600" />
          <span className="font-bold text-xl tracking-tight">CarbonWise AI</span>
        </div>
        
        <div className="flex items-center space-x-4">
          <button
            onClick={toggleTheme}
            className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-forest-900 dark:hover:bg-forest-800 rounded-full transition-colors text-slate-700 dark:text-forest-200"
            aria-label="Toggle Theme"
          >
            {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          
          <button
            onClick={() => onStart('login')}
            className="text-sm font-semibold text-slate-700 dark:text-forest-200 hover:text-forest-600 dark:hover:text-forest-400 px-3 py-2"
          >
            Login
          </button>
          <button
            onClick={() => onStart('register')}
            className="bg-forest-700 hover:bg-forest-600 dark:bg-forest-600 dark:hover:bg-forest-500 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-all shadow-sm shadow-forest-800/10 hover:shadow-md"
          >
            Sign Up
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="px-6 py-16 md:py-24 max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-12">
        <div className="flex-1 text-left">
          <span className="bg-forest-100 dark:bg-forest-900 text-forest-700 dark:text-forest-300 text-xs font-bold px-3 py-1.5 rounded-full tracking-wide uppercase inline-block mb-4">
            🌿 Shrink Your Ecological Footprint
          </span>
          <h1 className="text-4xl md:text-6xl font-bold font-sans text-forest-900 dark:text-white leading-tight tracking-tight mb-6">
            Make Sustainability <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-forest-600 to-forest-400 dark:from-forest-400 dark:to-forest-200">
              Personal & Persistent
            </span>
          </h1>
          <p className="text-slate-600 dark:text-forest-300 text-lg leading-relaxed mb-8 max-w-xl">
            Track daily commutes, household energy, and diet in real-time. Receive weekly AI-coached challenges and export audited reports to watch your footprint contract week over week.
          </p>
          
          <div className="flex flex-wrap gap-4">
            <button
              onClick={() => onStart('register')}
              className="bg-forest-750 hover:bg-forest-650 dark:bg-forest-600 dark:hover:bg-forest-500 text-white font-semibold px-6 py-3 rounded-2xl flex items-center space-x-2 transition-all shadow-md shadow-forest-800/20 hover:-translate-y-0.5"
            >
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <a
              href="#estimator"
              className="border border-slate-200 dark:border-forest-800 hover:bg-slate-100 dark:hover:bg-forest-900 dark:text-forest-200 font-semibold px-6 py-3 rounded-2xl transition-all text-center"
            >
              Test Estimator
            </a>
          </div>
        </div>

        {/* Feature Highlights Grid */}
        <div className="flex-1 grid grid-cols-2 gap-4">
          <div className="glass-card p-6 flex flex-col justify-between h-44 hover:-translate-y-1">
            <BarChart3 className="w-8 h-8 text-forest-600 dark:text-forest-400 mb-4" />
            <div>
              <h3 className="font-bold text-slate-800 dark:text-white text-base">Instant Charts</h3>
              <p className="text-xs text-slate-600 dark:text-forest-400 mt-1">Real-time Recharts category analytics.</p>
            </div>
          </div>

          <div className="glass-card p-6 flex flex-col justify-between h-44 hover:-translate-y-1 mt-6">
            <Sparkles className="w-8 h-8 text-accent-gold mb-4" />
            <div>
              <h3 className="font-bold text-slate-800 dark:text-white text-base">Claude Coaching</h3>
              <p className="text-xs text-slate-600 dark:text-forest-400 mt-1">Hyper-relevant weekly suggestions & chat.</p>
            </div>
          </div>

          <div className="glass-card p-6 flex flex-col justify-between h-44 hover:-translate-y-1 -mt-6">
            <Shield className="w-8 h-8 text-forest-600 dark:text-forest-400 mb-4" />
            <div>
              <h3 className="font-bold text-slate-800 dark:text-white text-base">Zero Trust Security</h3>
              <p className="text-xs text-slate-600 dark:text-forest-400 mt-1">Zod-validated records, stateless JWT.</p>
            </div>
          </div>

          <div className="glass-card p-6 flex flex-col justify-between h-44 hover:-translate-y-1">
            <Leaf className="w-8 h-8 text-accent-teal mb-4" />
            <div>
              <h3 className="font-bold text-slate-800 dark:text-white text-base">Excel Auditing</h3>
              <p className="text-xs text-slate-600 dark:text-forest-400 mt-1">Export monthly aggregates to Excel.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footprint Estimator Section */}
      <section id="estimator" className="py-20 bg-white dark:bg-forest-900 border-y border-slate-200/50 dark:border-forest-950/50">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold text-forest-800 dark:text-white mb-2">Interactive Footprint Estimator</h2>
          <p className="text-slate-600 dark:text-forest-400 mb-12">Adjust the sliders to simulate your weekly lifestyle choices and watch the carbon footprint compute instantly.</p>

          <div className="glass-panel p-8 rounded-3xl grid md:grid-cols-2 gap-8 text-left items-center">
            <div className="space-y-6">
              {/* Slider 1: Commuting */}
              <div>
                <label htmlFor="km-driven-slider" className="text-sm font-semibold text-slate-700 dark:text-forest-300 mb-2 flex justify-between">
                  <span>🚗 Weekly Car Commute</span>
                  <span className="text-forest-600 dark:text-forest-400 font-bold">{kmDriven} km</span>
                </label>
                <input
                  id="km-driven-slider"
                  type="range"
                  min="0"
                  max="300"
                  value={kmDriven}
                  onChange={(e) => setKmDriven(Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 dark:bg-forest-850 rounded-lg appearance-none cursor-pointer accent-forest-500"
                />
              </div>

              {/* Slider 2: Electricity */}
              <div>
                <label htmlFor="electricity-kwh-slider" className="text-sm font-semibold text-slate-700 dark:text-forest-300 mb-2 flex justify-between">
                  <span>⚡ Monthly Household Power</span>
                  <span className="text-forest-600 dark:text-forest-400 font-bold">{electricityKwh} kWh</span>
                </label>
                <input
                  id="electricity-kwh-slider"
                  type="range"
                  min="50"
                  max="1000"
                  value={electricityKwh}
                  onChange={(e) => setElectricityKwh(Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 dark:bg-forest-850 rounded-lg appearance-none cursor-pointer accent-forest-500"
                />
              </div>

              {/* Slider 3: Meat meals */}
              <div>
                <label htmlFor="meals-weekly-slider" className="text-sm font-semibold text-slate-700 dark:text-forest-300 mb-2 flex justify-between">
                  <span>🥩 Weekly Red Meat Meals</span>
                  <span className="text-forest-600 dark:text-forest-400 font-bold">{mealsWeekly} meals</span>
                </label>
                <input
                  id="meals-weekly-slider"
                  type="range"
                  min="0"
                  max="21"
                  value={mealsWeekly}
                  onChange={(e) => setMealsWeekly(Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 dark:bg-forest-850 rounded-lg appearance-none cursor-pointer accent-forest-500"
                />
              </div>
            </div>

            {/* Results Panel */}
            <div className="bg-slate-100 dark:bg-forest-950 border border-slate-200 dark:border-forest-800/40 rounded-2xl p-6 text-center">
              <span className="text-xs uppercase font-semibold text-forest-600 dark:text-forest-400 tracking-wider block mb-2">
                Estimated Weekly Total
              </span>
              
              <div className="text-5xl font-extrabold text-forest-800 dark:text-forest-200 my-4 flex items-center justify-center space-x-1">
                <span>{estimatedFootprint.toFixed(1)}</span>
                <span className="text-lg font-bold text-slate-500 dark:text-forest-400">kg</span>
              </div>
              
              <span className="text-xs text-slate-500 dark:text-forest-400 block mb-6">
                CO2 Equivalent Emissions (CO2e)
              </span>

              <button
                onClick={() => onStart('register')}
                className="w-full bg-forest-700 hover:bg-forest-600 dark:bg-forest-600 dark:hover:bg-forest-500 text-white font-semibold py-3 rounded-xl transition-all"
              >
                Track Your Footprint
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 bg-slate-100 dark:bg-forest-950 border-t border-slate-200/50 dark:border-forest-900/50 text-center text-xs text-slate-600 dark:text-forest-400">
        <p>© 2026 CarbonWise AI. Built with Security-First, Low Latency, and Premium i18n accessibility standards.</p>
      </footer>
    </div>
  );
};
