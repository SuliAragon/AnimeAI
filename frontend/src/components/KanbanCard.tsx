import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ExternalLink, Trash2 } from 'lucide-react';
import { StarRating } from './StarRating';
import { updateAnimeRating } from '../api';
import { useStore } from '../store';

interface Anime {
    anime_id: number;
    title: string;
    image_url: string;
    status: string;
    rating?: number;
}

interface KanbanCardProps {
    anime: Anime;
}

export const KanbanCard: React.FC<KanbanCardProps> = ({ anime }) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
    } = useSortable({ id: anime.anime_id });

    const { fetchSavedAnimes, fetchStats, deleteSavedAnime } = useStore();

    const handleDelete = (e: React.MouseEvent) => {
        e.stopPropagation(); // Prevent drag/click
        e.preventDefault();

        if (window.confirm(`Are you sure you want to delete "${anime.title}"?`)) {
            deleteSavedAnime(anime.anime_id);
        }
    };

    const handleRate = async (rating: number) => {
        try {
            await updateAnimeRating(anime.anime_id, rating);
            fetchSavedAnimes();
            fetchStats();
        } catch (error) {
            console.error('Failed to rate anime:', error);
        }
    };

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            {...attributes}
            {...listeners}
            className="bg-white dark:bg-anime-gray rounded-lg overflow-hidden shadow-sm hover:shadow-md mb-3 cursor-grab active:cursor-grabbing border border-gray-200 dark:border-gray-700"
        >
            <div className="flex">
                <div className="w-16 h-20 flex-shrink-0 bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                    {anime.image_url ? (
                        <img
                            src={anime.image_url}
                            alt={anime.title}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                                (e.target as HTMLImageElement).style.display = 'none';
                                (e.target as HTMLImageElement).parentElement!.classList.add('bg-gray-200');
                                (e.target as HTMLImageElement).parentElement!.innerText = 'No Img';
                            }}
                        />
                    ) : (
                        <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">No Image</span>
                    )}
                </div>
                <div className="p-2 flex-1 min-w-0 flex flex-col justify-between">
                    <h4 className="text-sm font-bold text-gray-800 dark:text-gray-100 truncate" title={anime.title}>
                        {anime.title}
                    </h4>

                    <div className="mb-1">
                        <StarRating rating={anime.rating || 0} onRate={handleRate} size={14} />
                    </div>

                    <div className="flex justify-between items-center mt-1">
                        <span className="text-xs text-gray-500 dark:text-gray-400">ID: {anime.anime_id}</span>
                        <a
                            href={`https://myanimelist.net/anime/${anime.anime_id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-anime-orange hover:text-anime-orange-light on-drag-cancel flex items-center gap-1"
                            onPointerDown={(e) => e.stopPropagation()} // Prevent drag when clicking link
                        >
                            <ExternalLink size={14} />
                        </a>
                        <button
                            onClick={handleDelete}
                            className="text-gray-400 hover:text-red-500 transition-colors p-1 on-drag-cancel"
                            title="Delete anime"
                            onPointerDown={(e) => e.stopPropagation()}
                        >
                            <Trash2 size={14} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
