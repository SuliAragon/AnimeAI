import axios from 'axios';

const api = axios.create({
    baseURL: 'http://localhost:8000/api', // Functionality assumption: Django is running on 8000
});

export const getSavedAnime = async () => {
    const response = await api.get('/my-list/');
    return response.data;
};

export const saveAnime = async (anime: any) => {
    const response = await api.post('/save-anime/', anime);
    return response.data;
};

export const sendChatMessage = async (message: string, history: any[]) => {
    const response = await api.post('/chat/', { message, history });
    return response.data.response;
};

export const updateAnimeStatus = async (animeId: number, status: string) => {
    const response = await api.patch(`/update-status/${animeId}/`, { status });
    return response.data;
};

export const updateAnimeRating = async (animeId: number, rating: number) => {
    const response = await api.patch(`/update-status/${animeId}/`, { rating });
    return response.data;
};

export const deleteAnime = async (animeId: number) => {
    const response = await api.delete(`/delete-anime/${animeId}/`);
    return response.data;
};

export const getStats = async () => {
    const response = await api.get('/stats/');
    return response.data;
};

// Collections
export const fetchCollections = async () => {
    try {
        const response = await api.get('/collections/');
        return response.data;
    } catch (error) {
        console.error("Error fetching collections:", error);
        return [];
    }
};

export const generateCollections = async (language: string) => {
    try {
        const response = await api.post('/collections/', { language });
        return response.data;
    } catch (error) {
        console.error("Error generating collections:", error);
        throw error;
    }
};

export const searchNewAnime = async (query: string) => {
    try {
        const response = await api.get(`/search-anime/?q=${encodeURIComponent(query)}`);
        return response.data;
    } catch (error) {
        console.error("Error searching anime:", error);
        throw error;
    }
};

export const getScheduleRecommendation = async (minutes: number) => {
    try {
        const response = await api.get(`/schedule-recommendation/?minutes=${minutes}`);
        return response.data;
    } catch (error) {
        console.error("Error getting schedule:", error);
        throw error;
    }
};

export const exportCSV = () => {
    // Direct download link
    window.location.href = 'http://localhost:8000/api/export-csv/';
};

export const importCSV = async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/import-csv/', formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return response.data;
};

export default api;
