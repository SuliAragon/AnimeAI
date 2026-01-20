import React, { useEffect } from 'react';
import { useStore } from '../store';
import { Star, ExternalLink } from 'lucide-react';

export const Dashboard: React.FC = () => {
    const { savedAnimes, fetchSavedAnimes } = useStore();

    useEffect(() => {
        fetchSavedAnimes();
    }, [fetchSavedAnimes]);

    return (
        <div className="h-full bg-gray-800 rounded-lg shadow-xl overflow-hidden border border-gray-700 flex flex-col">
            <div className="p-4 bg-gray-900 border-b border-gray-700 flex items-center gap-2">
                <Star className="text-yellow-400" />
                <h2 className="text-xl font-bold text-white">My Watchlist</h2>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
                {savedAnimes.length === 0 ? (
                    <div className="text-center text-gray-400 mt-10">
                        No saved animes yet. Ask the assistant to find and save some!
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {savedAnimes.map((anime) => (
                            <div key={anime.id} className="bg-gray-700 rounded-lg overflow-hidden hover:ring-2 hover:ring-blue-500 transition-all">
                                {anime.image_url && (
                                    <img
                                        src={anime.image_url}
                                        alt={anime.title}
                                        className="w-full h-48 object-cover"
                                    />
                                )}
                                <div className="p-3">
                                    <h3 className="font-bold text-white truncate" title={anime.title}>{anime.title}</h3>
                                    <div className="text-xs text-gray-400 mt-1 flex justify-between items-center">
                                        <span>ID: {anime.anime_id}</span>
                                        <a
                                            href={`https://myanimelist.net/anime/${anime.anime_id}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-blue-400 hover:text-blue-300"
                                        >
                                            <ExternalLink size={14} />
                                        </a>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};
