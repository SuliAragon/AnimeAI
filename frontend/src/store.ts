import { create } from 'zustand';
import { getSavedAnime, saveAnime, updateAnimeStatus, getStats, deleteAnime } from './api';

interface Anime {
    id?: number;
    anime_id: number;
    title: string;
    image_url: string;
    status: 'plan_to_watch' | 'watching' | 'completed' | 'dropped';
    saved_at?: string;
    rank?: number;
    rating?: number;
    genres?: string;
}

interface Stats {
    total: number;
    plan_to_watch: number;
    watching: number;
    completed: number;
    dropped: number;
    rating_distribution?: Record<number, number>;
    top_genres?: { name: string; count: number }[];
}

interface ChatMessage {
    sender: 'user' | 'bot';
    text: string;
}

interface AppState {
    savedAnimes: Anime[];
    chatHistory: ChatMessage[];
    loading: boolean;
    stats: Stats;

    fetchSavedAnimes: () => Promise<void>;
    fetchStats: () => Promise<void>;
    addSavedAnime: (anime: Anime) => Promise<void>;
    updateAnimeStatus: (animeId: number, status: string) => Promise<void>;
    addChatMessage: (sender: 'user' | 'bot', text: string) => void;
    setLoading: (loading: boolean) => void;
    deleteSavedAnime: (animeId: number) => Promise<void>;
}

export const useStore = create<AppState>((set, get) => ({
    savedAnimes: [],
    chatHistory: [],
    loading: false,
    stats: { total: 0, plan_to_watch: 0, watching: 0, completed: 0, dropped: 0 },

    fetchSavedAnimes: async () => {
        set({ loading: true });
        try {
            const data = await getSavedAnime();
            set({ savedAnimes: data });
            get().fetchStats(); // Update stats when fetching list
        } catch (error) {
            console.error("Failed to fetch saved anime", error);
        } finally {
            set({ loading: false });
        }
    },

    fetchStats: async () => {
        try {
            const data = await getStats();
            set({ stats: data });
        } catch (error) {
            console.error("Failed to fetch stats", error);
        }
    },

    addSavedAnime: async (anime) => {
        try {
            await saveAnime(anime);
            await get().fetchSavedAnimes();
        } catch (error) {
            console.error("Failed to save anime", error);
        }
    },

    updateAnimeStatus: async (animeId, status) => {
        // Optimistic update
        set((state) => ({
            savedAnimes: state.savedAnimes.map((a) =>
                a.anime_id === animeId ? { ...a, status: status as any } : a
            )
        }));

        try {
            await updateAnimeStatus(animeId, status);
            await get().fetchStats();
        } catch (error) {
            console.error("Failed to update status", error);
            // Revert on failure could be implemented here
            get().fetchSavedAnimes();
        }
    },

    deleteSavedAnime: async (animeId) => {
        try {
            await deleteAnime(animeId);
            set((state) => ({
                savedAnimes: state.savedAnimes.filter(a => a.anime_id !== animeId)
            }));
            get().fetchStats();
        } catch (error) {
            console.error("Failed to delete anime", error);
        }
    },

    addChatMessage: (sender, text) => {
        set((state) => ({ chatHistory: [...state.chatHistory, { sender, text }] }));
    },

    setLoading: (loading) => set({ loading }),
}));
