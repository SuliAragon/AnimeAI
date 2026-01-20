import React, { useEffect } from 'react';
import { useStore } from '../store';
import { PieChart, List, CheckCircle, XCircle, PlayCircle, Eye, Crown } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export const AnalyticsView: React.FC = () => {
    const { t } = useTranslation();
    const { stats, fetchStats } = useStore();

    useEffect(() => {
        fetchStats();
    }, [fetchStats]);

    // Calculate completion rate
    const completionRate = stats.total > 0
        ? Math.round((stats.completed / (stats.total - stats.plan_to_watch)) * 100) || 0
        : 0;

    return (
        <div className="bg-white dark:bg-anime-gray rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700 mb-6 transition-all hover:shadow-md">
            <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-6 flex items-center gap-2">
                <PieChart className="text-anime-orange" />
                {t('stats.analytics')}
            </h2>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div className="bg-anime-cream dark:bg-gray-800 p-4 rounded-xl flex flex-col items-center justify-center border border-gray-100 dark:border-gray-700">
                    <span className="text-gray-500 dark:text-gray-400 text-xs uppercase font-bold mb-2 tracking-wider">{t('stats.totalSaved')}</span>
                    <span className="text-3xl font-black text-gray-900 dark:text-white">{stats.total}</span>
                    <List size={18} className="text-gray-400 mt-2" />
                </div>

                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl flex flex-col items-center justify-center border-l-4 border-anime-orange shadow-sm">
                    <span className="text-gray-500 dark:text-gray-400 text-xs uppercase font-bold mb-2 tracking-wider">{t('status.planToWatch')}</span>
                    <span className="text-3xl font-black text-gray-900 dark:text-white">{stats.plan_to_watch}</span>
                    <Eye size={18} className="text-anime-orange mt-2" />
                </div>

                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl flex flex-col items-center justify-center border-l-4 border-green-500 shadow-sm">
                    <span className="text-gray-500 dark:text-gray-400 text-xs uppercase font-bold mb-2 tracking-wider">{t('status.watching')}</span>
                    <span className="text-3xl font-black text-gray-900 dark:text-white">{stats.watching}</span>
                    <PlayCircle size={18} className="text-green-500 mt-2" />
                </div>

                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl flex flex-col items-center justify-center border-l-4 border-yellow-500 shadow-sm">
                    <span className="text-gray-500 dark:text-gray-400 text-xs uppercase font-bold mb-2 tracking-wider">{t('status.completed')}</span>
                    <span className="text-3xl font-black text-gray-900 dark:text-white">{stats.completed}</span>
                    <CheckCircle size={18} className="text-yellow-500 mt-2" />
                </div>

                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl flex flex-col items-center justify-center border-l-4 border-red-500 shadow-sm">
                    <span className="text-gray-500 dark:text-gray-400 text-xs uppercase font-bold mb-2 tracking-wider">{t('status.dropped')}</span>
                    <span className="text-3xl font-black text-gray-900 dark:text-white">{stats.dropped}</span>
                    <XCircle size={18} className="text-red-500 mt-2" />
                </div>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Rating Distribution */}
                <div className="bg-anime-cream dark:bg-gray-800 p-4 rounded-xl border border-gray-100 dark:border-gray-700">
                    <h3 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-4 uppercase tracking-wider">{t('stats.ratingDistribution')}</h3>
                    <div className="space-y-3">
                        {[5, 4, 3, 2, 1].map((star) => {
                            const count = stats.rating_distribution?.[star] || 0;
                            const totalRated = Object.values(stats.rating_distribution || {}).reduce((a, b) => a + b, 0) || 1;
                            const percentage = Math.round((count / totalRated) * 100);

                            return (
                                <div key={star} className="flex items-center gap-3">
                                    <span className="w-8 text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center gap-1">
                                        {star} <span className="text-yellow-400">★</span>
                                    </span>
                                    <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                                        <div
                                            className="bg-yellow-400 h-2 rounded-full"
                                            style={{ width: `${percentage}%` }}
                                        ></div>
                                    </div>
                                    <span className="w-8 text-sm text-gray-500 text-right">{count}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Top Genres */}
                <div className="bg-anime-cream dark:bg-gray-800 rounded-xl p-4 border border-gray-100 dark:border-gray-700">
                    <h3 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-4 uppercase tracking-wider">{t('stats.topGenres')}</h3>
                    <div className="space-y-2">
                        {stats.top_genres?.slice(0, 5).map((genre, index) => {
                            let icon = null;
                            let rankColor = "text-gray-500";
                            let bgRank = "bg-gray-100";

                            if (index === 0) {
                                icon = <Crown size={16} className="text-yellow-500 mr-2" fill="currentColor" />;
                                rankColor = "text-yellow-600";
                                bgRank = "bg-yellow-100";
                            } else if (index === 1) {
                                icon = <Crown size={16} className="text-gray-400 mr-2" fill="currentColor" />;
                                rankColor = "text-gray-600";
                                bgRank = "bg-gray-200";
                            } else if (index === 2) {
                                icon = <Crown size={16} className="text-amber-600 mr-2" fill="currentColor" />;
                                rankColor = "text-amber-700";
                                bgRank = "bg-orange-100";
                            }

                            return (
                                <div key={genre.name} className="flex justify-between items-center p-3 bg-white dark:bg-gray-700/50 rounded-lg shadow-sm border border-gray-100 dark:border-gray-600 transition-transform hover:scale-[1.02]">
                                    <div className="flex items-center">
                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center mr-3 font-bold text-sm ${bgRank} ${rankColor} dark:text-gray-800`}>
                                            {index + 1}
                                        </div>
                                        <span className="text-sm font-medium text-gray-800 dark:text-gray-200 flex items-center">
                                            {icon}
                                            {genre.name}
                                        </span>
                                    </div>
                                    <span className="text-xs bg-anime-cream dark:bg-gray-800 px-2 py-1 rounded-full text-gray-500 dark:text-gray-400 font-medium border border-gray-100 dark:border-gray-600">
                                        {genre.count}
                                    </span>
                                </div>
                            );
                        })}
                        {(!stats.top_genres || stats.top_genres.length === 0) && (
                            <div className="text-center text-gray-400 py-8 text-sm">
                                {t('stats.noGenres')}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="mt-6 bg-anime-cream dark:bg-gray-800 rounded-xl p-4 border border-gray-100 dark:border-gray-700">
                <div className="text-sm text-gray-500 dark:text-gray-400 mb-2 flex justify-between font-medium">
                    <span>{t('stats.completionRate')} ({t('stats.vsStarted')})</span>
                    <span className="text-anime-orange font-bold text-lg">{completionRate}%</span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                    <div
                        className="bg-gradient-to-r from-anime-orange to-red-500 h-3 rounded-full shadow-sm"
                        style={{ width: `${Math.min(completionRate, 100)}%` }}
                    ></div>
                </div>
            </div>
        </div>
    );
};
