import { FiSun, FiMoon } from 'react-icons/fi';
import { useThemeStore } from '@/store/themeStore';

export function ThemeToggle() {
  const { theme, toggleTheme } = useThemeStore();

  return (
    <button
      onClick={toggleTheme}
      className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-elevated transition-colors"
      aria-label="Toggle theme"
    >
      {theme === 'light' ? (
        <FiMoon className="w-5 h-5 text-gray-700 dark:text-dark-text-primary" />
      ) : (
        <FiSun className="w-5 h-5 text-gray-700 dark:text-dark-text-primary" />
      )}
    </button>
  );
}
