import React, { useState, useEffect } from 'react';
import { FileSpreadsheet, Download, Calendar, ShieldCheck, Check } from 'lucide-react';

interface ReportProps {
  token: string;
}

export const Report: React.FC<ReportProps> = ({ token }) => {
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1); // 1-indexed

  // Preview states
  const [previewData, setPreviewData] = useState<any>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  
  const [exportLoading, setExportLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchPreview = async () => {
    setPreviewLoading(true);
    setError(null);
    try {
      const from = new Date(selectedYear, selectedMonth - 1, 1).toISOString();
      const to = new Date(selectedYear, selectedMonth, 0, 23, 59, 59, 999).toISOString();
      
      const response = await fetch(
        `http://localhost:3001/api/v1/logs/dashboard/summary?from=${from}&to=${to}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not fetch monthly preview');
      
      setPreviewData(data.totals);
    } catch (err: any) {
      setError(err.message || 'Error fetching monthly summary.');
    } finally {
      setPreviewLoading(false);
    }
  };

  useEffect(() => {
    fetchPreview();
  }, [selectedYear, selectedMonth, token]);

  const handleExport = async (e: React.FormEvent) => {
    e.preventDefault();
    setExportLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const response = await fetch(
        `http://localhost:3001/api/v1/report/export?year=${selectedYear}&month=${selectedMonth}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || errorData.message || 'Excel export failed');
      }

      // Read binary buffer as blob
      const blob = await response.blob();
      
      // Create temporary download URL
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      const monthStr = String(selectedMonth).padStart(2, '0');
      link.setAttribute('download', `carbonwise-report-${selectedYear}-${monthStr}.xlsx`);
      
      document.body.appendChild(link);
      link.click();
      
      // Cleanup
      link.parentNode?.removeChild(link);
      window.URL.revokeObjectURL(url);

      setSuccessMsg('Excel report compiled and downloaded successfully!');
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err: any) {
      setError(err.message || 'Could not compile monthly report.');
    } finally {
      setExportLoading(false);
    }
  };

  const years = [2024, 2025, 2026];
  const months = [
    { value: 1, name: 'January' },
    { value: 2, name: 'February' },
    { value: 3, name: 'March' },
    { value: 4, name: 'April' },
    { value: 5, name: 'May' },
    { value: 6, name: 'June' },
    { value: 7, name: 'July' },
    { value: 8, name: 'August' },
    { value: 9, name: 'September' },
    { value: 10, name: 'October' },
    { value: 11, name: 'November' },
    { value: 12, name: 'December' },
  ];

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-8 text-left animate-fade-in">
      <div>
        <h1 className="text-3xl font-extrabold text-forest-900 dark:text-white mb-1">Monthly Audit Reports</h1>
        <p className="text-sm text-slate-500 dark:text-forest-400">Generate and export verified carbon aggregates into Excel worksheets.</p>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-950/20 border-l-4 border-red-500 p-4 rounded-xl text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="bg-green-50 dark:bg-green-950/20 border-l-4 border-green-500 p-4 rounded-xl text-green-750 dark:text-green-300 text-sm flex items-center space-x-2">
          <Check className="w-5 h-5 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
        {/* Selection Pane */}
        <div className="glass-panel p-6 rounded-3xl space-y-6">
          <div className="flex items-center space-x-2.5 text-forest-700 dark:text-forest-400">
            <Calendar className="w-5 h-5" />
            <span className="font-bold text-sm">Select Target Period</span>
          </div>

          <form onSubmit={handleExport} className="space-y-4">
            <div>
              <label htmlFor="year-select" className="text-xs font-semibold text-slate-500 dark:text-forest-400 block mb-1">
                Year
              </label>
              <select
                id="year-select"
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="block w-full px-3 py-2.5 border border-slate-200 dark:border-forest-850 rounded-xl bg-slate-50 dark:bg-forest-900 text-slate-800 dark:text-white text-sm"
              >
                {years.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="month-select" className="text-xs font-semibold text-slate-500 dark:text-forest-400 block mb-1">
                Month
              </label>
              <select
                id="month-select"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="block w-full px-3 py-2.5 border border-slate-200 dark:border-forest-850 rounded-xl bg-slate-50 dark:bg-forest-900 text-slate-800 dark:text-white text-sm"
              >
                {months.map((m) => (
                  <option key={m.value} value={m.value}>{m.name}</option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={exportLoading || (previewData && previewData.totalCO2Kg === 0)}
              className="w-full bg-forest-700 hover:bg-forest-600 dark:bg-forest-600 dark:hover:bg-forest-500 text-white font-semibold py-3 rounded-xl flex items-center justify-center space-x-2 transition-all disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>{exportLoading ? 'Compiling Excel...' : 'Download Excel'}</span>
            </button>
          </form>
        </div>

        {/* Audit Preview Panel */}
        <div className="glass-panel p-6 rounded-3xl col-span-2 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-forest-850 pb-4">
            <div className="flex items-center space-x-2.5 text-forest-700 dark:text-forest-400">
              <FileSpreadsheet className="w-5 h-5" />
              <span className="font-bold text-sm">Sheet Audit Preview</span>
            </div>
            
            <span className="text-xs font-bold text-slate-500 dark:text-forest-400">
              {months.find(m => m.value === selectedMonth)?.name} {selectedYear}
            </span>
          </div>

          {previewLoading ? (
            <div className="h-44 flex items-center justify-center text-slate-400">Loading Preview Stats...</div>
          ) : previewData ? (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div className="bg-slate-100/50 dark:bg-forest-900/40 p-3.5 rounded-xl col-span-2">
                  <span className="text-[10px] text-slate-500 dark:text-forest-400 block font-semibold mb-1">TOTAL FOOTPRINT</span>
                  <span className="text-2xl font-extrabold text-forest-800 dark:text-forest-200">
                    {previewData.totalCO2Kg.toFixed(1)} kg CO2e
                  </span>
                </div>
                <div className="bg-slate-100/50 dark:bg-forest-900/40 p-3.5 rounded-xl">
                  <span className="text-[10px] text-slate-500 dark:text-forest-400 block font-semibold mb-1">TRANSPORT</span>
                  <span className="text-base font-bold text-slate-800 dark:text-forest-200">
                    {previewData.byCategory.TRANSPORT.toFixed(1)} kg
                  </span>
                </div>
                <div className="bg-slate-100/50 dark:bg-forest-900/40 p-3.5 rounded-xl">
                  <span className="text-[10px] text-slate-500 dark:text-forest-400 block font-semibold mb-1">HOUSEHOLD POWER</span>
                  <span className="text-base font-bold text-slate-800 dark:text-forest-200">
                    {previewData.byCategory.ENERGY.toFixed(1)} kg
                  </span>
                </div>
              </div>

              <div className="border-t border-slate-100 dark:border-forest-850 pt-4 flex items-center space-x-3 text-xs text-slate-500 dark:text-forest-400">
                <ShieldCheck className="w-5 h-5 text-forest-500 flex-shrink-0" />
                <p>Workbook contains separate worksheets: **Summary Metrics**, **Activity Logs Table**, and **AI Coach Suggestions**. Fully compliant with Excel 2007+ (.xlsx).</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-400">Select a month to load preview audits.</p>
          )}
        </div>
      </div>
    </div>
  );
};
