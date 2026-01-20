import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Clock, PlayCircle, Timer } from 'lucide-react';
import { getScheduleRecommendation } from '../api';

interface Recommendation {
    anime_id: number;
    title: string;
    image_url: string;
    episode_duration: number;
    can_watch: number;
    total_duration: number;
    status: string;
}

export const WatchSchedule: React.FC = () => {
    const { t } = useTranslation();
    const [minutes, setMinutes] = useState(60);
    const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
    const [loading, setLoading] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);

    const handleSearch = async () => {
        setLoading(true);
        try {
            const data = await getScheduleRecommendation(minutes);
            setRecommendations(data);
            setHasSearched(true);
        } catch (error) {
            console.error(error);
        }
        setLoading(false);
    };

    return (
        <div className="p-6 max-w-4xl mx-auto">
            <div className="bg-white dark:bg-anime-gray rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-8 mb-8">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-gray-800 dark:text-white mb-2 flex items-center justify-center gap-3">
                        <Timer className="w-8 h-8 text-anime-orange" />
                        {t('schedule.title', 'What should I watch?')}
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400">
                        {t('schedule.subtitle', 'Tell us how much time you have, and we\'ll find the perfect session.')}
                    </p>
                </div>

                <div className="max-w-md mx-auto">
                    <div className="bg-anime-cream dark:bg-gray-800/50 rounded-xl p-6 mb-6">
                        <div className="flex justify-between items-center mb-4">
                            <span className="font-medium text-gray-700 dark:text-gray-300">{t('schedule.iHave', 'I have')}</span>
                            <span className="text-2xl font-bold text-anime-orange">
                                {Math.floor(minutes / 60)}h {minutes % 60}m
                            </span>
                        </div>
                        <input
                            type="range"
                            min="15"
                            max="300"
                            step="15"
                            value={minutes}
                            onChange={(e) => setMinutes(parseInt(e.target.value))}
                            className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-anime-orange"
                        />
                        <div className="flex justify-between text-xs text-gray-400 mt-2">
                            <span>15m</span>
                            <span>5h</span>
                        </div>
                    </div>

                    <button
                        onClick={handleSearch}
                        disabled={loading}
                        className="w-full py-4 bg-anime-orange text-white rounded-xl font-bold text-lg hover:bg-orange-600 transition-transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {loading ? (
                            <span className="loading loading-spinner"></span>
                        ) : (
                            <>
                                <PlayCircle className="w-6 h-6" />
                                {t('schedule.findSession', 'Find Session')}
                            </>
                        )}
                    </button>
                </div>
            </div>

            {hasSearched && (
                <div className="space-y-4">
                    {recommendations.length > 0 ? (
                        recommendations.map((rec) => (
                            <div key={rec.anime_id} className="bg-white dark:bg-anime-gray rounded-xl border border-gray-100 dark:border-gray-700 p-4 flex gap-4 hover:shadow-md transition-shadow">
                                <img src={rec.image_url} alt={rec.title} className="w-24 h-36 object-cover rounded-lg shadow-sm" />
                                <div className="flex-1 py-1">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <h3 className="text-xl font-bold text-gray-800 dark:text-white">{rec.title}</h3>
                                            <div className="flex items-center gap-2 mt-1">
                                                <span className={`px-2 py-0.5 rounded text-xs font-medium uppercase ${rec.status === 'watching' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
                                                    }`}>
                                                    {t(`status.${rec.status === 'watching' ? 'watching' : 'planToWatch'}`)}
                                                </span>
                                                <span className="text-sm text-gray-500 flex items-center gap-1">
                                                    <Clock className="w-3 h-3" />
                                                    {rec.episode_duration}m / ep
                                                </span>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-3xl font-bold text-anime-orange">{rec.can_watch}</div>
                                            <div className="text-xs text-gray-500 uppercase font-semibold">{t('schedule.episodes', 'episodes')}</div>
                                        </div>
                                    </div>

                                    <div className="mt-4 pt-4 border-t border-gray-50 dark:border-gray-700 flex justify-between items-center">
                                        <span className="text-sm text-gray-600 dark:text-gray-400">
                                            {t('schedule.totalTime', 'Total time')}: <strong>{rec.total_duration} {t('schedule.minutes', 'minutes')}</strong>
                                        </span>
                                        <div className="h-2 flex-1 mx-4 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-anime-orange/50 rounded-full"
                                                style={{ width: `${(rec.total_duration / minutes) * 100}%` }}
                                            ></div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="text-center p-12 text-gray-500">
                            {t('schedule.noRecommendations', 'No recommendations found for this time slot.')}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
