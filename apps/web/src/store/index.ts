import { create } from 'zustand';

interface UserState {
  id: string;
  email: string;
  region: string;
  locale: string;
}

interface AuthStore {
  user: UserState | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setAuth: (user: UserState, token: string) => void;
  clearAuth: () => void;
  setLoading: (loading: boolean) => void;
}

export const useAuthStore = create<AuthStore>((set) => {
  // Read initial auth from localStorage if it exists
  const storedUser = localStorage.getItem('cw_user');
  const storedToken = localStorage.getItem('cw_token');
  
  let initialUser: UserState | null = null;
  if (storedUser) {
    try {
      initialUser = JSON.parse(storedUser);
    } catch {
      localStorage.removeItem('cw_user');
    }
  }

  return {
    user: initialUser,
    token: storedToken,
    isAuthenticated: !!storedToken,
    isLoading: false,
    setAuth: (user, token) => {
      localStorage.setItem('cw_user', JSON.stringify(user));
      localStorage.setItem('cw_token', token);
      set({ user, token, isAuthenticated: true });
    },
    clearAuth: () => {
      localStorage.removeItem('cw_user');
      localStorage.removeItem('cw_token');
      set({ user: null, token: null, isAuthenticated: false });
    },
    setLoading: (loading) => set({ isLoading: loading }),
  };
});

interface UIStore {
  isDarkMode: boolean;
  activeTab: 'dashboard' | 'logs' | 'insights' | 'chat' | 'goals' | 'report';
  toggleTheme: () => void;
  setActiveTab: (tab: 'dashboard' | 'logs' | 'insights' | 'chat' | 'goals' | 'report') => void;
}

export const useUIStore = create<UIStore>((set) => {
  // Determine initial dark mode preference
  const storedDark = localStorage.getItem('cw_dark');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const initialDark = storedDark ? storedDark === 'true' : prefersDark;

  // Apply class to HTML tag
  if (initialDark) {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }

  return {
    isDarkMode: initialDark,
    activeTab: 'dashboard',
    toggleTheme: () => set((state) => {
      const nextDark = !state.isDarkMode;
      localStorage.setItem('cw_dark', String(nextDark));
      if (nextDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      return { isDarkMode: nextDark };
    }),
    setActiveTab: (tab) => set({ activeTab: tab }),
  };
});
