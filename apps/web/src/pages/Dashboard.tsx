import React, { useEffect, useState } from 'react';
import { Plus, HelpCircle, Activity, Trash2, TrendingDown, Target } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, PieChart, Pie, Cell } from 'recharts';
import { EMISSION_FACTORS } from '../components/ui/constants/emissionFactors';
import type { Category } from '@cw/types';

interface DashboardProps {
  token: string;
}

export const Dashboard: React.FC<DashboardProps> = ({ token }) => {
  
  // Dashboard states
  const [summary, setSummary] = useState<any>(null);
  const [trend, setTrend] = useState<any[]>([]);
  const [compare, setCompare] = useState<any>(null);
  const [goal, setGoal] = useState<any>(null);
  const [recentLogs, setRecentLogs] = useState<any[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Logging Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [category, setCategory] = useState<'TRANSPORT' | 'ENERGY' | 'DIET' | 'SHOPPING'>('TRANSPORT');
  const [activityKey, setActivityKey] = useState('car_petrol');
  const [quantity, setQuantity] = useState(10);
  const [notes, setNotes] = useState('');
  const [logDate, setLogDate] = useState(new Date().toISOString().split('T')[0]);
  const [modalLoading, setModalLoading] = useState(false);

  // Activity list depending on selected category
  const activityOptions = EMISSION_FACTORS[category] || {};

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      
      // Fetch Dashboard Summary
      const summaryRes = await fetch('http://localhost:3001/api/v1/logs/dashboard/summary', { headers });
      const summaryData = await summaryRes.json();

      // Fetch Trend
      const trendRes = await fetch('http://localhost:3001/api/v1/logs/dashboard/trend?days=7', { headers });
      const trendData = await trendRes.json();

      // Fetch Compare stats
      const compareRes = await fetch('http://localhost:3001/api/v1/logs/dashboard/compare', { headers });
      const compareData = await compareRes.json();

      // Fetch Active Goal
      const goalRes = await fetch('http://localhost:3001/api/v1/goals/active/progress', { headers });
      const goalData = await goalRes.json();

      // Fetch Recent Logs
      const logsRes = await fetch('http://localhost:3001/api/v1/logs', { headers });
      const logsData = await logsRes.json();

      if (summaryRes.ok) setSummary(summaryData);
      if (trendRes.ok) setTrend(trendData.trend || []);
      if (compareRes.ok) setCompare(compareData);
      if (goalRes.ok && goalData.hasActiveGoal) setGoal(goalData);
      if (logsRes.ok) setRecentLogs(logsData.slice(0, 5)); // show top 5 recent logs
    } catch (err) {
      setError('Could not connect to API server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  // Handle logging form submit
  const handleLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);
    try {
      const response = await fetch('http://localhost:3001/api/v1/logs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          category,
          activityKey,
          quantity: Number(quantity),
          notes,
          loggedAt: new Date(logDate!).toISOString(),
        }),
      });

      if (!response.ok) throw new Error('Failed to create emission log');
      
      // Reset modal and refetch dashboard data
      setIsModalOpen(false);
      setNotes('');
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Log creation error');
    } finally {
      setModalLoading(false);
    }
  };

  // Handle log deletion
  const handleDeleteLog = async (logId: string) => {
    if (!confirm('Are you sure you want to delete this activity log?')) return;
    try {
      const response = await fetch(`http://localhost:3001/api/v1/logs/${logId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        fetchData();
      }
    } catch (err) {
      alert('Delete log failed');
    }
  };

  // Set default activity key when category changes
  useEffect(() => {
    const keys = Object.keys(EMISSION_FACTORS[category] || {});
    if (keys[0]) setActivityKey(keys[0]);
  }, [category]);

  if (loading) {
    return (
      <div className="p-8 max-w-6xl mx-auto space-y-8 animate-pulse text-left">
        <div className="h-10 bg-slate-200 dark:bg-forest-900 rounded-lg w-1/4"></div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="h-28 bg-slate-200 dark:bg-forest-900 rounded-2xl"></div>
          <div className="h-28 bg-slate-200 dark:bg-forest-900 rounded-2xl"></div>
          <div className="h-28 bg-slate-200 dark:bg-forest-900 rounded-2xl"></div>
          <div className="h-28 bg-slate-200 dark:bg-forest-900 rounded-2xl"></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-72 bg-slate-200 dark:bg-forest-900 rounded-2xl col-span-2"></div>
          <div className="h-72 bg-slate-200 dark:bg-forest-900 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  // Build pie chart data
  const pieData = summary
    ? Object.entries(summary.totals.byCategory).map(([name, value]) => ({
        name,
        value: Number(value),
      })).filter(item => item.value > 0)
    : [];

  const COLORS = ['#1B4332', '#40916C', '#74C69D', '#FF6B6B'];

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-8 text-left animate-fade-in">
      {/* Header bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-forest-900 dark:text-white mb-1">Eco Dashboard</h1>
          <p className="text-sm text-slate-500 dark:text-forest-400">Instantly audit your personal carbon footprint.</p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-forest-750 hover:bg-forest-650 dark:bg-forest-600 dark:hover:bg-forest-500 text-white font-semibold px-5 py-3 rounded-2xl flex items-center space-x-2 transition-all shadow-md"
        >
          <Plus className="w-5 h-5" />
          <span>Log Green Activity</span>
        </button>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-950/20 border-l-4 border-red-500 p-4 rounded-xl text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Total CO2 */}
        <div className="glass-panel p-6 rounded-3xl flex items-center justify-between">
          <div>
            <span className="text-xs uppercase font-semibold text-slate-500 dark:text-forest-400 block mb-1">
              Monthly Emissions
            </span>
            <span className="text-3xl font-extrabold text-forest-800 dark:text-forest-200">
              {summary ? summary.totals.totalCO2Kg.toFixed(1) : '0.0'}
            </span>
            <span className="text-xs font-semibold text-slate-500 dark:text-forest-400 ml-1">kg CO2e</span>
          </div>
          <div className="w-12 h-12 bg-forest-100 dark:bg-forest-900 rounded-full flex items-center justify-center text-forest-600 dark:text-forest-400">
            <Activity className="w-6 h-6" />
          </div>
        </div>

        {/* User Daily Avg */}
        <div className="glass-panel p-6 rounded-3xl flex items-center justify-between">
          <div>
            <span className="text-xs uppercase font-semibold text-slate-500 dark:text-forest-400 block mb-1">
              Daily Avg CO2
            </span>
            <span className="text-3xl font-extrabold text-forest-800 dark:text-forest-200">
              {compare ? compare.userTotalKg.toFixed(1) : '0.0'}
            </span>
            <span className="text-xs font-semibold text-slate-500 dark:text-forest-400 ml-1">kg/day</span>
          </div>
          <div className="w-12 h-12 bg-forest-100 dark:bg-forest-900 rounded-full flex items-center justify-center text-forest-600 dark:text-forest-400">
            <TrendingDown className="w-6 h-6" />
          </div>
        </div>

        {/* Global delta comparison */}
        <div className="glass-panel p-6 rounded-3xl flex items-center justify-between">
          <div>
            <span className="text-xs uppercase font-semibold text-slate-500 dark:text-forest-400 block mb-1">
              vs. National Avg
            </span>
            <div className="flex items-baseline space-x-1">
              <span className={`text-3xl font-extrabold ${compare?.percentDiffNational <= 0 ? 'text-forest-600' : 'text-red-500'}`}>
                {compare ? `${compare.percentDiffNational > 0 ? '+' : ''}${compare.percentDiffNational}%` : '0%'}
              </span>
            </div>
            <span className="text-[10px] text-slate-500 dark:text-forest-400 block">
              National target: 14.5 kg/day
            </span>
          </div>
          <div className="w-12 h-12 bg-forest-100 dark:bg-forest-900 rounded-full flex items-center justify-center text-forest-600 dark:text-forest-400">
            <HelpCircle className="w-6 h-6" />
          </div>
        </div>

        {/* Active Goal */}
        <div className="glass-panel p-6 rounded-3xl flex items-center justify-between">
          <div>
            <span className="text-xs uppercase font-semibold text-slate-500 dark:text-forest-400 block mb-1">
              Goal Status
            </span>
            <span className="text-lg font-bold text-forest-800 dark:text-forest-200 block">
              {goal ? `Target: -${goal.goal.targetReductionPercent}%` : 'No active goal'}
            </span>
            <span className="text-xs text-slate-500 dark:text-forest-400">
              {goal ? (goal.isOnTrack ? '🌿 On track' : '⚠️ Over budget') : 'Set one in Goals tab'}
            </span>
          </div>
          <div className="w-12 h-12 bg-forest-100 dark:bg-forest-900 rounded-full flex items-center justify-center text-forest-600 dark:text-forest-400">
            <Target className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Visualizations Charts Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Trend Line Chart */}
        <div className="glass-panel p-6 rounded-3xl col-span-2">
          <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4">Carbon Footprint Trend (Last 7 Days)</h3>
          <div className="h-64">
            {trend.length === 0 ? (
              <div className="flex items-center justify-center h-full text-slate-400">No data tracked yet.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trend}>
                  <XAxis dataKey="date" stroke="#888888" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#888888" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '12px', background: '#ffffff', color: '#081C15' }} />
                  <Line type="monotone" dataKey="co2Kg" name="CO2 (kg)" stroke="#52B788" strokeWidth={3} activeDot={{ r: 8 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Category Share Pie Chart */}
        <div className="glass-panel p-6 rounded-3xl">
          <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4">Category Footprint Share</h3>
          <div className="h-64 flex flex-col items-center justify-center">
            {pieData.length === 0 ? (
              <div className="text-slate-400">No logs for current period.</div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height="80%">
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                      {pieData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex flex-wrap gap-3 justify-center text-xs mt-2">
                  {pieData.map((entry, index) => {
                    const colorClasses = ['bg-forest-800', 'bg-forest-600', 'bg-forest-400', 'bg-accent-rose'];
                    const dotColorClass = colorClasses[index % colorClasses.length];
                    return (
                      <span key={entry.name} className="flex items-center space-x-1.5">
                        <span className={`w-2.5 h-2.5 rounded-full ${dotColorClass}`}></span>
                        <span className="text-slate-600 dark:text-forest-300 font-semibold">{entry.name}</span>
                      </span>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity Table */}
      <div className="glass-panel p-6 rounded-3xl">
        <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4">Recent Activity Logs</h3>
        
        {recentLogs.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-forest-400">You haven't logged any activities yet. Click "Log Green Activity" to start.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-forest-850 text-slate-500 dark:text-forest-400 font-semibold">
                  <th className="pb-3">Date</th>
                  <th className="pb-3">Category</th>
                  <th className="pb-3">Activity</th>
                  <th className="pb-3">Quantity</th>
                  <th className="pb-3 text-right">CO2 Footprint</th>
                  <th className="pb-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {recentLogs.map((log) => {
                  const factorDetails = EMISSION_FACTORS[log.category as Category]?.[log.activityKey];
                  return (
                    <tr key={log.id} className="border-b border-slate-100 dark:border-forest-900/50 hover:bg-slate-100/50 dark:hover:bg-forest-900/10 transition-colors">
                      <td className="py-3 text-slate-500 dark:text-forest-400">
                        {new Date(log.loggedAt).toLocaleDateString()}
                      </td>
                      <td className="py-3">
                        <span className="px-2 py-1 bg-forest-100 dark:bg-forest-900 text-forest-750 dark:text-forest-300 text-xs font-bold rounded-lg">
                          {log.category}
                        </span>
                      </td>
                      <td className="py-3 font-semibold text-slate-800 dark:text-white">
                        {factorDetails?.name || log.activityKey}
                      </td>
                      <td className="py-3 text-slate-600 dark:text-forest-300">
                        {log.quantity} {factorDetails?.unit || ''}
                      </td>
                      <td className="py-3 text-right font-bold text-forest-700 dark:text-forest-300">
                        {log.co2Kg.toFixed(2)} kg
                      </td>
                      <td className="py-3 text-center">
                        <button
                          onClick={() => handleDeleteLog(log.id)}
                          className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
                          aria-label="Delete log"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Logging Modal Dialog */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-forest-900 border border-slate-200 dark:border-forest-850 rounded-3xl p-6 w-full max-w-md shadow-2xl animate-fade-in text-left">
            <h3 className="text-xl font-bold text-slate-950 dark:text-white mb-4">Log Green Activity</h3>

            <form onSubmit={handleLogSubmit} className="space-y-4">
              {/* Category selector */}
              <div>
                <label className="text-xs font-semibold text-slate-500 dark:text-forest-400 block mb-1">
                  Category
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['TRANSPORT', 'ENERGY', 'DIET', 'SHOPPING'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all ${
                        category === cat
                          ? 'bg-forest-100 border-forest-500 text-forest-750 dark:bg-forest-900 dark:text-forest-300'
                          : 'border-slate-200 dark:border-forest-850 hover:bg-slate-100 dark:hover:bg-forest-850 text-slate-600 dark:text-forest-300'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Activity key dropdown */}
              <div>
                <label htmlFor="activity-type-select" className="text-xs font-semibold text-slate-500 dark:text-forest-400 block mb-1">
                  Activity Type
                </label>
                <select
                  id="activity-type-select"
                  value={activityKey}
                  onChange={(e) => setActivityKey(e.target.value)}
                  className="block w-full px-3 py-2.5 border border-slate-200 dark:border-forest-850 rounded-xl bg-slate-50 dark:bg-forest-900 text-slate-800 dark:text-white focus:outline-none focus:ring-forest-500 text-sm"
                >
                  {Object.entries(activityOptions).map(([key, def]: [string, any]) => (
                    <option key={key} value={key}>
                      {def.name} ({def.factor} kg CO2e/{def.unit})
                    </option>
                  ))}
                </select>
              </div>

              {/* Quantity Input */}
              <div>
                <label htmlFor="quantity-input" className="text-xs font-semibold text-slate-500 dark:text-forest-400 block mb-1">
                  Quantity ({activityOptions[activityKey]?.unit || ''})
                </label>
                <input
                  id="quantity-input"
                  type="number"
                  required
                  min={0.01}
                  step={0.01}
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="block w-full px-3 py-2.5 border border-slate-200 dark:border-forest-850 rounded-xl bg-slate-50 dark:bg-forest-900 text-slate-800 dark:text-white focus:outline-none text-sm"
                />
              </div>

              {/* Date Input */}
              <div>
                <label htmlFor="date-logged-input" className="text-xs font-semibold text-slate-500 dark:text-forest-400 block mb-1">
                  Date Logged
                </label>
                <input
                  id="date-logged-input"
                  type="date"
                  required
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value)}
                  className="block w-full px-3 py-2.5 border border-slate-200 dark:border-forest-850 rounded-xl bg-slate-50 dark:bg-forest-900 text-slate-800 dark:text-white focus:outline-none text-sm"
                />
              </div>

              {/* Notes */}
              <div>
                <label htmlFor="notes-input" className="text-xs font-semibold text-slate-500 dark:text-forest-400 block mb-1">
                  Notes (Optional)
                </label>
                <input
                  id="notes-input"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="block w-full px-3 py-2.5 border border-slate-200 dark:border-forest-850 rounded-xl bg-slate-50 dark:bg-forest-900 text-slate-800 dark:text-white focus:outline-none text-sm"
                  placeholder="e.g., Carpool with John, cooked vegan lasagna"
                />
              </div>

              {/* Dialog buttons */}
              <div className="flex space-x-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 border border-slate-200 dark:border-forest-850 hover:bg-slate-50 dark:hover:bg-forest-850 text-slate-700 dark:text-forest-200 font-semibold py-2.5 rounded-xl text-center text-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="flex-1 bg-forest-700 hover:bg-forest-600 dark:bg-forest-600 dark:hover:bg-forest-500 text-white font-semibold py-2.5 rounded-xl text-center text-sm transition-colors"
                >
                  {modalLoading ? 'Saving...' : 'Save Log'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
