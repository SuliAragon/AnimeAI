import React, { useEffect, useState } from 'react';
import { fetchCollections, generateCollections } from '../api';
import { useTranslation } from 'react-i18next';
import i18n from '../i18n'; // Assuming i18n is exported from root or a config file
import { Sparkles, RefreshCw } from 'lucide-react';
import { KanbanCard } from './KanbanCard';

interface Collection {
    id: number;
    title: string;
    description: string;
    animes: any[]; // Using existing Anime type structure
}

export const SmartCollections: React.FC = () => {
    const { t } = useTranslation();
    const [collections, setCollections] = useState<Collection[]>([]);
    const [loading, setLoading] = useState(false);
    const [generating, setGenerating] = useState(false);

    const loadCollections = async () => {
        setLoading(true);
        const data = await fetchCollections();
        setCollections(data);
        setLoading(false);
    };

    useEffect(() => {
        loadCollections();
    }, []);

    const handleGenerate = async () => {
        setGenerating(true);
        try {
            // Pass the current language to the API
            const data = await generateCollections(i18n.language);
            setCollections(data);
        } catch (e) {
            alert(t('collections.errorGenerating', 'Failed to generate collections'));
        }
        setGenerating(false);
    };

    return (
        <div className="p-6 max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
                        <Sparkles className="text-anime-orange" />
                        {t('collections.title', 'Smart Collections')}
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 mt-2">
                        {t('collections.subtitle', 'AI-organized themes based on your list')}
                    </p>
                </div>
                <button
                    onClick={handleGenerate}
                    disabled={generating}
                    className={`flex items-center gap-2 px-4 py-2 bg-anime-orange text-white rounded-lg hover:bg-orange-600 transition-colors ${generating ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                    <RefreshCw className={`w-5 h-5 ${generating ? 'animate-spin' : ''}`} />
                    {generating ? t('collections.generating', 'Generating...') : t('collections.generate', 'Generate New Collections')}
                </button>
            </div>

            {loading ? (
                <div className="flex justify-center p-12">
                    <span className="loading loading-spinner loading-lg"></span>
                </div>
            ) : collections.length === 0 ? (
                <div className="text-center p-12 bg-anime-cream dark:bg-gray-800 rounded-lg border border-dashed border-gray-300 dark:border-gray-600">
                    <Sparkles className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-600 dark:text-gray-300">{t('collections.noCollections', 'No collections yet')}</h3>
                    <p className="text-gray-500 dark:text-gray-400 mb-4">{t('collections.clickToGenerate', 'Click generate to let AI organize your anime list!')}</p>
                    <button onClick={handleGenerate} className="text-anime-orange font-medium hover:underline">
                        {t('collections.generateNow', 'Generate Now')}
                    </button>
                </div>
            ) : (
                <div className="space-y-12">
                    {collections.map((collection) => (
                        <div key={collection.id} className="bg-white dark:bg-anime-gray rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
                            <div className="mb-4">
                                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">{collection.title}</h2>
                                <p className="text-gray-500 dark:text-gray-400">{collection.description}</p>
                            </div>

                            <div className="flex overflow-x-auto gap-4 pb-4">
                                {collection.animes.length > 0 ? (
                                    collection.animes.map(anime => (
                                        <div key={anime.id} className="min-w-[200px] w-[200px]">
                                            <KanbanCard anime={anime} />
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-gray-400 italic">
                                        {t('collections.noAnimesFound', 'No animes found for this collection (synced data might be missing).')}
                                    </p>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
