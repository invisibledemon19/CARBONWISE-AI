import React, { useState } from 'react';
import { Leaf, AlertCircle, ArrowLeft } from 'lucide-react';
import { useAuthStore } from '../store/index';

interface AuthPageProps {
  initialMode: 'login' | 'register';
  onBack: () => void;
  onSuccess: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ initialMode, onBack, onSuccess }) => {
  const { setAuth } = useAuthStore();
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  
  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [region, setRegion] = useState('US');
  const [locale, setLocale] = useState('en');
  
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const baseUrl = 'http://localhost:3001/api/v1/auth';
    const endpoint = mode === 'register' ? '/register' : '/login';
    const payload = mode === 'register'
      ? { email, password, region, locale }
      : { email, password };

    try {
      const response = await fetch(`${baseUrl}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || data.message || 'Authentication failed');
      }

      // Save credentials in Zustand
      setAuth(data.user, data.accessToken);
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Server error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-forest-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 transition-colors duration-300">
      <div className="absolute top-6 left-6">
        <button
          onClick={onBack}
          className="flex items-center space-x-2 text-sm text-slate-500 dark:text-forest-400 hover:text-forest-600 dark:hover:text-forest-200 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center text-forest-800 dark:text-forest-200">
          <Leaf className="w-10 h-10 fill-current text-forest-600 animate-pulse" />
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-forest-900 dark:text-white">
          {mode === 'register' ? 'Create your eco account' : 'Welcome back to CarbonWise'}
        </h2>
        <p className="mt-2 text-center text-sm text-slate-600 dark:text-forest-400">
          Or{' '}
          <button
            onClick={() => {
              setError(null);
              setMode(mode === 'register' ? 'login' : 'register');
            }}
            className="font-medium text-forest-600 dark:text-forest-400 hover:text-forest-500 dark:hover:text-forest-300"
          >
            {mode === 'register' ? 'sign in to your existing account' : 'register a new account'}
          </button>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="glass-panel py-8 px-4 sm:rounded-3xl sm:px-10 shadow-sm border border-slate-200 dark:border-forest-800/20">
          <form className="space-y-6" onSubmit={handleSubmit}>
            {error && (
              <div className="bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 p-4 rounded-xl flex items-start space-x-3 text-red-700 dark:text-red-300">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <span className="text-xs font-medium leading-relaxed">{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-semibold text-slate-700 dark:text-forest-300">
                Email address
              </label>
              <div className="mt-1">
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="appearance-none block w-full px-4 py-3 border border-slate-200 dark:border-forest-800 rounded-xl shadow-sm bg-white dark:bg-forest-900 placeholder-slate-400 text-slate-900 dark:text-white focus:outline-none focus:ring-forest-500 focus:border-forest-500 sm:text-sm"
                  placeholder="name@example.com"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-semibold text-slate-700 dark:text-forest-300">
                Password
              </label>
              <div className="mt-1">
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="appearance-none block w-full px-4 py-3 border border-slate-200 dark:border-forest-800 rounded-xl shadow-sm bg-white dark:bg-forest-900 placeholder-slate-400 text-slate-900 dark:text-white focus:outline-none focus:ring-forest-500 focus:border-forest-500 sm:text-sm"
                  placeholder="••••••••"
                />
              </div>
              {mode === 'register' && (
                <span className="text-[10px] text-slate-500 dark:text-forest-400 block mt-1.5">
                  Must contain at least 8 characters.
                </span>
              )}
            </div>

            {mode === 'register' && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="region" className="block text-sm font-semibold text-slate-700 dark:text-forest-300">
                    Region (ISO 2-letter)
                  </label>
                  <input
                    id="region"
                    name="region"
                    type="text"
                    maxLength={2}
                    required
                    value={region}
                    onChange={(e) => setRegion(e.target.value.toUpperCase())}
                    className="appearance-none block w-full px-4 py-3 border border-slate-200 dark:border-forest-800 rounded-xl shadow-sm bg-white dark:bg-forest-900 placeholder-slate-400 text-slate-900 dark:text-white focus:outline-none focus:ring-forest-500"
                    placeholder="US"
                  />
                </div>
                <div>
                  <label htmlFor="locale" className="block text-sm font-semibold text-slate-700 dark:text-forest-300">
                    Language Locale
                  </label>
                  <select
                    id="locale"
                    name="locale"
                    value={locale}
                    onChange={(e) => setLocale(e.target.value)}
                    className="block w-full px-4 py-3 border border-slate-200 dark:border-forest-800 rounded-xl shadow-sm bg-white dark:bg-forest-900 text-slate-900 dark:text-white focus:outline-none focus:ring-forest-500"
                  >
                    <option value="en">English</option>
                    <option value="hi">Hindi (हिन्दी)</option>
                    <option value="es">Spanish (Español)</option>
                  </select>
                </div>
              </div>
            )}

            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-sm text-sm font-semibold text-white bg-forest-700 hover:bg-forest-600 dark:bg-forest-600 dark:hover:bg-forest-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-forest-500 transition-colors disabled:opacity-50"
              >
                {loading ? 'Processing...' : mode === 'register' ? 'Register Account' : 'Sign In'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
