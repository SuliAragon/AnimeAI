import React from 'react';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';

const languages = [
    { code: 'es', name: 'Español' },
    { code: 'en', name: 'English' },
    { code: 'fr', name: 'Français' },
    { code: 'de', name: 'Deutsch' },
    { code: 'ja', name: '日本語' },
];

export const LanguageSwitcher: React.FC = () => {
    const { i18n } = useTranslation();

    return (
        <div className="relative group">
            <button className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors flex items-center gap-2 text-gray-600 dark:text-gray-400">
                <Globe size={20} />
                <span className="text-sm font-medium uppercase">{i18n.language.split('-')[0]}</span>
            </button>

            <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-anime-gray rounded-xl shadow-xl border border-gray-100 dark:border-gray-700 py-2 hidden group-hover:block z-50">
                {languages.map((lang) => (
                    <button
                        key={lang.code}
                        onClick={() => i18n.changeLanguage(lang.code)}
                        className={`w-full text-left px-4 py-2 text-sm hover:bg-anime-cream dark:hover:bg-gray-800 transition-colors flex items-center justify-between ${i18n.language.startsWith(lang.code) ? 'text-indigo-600 dark:text-indigo-400 font-medium' : 'text-gray-600 dark:text-gray-400'
                            }`}
                    >
                        {lang.name}
                        {i18n.language.startsWith(lang.code) && <span>✓</span>}
                    </button>
                ))}
            </div>
        </div>
    );
};
