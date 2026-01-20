import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeProvider';

export const ThemeToggle = () => {
    const { theme, toggleTheme } = useTheme();

    return (
        <button
            onClick={toggleTheme}
            className={`p-2 rounded-lg transition-colors ${theme === 'dark'
                ? 'text-yellow-400 hover:bg-white/10'
                : 'text-gray-400 hover:bg-gray-100 hover:text-gray-600'
                }`}
            aria-label="Toggle theme"
        >
            {theme === 'dark' ? (
                <Sun className="w-5 h-5" />
            ) : (
                <Moon className="w-5 h-5" />
            )}
        </button>
    );
};
