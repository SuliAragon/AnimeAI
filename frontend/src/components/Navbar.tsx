import { Link, useLocation } from 'react-router-dom';
import { Layout, PieChart, Settings, Sparkles, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ThemeToggle } from './ThemeToggle';

export const Navbar = () => {
    const location = useLocation();
    const { t } = useTranslation();

    const isActive = (path: string) => location.pathname === path;

    return (
        <nav className="bg-white dark:bg-anime-gray border-b border-gray-200 dark:border-gray-700 px-6 py-4 sticky top-0 z-40">
            <div className="flex justify-between items-center max-w-7xl mx-auto">
                <div className="flex items-center gap-8">
                    <Link to="/" className="flex items-center gap-2">
                        <span className="ml-2 text-xl font-bold tracking-tight text-black dark:text-white">
                            Anime<span className="text-anime-orange">Agent</span>
                        </span>
                    </Link>

                    <div className="flex items-center gap-1">
                        <Link
                            to="/"
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors
                ${isActive('/') || isActive('/list') ? 'bg-anime-orange/10 text-anime-orange' : 'text-gray-600 hover:bg-gray-50'}`}
                        >
                            <Layout className="w-4 h-4" />
                            {t('navbar.myList')}
                        </Link>

                        <Link
                            to="/collections"
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors
                ${isActive('/collections') ? 'bg-anime-orange/10 text-anime-orange' : 'text-gray-600 hover:bg-gray-50'}`}
                        >
                            <Sparkles className="w-4 h-4" />
                            {t('navbar.collections', 'Collections')}
                        </Link>

                        <Link
                            to="/schedule"
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors
                ${isActive('/schedule') ? 'bg-anime-orange/10 text-anime-orange' : 'text-gray-600 hover:bg-gray-50'}`}
                        >
                            <Clock className="w-4 h-4" />
                            {t('navbar.schedule', 'Smart Schedule')}
                        </Link>

                        <Link
                            to="/stats"
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors
                ${isActive('/stats') ? 'bg-anime-orange/10 text-anime-orange' : 'text-gray-600 hover:bg-gray-50'}`}
                        >
                            <PieChart className="w-4 h-4" />
                            {t('navbar.stats')}
                        </Link>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <Link
                        to="/settings"
                        className={`p-2 rounded-lg transition-colors
                ${isActive('/settings') ? 'bg-anime-orange/10 text-anime-orange' : 'text-gray-400 hover:bg-gray-50 hover:text-gray-600 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200'}`}
                    >
                        <Settings className="w-5 h-5" />
                    </Link>
                    <div className="border-l border-gray-200 dark:border-gray-700 pl-4 flex items-center gap-2">
                        <ThemeToggle />
                        <LanguageSwitcher />
                    </div>
                </div>
            </div>
        </nav>
    );
};
