import React, { useEffect, useState } from 'react';
import { Target, Flame, Plus, CheckCircle, XCircle } from 'lucide-react';

interface GoalsProps {
  token: string;
}

export const Goals: React.FC<GoalsProps> = ({ token }) => {
  const [goals, setGoals] = useState<any[]>([]);
  const [activeGoalProgress, setActiveGoalProgress] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // New goal form states
  const [targetPercent, setTargetPercent] = useState(10);
  const [daysCount, setDaysCount] = useState(30);
  const [formLoading, setFormLoading] = useState(false);

  const fetchGoals = async () => {
    setLoading(true);
    setError(null);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      
      const goalsRes = await fetch('http://localhost:3001/api/v1/goals', { headers });
      const goalsData = await goalsRes.json();

      const progressRes = await fetch('http://localhost:3001/api/v1/goals/active/progress', { headers });
      const progressData = await progressRes.json();

      if (goalsRes.ok) setGoals(goalsData);
      if (progressRes.ok && progressData.hasActiveGoal) {
        setActiveGoalProgress(progressData);
      } else {
        setActiveGoalProgress(null);
      }
    } catch (err) {
      setError('Could not connect to API server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGoals();
  }, [token]);

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    setError(null);

    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + daysCount);

    try {
      const response = await fetch('http://localhost:3001/api/v1/goals', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          targetReductionPercent: targetPercent,
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || data.message || 'Goal creation failed');

      fetchGoals();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setFormLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 max-w-6xl mx-auto space-y-8 animate-pulse text-left">
        <div className="h-10 bg-slate-200 dark:bg-forest-900 rounded-lg w-1/4"></div>
        <div className="h-64 bg-slate-200 dark:bg-forest-900 rounded-2xl"></div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-8 text-left animate-fade-in">
      <div>
        <h1 className="text-3xl font-extrabold text-forest-900 dark:text-white mb-1">Carbon Reduction Goals</h1>
        <p className="text-sm text-slate-500 dark:text-forest-400">Set carbon target limits and track daily allowances.</p>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-950/20 border-l-4 border-red-500 p-4 rounded-xl text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Active Goal Progress Dashboard */}
      {activeGoalProgress ? (
        <div className="glass-panel p-8 rounded-3xl grid md:grid-cols-3 gap-8 items-center border-l-4 border-l-forest-500">
          <div className="md:col-span-2 space-y-6">
            <div className="flex items-center space-x-3 text-forest-700 dark:text-forest-400">
              <Target className="w-6 h-6 animate-bounce" />
              <span className="font-bold text-lg">Active Reduction Target</span>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-500 dark:text-forest-400 mb-1.5">
                <span>Current Status: {activeGoalProgress.isOnTrack ? '🌿 On Track' : '⚠️ Over Budget'}</span>
                <span>{activeGoalProgress.percentReductionAchieved.toFixed(1)}% reduction</span>
              </div>
              
              {/* Progress bar */}
              <div className="w-full bg-slate-200 dark:bg-forest-950 rounded-full h-4 overflow-hidden p-0.5">
                {(() => {
                  const pct = (activeGoalProgress.percentReductionAchieved / activeGoalProgress.goal.targetReductionPercent) * 100;
                  const roundedPct = Math.max(5, Math.min(100, Math.round(pct / 5) * 5)) as 5 | 10 | 15 | 20 | 25 | 30 | 35 | 40 | 45 | 50 | 55 | 60 | 65 | 70 | 75 | 80 | 85 | 90 | 95 | 100;
                  const widthClasses: Record<5 | 10 | 15 | 20 | 25 | 30 | 35 | 40 | 45 | 50 | 55 | 60 | 65 | 70 | 75 | 80 | 85 | 90 | 95 | 100, string> = {
                    5: 'w-[5%]',
                    10: 'w-[10%]',
                    15: 'w-[15%]',
                    20: 'w-[20%]',
                    25: 'w-[25%]',
                    30: 'w-[30%]',
                    35: 'w-[35%]',
                    40: 'w-[40%]',
                    45: 'w-[45%]',
                    50: 'w-[50%]',
                    55: 'w-[55%]',
                    60: 'w-[60%]',
                    65: 'w-[65%]',
                    70: 'w-[70%]',
                    75: 'w-[75%]',
                    80: 'w-[80%]',
                    85: 'w-[85%]',
                    90: 'w-[90%]',
                    95: 'w-[95%]',
                    100: 'w-full'
                  };
                  const widthClass = widthClasses[roundedPct] || 'w-[5%]';
                  return (
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${widthClass} ${
                        activeGoalProgress.isOnTrack ? 'bg-forest-500' : 'bg-red-500'
                      }`}
                    ></div>
                  );
                })()}
              </div>

              <div className="flex justify-between text-[10px] text-slate-400 dark:text-forest-500 mt-1.5">
                <span>Start: {new Date(activeGoalProgress.goal.startDate).toLocaleDateString()}</span>
                <span>Target goal: {activeGoalProgress.goal.targetReductionPercent}% reduction</span>
                <span>End: {new Date(activeGoalProgress.goal.endDate).toLocaleDateString()}</span>
              </div>
            </div>

            {/* Micro details */}
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="bg-slate-100/50 dark:bg-forest-900/40 p-3 rounded-xl">
                <span className="text-[10px] text-slate-500 dark:text-forest-400 block font-semibold">Baseline</span>
                <span className="text-sm font-extrabold text-slate-800 dark:text-forest-200">{activeGoalProgress.baselineDailyRate.toFixed(1)} kg/day</span>
              </div>
              <div className="bg-slate-100/50 dark:bg-forest-900/40 p-3 rounded-xl">
                <span className="text-[10px] text-slate-500 dark:text-forest-400 block font-semibold">Daily Budget</span>
                <span className="text-sm font-extrabold text-forest-750 dark:text-forest-300">{activeGoalProgress.targetDailyRate.toFixed(1)} kg/day</span>
              </div>
              <div className="bg-slate-100/50 dark:bg-forest-900/40 p-3 rounded-xl">
                <span className="text-[10px] text-slate-500 dark:text-forest-400 block font-semibold">Current Avg</span>
                <span className="text-sm font-extrabold text-slate-800 dark:text-forest-200">{activeGoalProgress.actualDailyRate.toFixed(1)} kg/day</span>
              </div>
            </div>
          </div>

          {/* Goal Days Remaining */}
          <div className="bg-slate-100 dark:bg-forest-950/60 border border-slate-200 dark:border-forest-850 rounded-2xl p-6 text-center self-stretch flex flex-col justify-center items-center">
            <Flame className="w-10 h-10 text-accent-gold mb-2 animate-pulse" />
            <span className="text-xs uppercase font-bold text-slate-500 dark:text-forest-400 tracking-wider">Goal Timeline</span>
            <div className="text-4xl font-extrabold text-forest-800 dark:text-forest-200 my-2">
              {activeGoalProgress.totalDays - activeGoalProgress.elapsedDays}
            </div>
            <span className="text-xs text-slate-500 dark:text-forest-400">days remaining</span>
          </div>
        </div>
      ) : (
        /* Setup Goal Panel */
        <div className="glass-panel p-8 rounded-3xl max-w-2xl">
          <div className="flex items-center space-x-3 text-forest-700 dark:text-forest-400 mb-6">
            <Plus className="w-6 h-6" />
            <span className="font-bold text-lg">Establish New Reduction Goal</span>
          </div>

          <form onSubmit={handleCreateGoal} className="space-y-6">
            {/* Target Reduction Slider */}
            <div>
              <label htmlFor="target-reduction-slider" className="text-sm font-semibold text-slate-700 dark:text-forest-300 mb-2 flex justify-between">
                <span>CO2 Reduction Target</span>
                <span className="text-forest-600 dark:text-forest-400 font-bold">{targetPercent}% below baseline</span>
              </label>
              <input
                id="target-reduction-slider"
                type="range"
                min="5"
                max="50"
                step="5"
                value={targetPercent}
                onChange={(e) => setTargetPercent(Number(e.target.value))}
                className="w-full h-2 bg-slate-200 dark:bg-forest-850 rounded-lg appearance-none cursor-pointer accent-forest-500"
              />
              <span className="text-[10px] text-slate-500 dark:text-forest-400 mt-1 block">
                Target is calculated against your average carbon logging footprint of the last 30 days.
              </span>
            </div>

            {/* Duration choices */}
            <div>
              <label className="text-sm font-semibold text-slate-700 dark:text-forest-300 block mb-2">
                Goal Duration
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[7, 30, 90].map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setDaysCount(days)}
                    className={`py-3 px-4 font-bold text-sm rounded-xl border transition-all ${
                      daysCount === days
                        ? 'bg-forest-100 border-forest-500 text-forest-750 dark:bg-forest-900 dark:text-forest-300'
                        : 'border-slate-200 dark:border-forest-850 hover:bg-slate-50 dark:hover:bg-forest-850 text-slate-700 dark:text-forest-200'
                    }`}
                  >
                    {days} Days
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={formLoading}
              className="w-full bg-forest-700 hover:bg-forest-600 dark:bg-forest-600 dark:hover:bg-forest-500 text-white font-semibold py-3 rounded-xl transition-all"
            >
              {formLoading ? 'Creating goal...' : 'Activate Carbon Reduction Goal'}
            </button>
          </form>
        </div>
      )}

      {/* Goal History Table */}
      <div className="glass-panel p-6 rounded-3xl">
        <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4">Goal Timeline History</h3>

        {goals.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-forest-400">No goals archived yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-forest-850 text-slate-500 dark:text-forest-400 font-semibold">
                  <th className="pb-3">Target Reduction</th>
                  <th className="pb-3">Start Date</th>
                  <th className="pb-3">End Date</th>
                  <th className="pb-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {goals.map((g) => (
                  <tr key={g.id} className="border-b border-slate-100 dark:border-forest-900/50 hover:bg-slate-100/50 dark:hover:bg-forest-900/10 transition-colors">
                    <td className="py-3 font-semibold text-slate-800 dark:text-white">
                      Reduce {g.targetReductionPercent}% emissions
                    </td>
                    <td className="py-3 text-slate-500 dark:text-forest-400">
                      {new Date(g.startDate).toLocaleDateString()}
                    </td>
                    <td className="py-3 text-slate-500 dark:text-forest-400">
                      {new Date(g.endDate).toLocaleDateString()}
                    </td>
                    <td className="py-3 text-right">
                      {g.status === 'COMPLETED' ? (
                        <span className="inline-flex items-center space-x-1 px-2.5 py-1 bg-green-50 dark:bg-green-950/20 text-green-700 dark:text-green-300 text-xs font-bold rounded-lg border border-green-200/50">
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Met</span>
                        </span>
                      ) : g.status === 'FAILED' ? (
                        <span className="inline-flex items-center space-x-1 px-2.5 py-1 bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-300 text-xs font-bold rounded-lg border border-red-200/50">
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Missed</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center space-x-1 px-2.5 py-1 bg-forest-100 dark:bg-forest-900/50 text-forest-750 dark:text-forest-300 text-xs font-bold rounded-lg border border-forest-550/20">
                          <span>Active</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
