import { useEffect, useState } from 'react';

const STORAGE_KEY = 'bp_theme';

// Saved choice first, otherwise follow the device's light/dark setting
function initialTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // storage can be blocked (private window): just use the device setting
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export default function useTheme() {
  const [theme, setTheme] = useState(initialTheme);

  // dark.css reacts to <html data-theme="dark">
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // not saved, but it still works until the page is closed
    }
  };

  return { theme, toggle };
}