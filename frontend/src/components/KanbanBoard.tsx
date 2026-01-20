import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../store';
import {
    DndContext,
    closestCorners,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragOverlay,
    type DragStartEvent,
    type DragEndEvent,
} from '@dnd-kit/core';
import {
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { KanbanCard } from './KanbanCard';
import { useDroppable } from '@dnd-kit/core';
import { Search, Plus, Loader, Check } from 'lucide-react';
import { searchNewAnime, saveAnime } from '../api';

const STATUSES = ['plan_to_watch', 'watching', 'completed', 'dropped'] as const;

const COLUMN_COLORS: Record<string, string> = {
    plan_to_watch: 'border-blue-500',
    watching: 'border-green-500',
    completed: 'border-yellow-500',
    dropped: 'border-red-500',
};

import { useTranslation } from 'react-i18next';

const KanbanColumn = ({ id, title, animes }: { id: string, title: string, animes: any[] }) => {
    const { setNodeRef } = useDroppable({ id });

    return (
        <div className="flex flex-col h-full bg-anime-cream dark:bg-anime-dark rounded-lg border border-gray-200 dark:border-gray-700">
            <div className={`p-3 border-b-2 ${COLUMN_COLORS[id]} bg-white dark:bg-anime-gray rounded-t-lg shadow-sm`}>
                <h3 className="font-bold text-gray-800 dark:text-white flex justify-between items-center">
                    {title}
                    <span className="bg-gray-100 dark:bg-gray-700 text-xs px-2 py-1 rounded-full text-gray-600 dark:text-gray-300 font-medium">
                        {animes.length}
                    </span>
                </h3>
            </div>
            <div ref={setNodeRef} className="flex-1 p-2 overflow-y-auto min-h-[150px]">
                <SortableContext items={animes.map(a => a.anime_id)} strategy={verticalListSortingStrategy}>
                    {animes.map((anime) => (
                        <KanbanCard key={anime.anime_id} anime={anime} />
                    ))}
                </SortableContext>
            </div>
        </div>
    );
};

export const KanbanBoard: React.FC = () => {
    const [searchQuery, setSearchQuery] = useState('');
    const [addQuery, setAddQuery] = useState('');
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [addedIds, setAddedIds] = useState<number[]>([]);

    const { t } = useTranslation();
    const { savedAnimes, fetchSavedAnimes, updateAnimeStatus } = useStore();
    const [activeId, setActiveId] = useState<number | null>(null);

    useEffect(() => {
        fetchSavedAnimes();
    }, [fetchSavedAnimes]);

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );

    // Search Logic
    useEffect(() => {
        const delaySearch = setTimeout(async () => {
            if (addQuery.trim().length > 2) {
                setIsSearching(true);
                try {
                    const results = await searchNewAnime(addQuery);
                    setSearchResults(Array.isArray(results) ? results : []);
                } catch (error) {
                    console.error("Search failed", error);
                    setSearchResults([]);
                }
                setIsSearching(false);
            } else {
                setSearchResults([]);
            }
        }, 500); // Debounce

        return () => clearTimeout(delaySearch);
    }, [addQuery]);

    const handleAddAnime = async (anime: any) => {
        try {
            await saveAnime({
                anime_id: anime.id,
                title: anime.title,
                image_url: anime.image,
                status: 'plan_to_watch'
            });
            setAddedIds(prev => [...prev, anime.id]);
            fetchSavedAnimes(); // Refresh list

            // Clear search after a moment/interaction?
            // setSearchResults([]); 
            // setAddQuery('');
        } catch (error) {
            console.error("Failed to add anime", error);
        }
    };

    const filteredAnimes = useMemo(() => {
        if (!searchQuery.trim()) return savedAnimes;
        return savedAnimes.filter(anime =>
            anime.title.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [savedAnimes, searchQuery]);

    const groupedAnimes = useMemo(() => {
        const groups: Record<string, any[]> = {
            plan_to_watch: [],
            watching: [],
            completed: [],
            dropped: []
        };
        filteredAnimes.forEach(anime => {
            if (groups[anime.status]) {
                groups[anime.status].push(anime);
            } else {
                groups['plan_to_watch'].push(anime);
            }
        });
        return groups;
    }, [filteredAnimes]);

    const handleDragStart = (event: DragStartEvent) => {
        setActiveId(event.active.id as number);
    };

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        setActiveId(null);

        if (!over) return;

        const activeId = active.id as number;
        const overId = over.id;

        const anime = savedAnimes.find(a => a.anime_id === activeId);
        if (!anime) return;

        let newStatus = anime.status;

        if (STATUSES.includes(overId as any)) {
            newStatus = overId as any;
        } else {
            const overAnime = savedAnimes.find(a => a.anime_id === overId);
            if (overAnime) {
                newStatus = overAnime.status;
            }
        }

        if (newStatus !== anime.status) {
            updateAnimeStatus(activeId, newStatus);
        }
    };

    const activeAnime = activeId ? savedAnimes.find(a => a.anime_id === activeId) : null;

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
        >
            <div className="flex-1 overflow-x-auto flex flex-col">
                <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Filter Section */}
                    <div className="bg-white dark:bg-anime-gray p-4 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm">
                        <div className="flex items-center gap-2 mb-2 text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                            <Search className="w-4 h-4" />
                            {t('navbar.searchPlaceholder', 'Filter my list')}
                        </div>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                            <input
                                type="text"
                                placeholder={t('navbar.searchPlaceholder')}
                                className="w-full pl-10 pr-4 py-2 bg-anime-cream dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-anime-orange/50 transition-all font-medium text-gray-700 dark:text-gray-200 placeholder-gray-400"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Add New Anime Section */}
                    <div className="bg-white dark:bg-anime-gray p-4 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm relative z-20">
                        <div className="flex items-center gap-2 mb-2 text-sm font-semibold text-anime-orange uppercase tracking-wider">
                            <Plus className="w-4 h-4" />
                            {t('navbar.searchNewPlaceholder', 'Add New Anime')}
                        </div>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                            <input
                                type="text"
                                placeholder={t('navbar.searchNewPlaceholder')}
                                className="w-full pl-10 pr-4 py-2 bg-anime-cream dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-anime-orange/50 transition-all font-medium text-gray-700 dark:text-gray-200 placeholder-gray-400"
                                value={addQuery}
                                onChange={(e) => setAddQuery(e.target.value)}
                            />
                            {isSearching && (
                                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                                    <Loader className="w-4 h-4 animate-spin text-anime-orange" />
                                </div>
                            )}
                        </div>

                        {/* Search Results Dropdown */}
                        {(searchResults.length > 0 || isSearching) && addQuery.length > 2 && (
                            <div className="absolute left-0 right-0 top-full mt-2 bg-white dark:bg-anime-gray rounded-xl shadow-xl border border-gray-100 dark:border-gray-700 max-h-[400px] overflow-y-auto z-50 p-2">
                                {searchResults.length > 0 ? (
                                    <div className="space-y-2">
                                        {searchResults.map((anime) => {
                                            const isAdded = addedIds.includes(anime.id) || savedAnimes.some(a => a.anime_id === anime.id);
                                            return (
                                                <div key={anime.id} className="flex items-center gap-3 p-2 hover:bg-anime-cream dark:hover:bg-gray-800 rounded-lg transition-colors group">
                                                    <img src={anime.image} alt={anime.title} className="w-10 h-14 object-cover rounded shadow-sm" />
                                                    <div className="flex-1 min-w-0">
                                                        <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200 truncate" title={anime.title}>{anime.title}</h4>
                                                        <span className="text-xs text-gray-500 dark:text-gray-400">ID: {anime.id}</span>
                                                    </div>
                                                    <button
                                                        onClick={() => !isAdded && handleAddAnime(anime)}
                                                        disabled={isAdded}
                                                        className={`p-2 rounded-full transition-colors ${isAdded
                                                            ? 'bg-green-100 text-green-600'
                                                            : 'bg-anime-orange/10 text-anime-orange hover:bg-anime-orange hover:text-white'
                                                            }`}
                                                    >
                                                        {isAdded ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                                                    </button>
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    !isSearching && (
                                        <div className="p-4 text-center text-gray-500 text-sm">
                                            {t('navbar.noResults', 'No results found')}
                                        </div>
                                    )
                                )}
                            </div>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 h-full min-w-[800px] p-1">
                    {STATUSES.map(status => {
                        const statusKey = {
                            plan_to_watch: 'planToWatch',
                            watching: 'watching',
                            completed: 'completed',
                            dropped: 'dropped'
                        }[status];

                        return (
                            <KanbanColumn
                                key={status}
                                id={status}
                                title={t(`status.${statusKey}`)}
                                animes={groupedAnimes[status]}
                            />
                        );
                    })}
                </div>
            </div>
            <DragOverlay>
                {activeAnime ? <KanbanCard anime={activeAnime} /> : null}
            </DragOverlay>
        </DndContext>
    );
};
