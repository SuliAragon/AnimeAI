#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
    CallToolRequestSchema,
    ListToolsRequestSchema,
    Tool,
} from "@modelcontextprotocol/sdk/types.js";
import axios from "axios";
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const MAL_API_URL = "https://api.myanimelist.net/v2";
const CLIENT_ID = process.env.MAL_CLIENT_ID;

if (!CLIENT_ID) {
    console.error("Error: MAL_CLIENT_ID is not set in environment variables.");
    process.exit(1);
}

const server = new Server(
    {
        name: "anime-mcp-server",
        version: "1.0.0",
    },
    {
        capabilities: {
            tools: {},
        },
    }
);

// Define Tools
const SEARCH_ANIME_TOOL: Tool = {
    name: "search_anime",
    description: "Search for an anime on MyAnimeList",
    inputSchema: {
        type: "object",
        properties: {
            query: {
                type: "string",
                description: "The name of the anime to search for",
            },
            limit: {
                type: "number",
                description: "Number of results to return (default 5)",
                default: 5,
            },
        },
        required: ["query"],
    },
};

const GET_DETAILS_TOOL: Tool = {
    name: "get_details",
    description: "Get detailed information about a specific anime by ID",
    inputSchema: {
        type: "object",
        properties: {
            anime_id: {
                type: "number",
                description: "The ID of the anime on MyAnimeList",
            },
        },
        required: ["anime_id"],
    },
};

const GET_TOP_AIRING_TOOL: Tool = {
    name: "get_top_airing",
    description: "Get a list of the top airing anime",
    inputSchema: {
        type: "object",
        properties: {
            limit: {
                type: "number",
                description: "Number of results to return (default 10)",
                default: 10,
            },
        },
    },
};

const GET_SEASONAL_ANIME_TOOL: Tool = {
    name: "get_seasonal_anime",
    description: "Get a list of anime for a specific season and year",
    inputSchema: {
        type: "object",
        properties: {
            year: {
                type: "number",
                description: "The year (e.g., 2024)",
            },
            season: {
                type: "string",
                description: "The season (winter, spring, summer, fall)",
                enum: ["winter", "spring", "summer", "fall"],
            },
            limit: {
                type: "number",
                description: "Number of results to return (default 10)",
                default: 10,
            },
        },
        required: ["year", "season"],
    },
};

const GET_RECOMMENDATIONS_TOOL: Tool = {
    name: "get_recommendations",
    description: "Get a list of recommended anime based on a specific anime ID",
    inputSchema: {
        type: "object",
        properties: {
            anime_id: {
                type: "number",
                description: "The ID of the anime to get recommendations for",
            },
            limit: {
                type: "number",
                description: "Number of results to return (default 10)",
                default: 10,
            },
        },
        required: ["anime_id"],
    },
};

// Helper function for MAL API calls

// Helper function for MAL API calls
async function callMalApi(endpoint: string, params: any = {}) {
    try {
        const response = await axios.get(`${MAL_API_URL}${endpoint}`, {
            headers: {
                "X-MAL-CLIENT-ID": CLIENT_ID,
            },
            params,
        });
        return response.data;
    } catch (error: any) {
        if (axios.isAxiosError(error)) {
            throw new Error(`MAL API Error: ${error.response?.status} - ${JSON.stringify(error.response?.data)}`);
        }
        throw error;
    }
}

// Handlers
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [SEARCH_ANIME_TOOL, GET_DETAILS_TOOL, GET_TOP_AIRING_TOOL, GET_SEASONAL_ANIME_TOOL, GET_RECOMMENDATIONS_TOOL],
    };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    try {
        switch (name) {
            case "search_anime": {
                const query = String(args?.query);
                const limit = Number(args?.limit) || 5;
                const data = await callMalApi("/anime", { q: query, limit });

                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(data.data.map((item: any) => ({
                                id: item.node.id,
                                title: item.node.title,
                                image: item.node.main_picture?.medium,
                            })), null, 2),
                        },
                    ],
                };
            }

            case "get_details": {
                const animeId = Number(args?.anime_id);
                const data = await callMalApi(`/anime/${animeId}`, {
                    fields: "id,title,main_picture,alternative_titles,start_date,end_date,synopsis,mean,rank,popularity,num_list_users,num_scoring_users,nsfw,created_at,updated_at,media_type,status,genres,my_list_status,num_episodes,start_season,broadcast,source,average_episode_duration,rating,pictures,background,related_anime,related_manga,recommendations,studios,statistics"
                });

                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(data, null, 2),
                        },
                    ],
                };
            }

            case "get_top_airing": {
                const limit = Number(args?.limit) || 10;
                const data = await callMalApi("/anime/ranking", {
                    ranking_type: "airing",
                    limit,
                });

                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(data.data.map((item: any) => ({
                                id: item.node.id,
                                title: item.node.title,
                                rank: item.ranking.rank,
                                image: item.node.main_picture?.medium,
                            })), null, 2),
                        },
                    ],
                };
            }

            case "get_seasonal_anime": {
                const year = Number(args?.year);
                const season = String(args?.season).toLowerCase();
                const limit = Number(args?.limit) || 10;

                const data = await callMalApi(`/anime/season/${year}/${season}`, {
                    limit,
                    fields: "id,title,main_picture,mean,popularity,synopsis,genres"
                });

                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(data.data.map((item: any) => ({
                                id: item.node.id,
                                title: item.node.title,
                                score: item.node.mean,
                                image: item.node.main_picture?.medium,
                                genres: item.node.genres?.map((g: any) => g.name).slice(0, 3).join(", "),
                                synopsis: item.node.synopsis ? item.node.synopsis.substring(0, 150) + "..." : "No synopsis available."
                            })), null, 2),
                        },
                    ],
                };
            }

            case "get_recommendations": {
                const animeId = Number(args?.anime_id);
                const limit = Number(args?.limit) || 10;

                const data = await callMalApi(`/anime/${animeId}`, {
                    fields: "recommendations"
                });

                const recommendations = data.recommendations || [];
                const limitedRecs = recommendations.slice(0, limit);

                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(limitedRecs.map((item: any) => ({
                                id: item.node.id,
                                title: item.node.title,
                                image: item.node.main_picture?.medium,
                                num_recommendations: item.num_recommendations,
                            })), null, 2),
                        },
                    ],
                };
            }

            default:
                throw new Error(`Unknown tool: ${name}`);
        }
    } catch (error: any) {
        return {
            content: [
                {
                    type: "text",
                    text: `Error: ${error.message}`,
                },
            ],
            isError: true,
        };
    }
});

// Start Server
const transport = new StdioServerTransport();
await server.connect(transport);
