import { createContext, useContext } from 'react';

export type Theme = 'dark' | 'light' | 'system';
export type ThemeOrigin = { x: number; y: number };

type ThemeProviderState = {
  theme: Theme;
  setTheme: (theme: Theme, origin?: ThemeOrigin) => void;
  /** Shows light whatever the saved theme is, without changing it. */
  setAlwaysLight: (alwaysLight: boolean) => void;
};

const initialState: ThemeProviderState = {
  theme: 'system',
  setTheme: () => null,
  setAlwaysLight: () => null,
};

export const ThemeProviderContext = createContext<ThemeProviderState>(initialState);

export const useTheme = () => {
  const context = useContext(ThemeProviderContext);

  if (context === undefined) throw new Error('useTheme must be used within a ThemeProvider');

  return context;
};
