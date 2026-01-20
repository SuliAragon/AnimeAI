import os
import json
import subprocess
from django.conf import settings
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import SavedAnime, SavedCollection
from .serializers import SavedAnimeSerializer, SavedCollectionSerializer
from groq import Groq
from datetime import datetime
import csv
import io
from django.http import HttpResponse
from rest_framework.parsers import MultiPartParser, FormParser


# Client initialized in view

class MyListView(generics.ListAPIView):
    queryset = SavedAnime.objects.all().order_by('-saved_at')
    serializer_class = SavedAnimeSerializer

class SaveAnimeView(generics.CreateAPIView):
    queryset = SavedAnime.objects.all()
    serializer_class = SavedAnimeSerializer

    def create(self, request, *args, **kwargs):
        # Allow updating if exists/idempotent check
        anime_id = request.data.get('anime_id')
        if SavedAnime.objects.filter(anime_id=anime_id).exists():
             return Response({"message": "Already saved"}, status=status.HTTP_200_OK)
        return super().create(request, *args, **kwargs)
class UpdateStatusView(generics.UpdateAPIView):
    queryset = SavedAnime.objects.all()
    serializer_class = SavedAnimeSerializer
    lookup_field = 'anime_id'

    def patch(self, request, *args, **kwargs):
        anime_id = kwargs.get('anime_id')
        try:
            instance = self.get_queryset().get(anime_id=anime_id)
        except SavedAnime.DoesNotExist:
            return Response({"error": "Anime not found"}, status=status.HTTP_404_NOT_FOUND)
        
        # Only update status or rating
        updated = False
        if 'status' in request.data:
            instance.status = request.data['status']
            updated = True
        
        if 'rating' in request.data:
            instance.rating = request.data['rating']
            updated = True

        if updated:
            instance.save()
            return Response(SavedAnimeSerializer(instance).data)
        return Response({"error": "No status provided"}, status=status.HTTP_400_BAD_REQUEST)

class DeleteAnimeView(generics.DestroyAPIView):
    queryset = SavedAnime.objects.all()
    serializer_class = SavedAnimeSerializer
    lookup_field = 'anime_id'

class StatsView(APIView):
    def get(self, request):
        # Calculate Genre Stats
        all_genres = []
        for anime in SavedAnime.objects.all():
            if anime.genres:
                all_genres.extend([g.strip() for g in anime.genres.split(',')])
        
        from collections import Counter
        top_genres = Counter(all_genres).most_common(5)

        stats = {
            'total': SavedAnime.objects.count(),
            'plan_to_watch': SavedAnime.objects.filter(status='plan_to_watch').count(),
            'watching': SavedAnime.objects.filter(status='watching').count(),
            'completed': SavedAnime.objects.filter(status='completed').count(),
            'dropped': SavedAnime.objects.filter(status='dropped').count(),
            'rating_distribution': {
                 1: SavedAnime.objects.filter(rating=1).count(),
                 2: SavedAnime.objects.filter(rating=2).count(),
                 3: SavedAnime.objects.filter(rating=3).count(),
                 4: SavedAnime.objects.filter(rating=4).count(),
                 5: SavedAnime.objects.filter(rating=5).count(),
            },
            'top_genres': [{'name': g, 'count': c} for g, c in top_genres]
        }
        return Response(stats)

class ExportCSVView(APIView):
    def get(self, request):
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = f'attachment; filename="anime_list_{datetime.now().strftime("%Y%m%d")}.csv"'

        writer = csv.writer(response)
        writer.writerow(['anime_id', 'title', 'image_url', 'status', 'rating', 'genres', 'saved_at'])

        animes = SavedAnime.objects.all().order_by('-saved_at')
        for anime in animes:
            writer.writerow([
                anime.anime_id,
                anime.title,
                anime.image_url,
                anime.status,
                anime.rating or '',
                anime.genres or '',
                anime.saved_at.strftime("%Y-%m-%d %H:%M:%S")
            ])

        return response

class ImportCSVView(APIView):
    parser_classes = (MultiPartParser, FormParser)

    def post(self, request):
        if 'file' not in request.FILES:
             return Response({"error": "No file provided"}, status=status.HTTP_400_BAD_REQUEST)
        
        file_obj = request.FILES['file']
        
        if not file_obj.name.endswith('.csv'):
             return Response({"error": "File is not a CSV"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            decoded_file = file_obj.read().decode('utf-8')
            io_string = io.StringIO(decoded_file)
            reader = csv.DictReader(io_string)
            
            imported_count = 0
            updated_count = 0
            
            for row in reader:
                anime_id = int(row['anime_id'])
                
                # Check if exists
                obj, created = SavedAnime.objects.update_or_create(
                    anime_id=anime_id,
                    defaults={
                        'title': row['title'],
                        'image_url': row['image_url'],
                        'status': row['status'],
                        'rating': int(row['rating']) if row.get('rating') else None,
                        'genres': row.get('genres', ''),
                        # We don't update saved_at to preserve original order if possible, 
                        # but simple implementation updates it on save usually.
                        # For now we just update fields.
                    }
                )
                
                if created:
                    imported_count += 1
                else:
                     updated_count += 1
            
            return Response({
                "message": "Import successful",
                "imported": imported_count,
                "updated": updated_count
            })

        except Exception as e:
            return Response({"error": f"Error parsing CSV: {str(e)}"}, status=status.HTTP_400_BAD_REQUEST)

class SmartCollectionsView(APIView):
    def get(self, request):
        collections = SavedCollection.objects.all().order_by('-created_at')
        serializer = SavedCollectionSerializer(collections, many=True)
        return Response(serializer.data)

    def post(self, request):
        saved_animes = SavedAnime.objects.all()
        if not saved_animes.exists():
            return Response({"error": "No saved animes to categorize"}, status=400)

        anime_list_text = "\n".join([f"- {anime.title}" for anime in saved_animes])
        user_language = request.data.get('language', 'en')

        prompt = f"""
        Analyze the following list of anime and group them into 3-5 distinct, thematic collections (e.g., "Dark Fantasy", "Slice of Life", "High Stakes").
        
        The title and description of each collection MUST be in the language: {user_language}.
        
        Return ONLY a JSON array with this structure:
        [
            {{
                "title": "Collection Title (in {user_language})",
                "description": "Brief description of the theme (in {user_language})",
                "anime_titles": ["Anime Title 1", "Anime Title 2"]
            }}
        ]

        Anime List:
        {anime_list_text}
        """

        try:
             # Using the same Groq client as ChatBridge
            api_key = os.environ.get("GROQ_API_KEY")
            if not api_key:
                return Response({"error": "GROQ_API_KEY not configured"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

            client = Groq(api_key=api_key)
            chat_completion = client.chat.completions.create(
                messages=[
                    {
                        "role": "system",
                        "content": "You are an anime expert that organizes lists into creative collections. Output only valid JSON."
                    },
                    {
                        "role": "user",
                        "content": prompt,
                    }
                ],
                model="llama-3.3-70b-versatile",  # Updated from deprecated llama3-70b-8192
                response_format={"type": "json_object"},
            )
            
            content = chat_completion.choices[0].message.content
            print(f"LLM Response: {content}") # Debugging
            collections_data = json.loads(content)
            
            # The API usually returns an object with a key like "collections" or just the array if we prompted well.
            # Let's handle both.
            if isinstance(collections_data, dict):
                 # Try to find the list
                 keys = list(collections_data.keys())
                 if keys:
                     collections_data = collections_data[keys[0]]
            
            if not isinstance(collections_data, list):
                 raise ValueError("LLM did not return a list")

            # Clear old collections
            SavedCollection.objects.all().delete()

            created_collections = []
            for col_data in collections_data:
                collection = SavedCollection.objects.create(
                    title=col_data['title'],
                    description=col_data['description']
                )
                
                # Link animes
                for title in col_data.get('anime_titles', []):
                    # Fuzzy matching could be better, but exact match for now
                    matches = SavedAnime.objects.filter(title__icontains=title)
                    if matches.exists():
                        collection.animes.add(matches.first())
                
                collection.save()
                created_collections.append(collection)

            return Response(SavedCollectionSerializer(created_collections, many=True).data)

        except Exception as e:
            print(f"Error generating collections: {e}")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

# MCP Tool Definitions for Groq
TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "search_anime",
            "description": "Search for an anime on MyAnimeList",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "The name of the anime to search for"},
                    "limit": {"type": "integer", "description": "Number of results (default 5)"}
                },
                "required": ["query"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_details",
            "description": "Get detailed information about a specific anime by ID",
            "parameters": {
                "type": "object",
                "properties": {
                    "anime_id": {"type": "integer", "description": "The ID of the anime on MyAnimeList"}
                },
                "required": ["anime_id"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_top_airing",
            "description": "Get a list of the top airing anime",
            "parameters": {
                "type": "object",
                "properties": {
                    "limit": {"type": "integer", "description": "Number of results (default 10)"}
                },
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "save_anime",
            "description": "Save an anime to the user's list. Use this when the user explicitly asks to save or add an anime. You can optionally specify a status.",
            "parameters": {
                "type": "object",
                "properties": {
                    "anime_id": {"type": "integer", "description": "The ID of the anime"},
                    "title": {"type": "string", "description": "The title of the anime"},
                    "image_url": {"type": "string", "description": "URL of the anime's poster image"},
                    "genres": {
                        "type": "array",
                        "items": {"type": "string"},
                        "description": "List of genres for the anime (e.g. ['Action', 'Adventure'])"
                    },
                    "status": {
                        "type": "string", 
                        "enum": ["plan_to_watch", "watching", "completed", "dropped"],
                        "description": "The watch status (default: plan_to_watch)"
                    },
                    "num_episodes": {"type": "integer", "description": "Total number of episodes"},
                    "average_episode_duration": {"type": "integer", "description": "Average duration in seconds"}
                },
                "required": ["anime_id", "title"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "update_status",
            "description": "Update the status of an existing anime in the user's list.",
            "parameters": {
                "type": "object",
                "properties": {
                    "title": {"type": "string", "description": "The title of the anime to update (approximate match)"},
                    "status": {
                        "type": "string", 
                        "enum": ["plan_to_watch", "watching", "completed", "dropped"],
                        "description": "The new status"
                    }
                },
                "required": ["title", "status"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_seasonal_anime",
            "description": "Get a list of anime for a specific season and year. Use this when the user asks for 'new anime', 'this season', 'winter 2024', etc.",
            "parameters": {
                "type": "object",
                "properties": {
                    "year": {"type": "integer", "description": "The year (e.g. 2024)"},
                    "season": {
                        "type": "string", 
                        "enum": ["winter", "spring", "summer", "fall"],
                        "description": "The season"
                    },
                    "limit": {"type": "integer", "description": "Number of results (default 10)"}
                },
                "required": ["year", "season"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_recommendations",
            "description": "Get a list of recommended anime based on a specific anime ID. Use this when the user asks for 'similar anime' or recommendations based on a show.",
            "parameters": {
                "type": "object",
                "properties": {
                    "anime_id": {"type": "integer", "description": "The ID of the anime to get recommendations for"},
                    "limit": {"type": "integer", "description": "Number of results (default 10)"}
                },
                "required": ["anime_id"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_anime_details",
            "description": "Get detailed information (synopsis, genres, rank, etc.) about a specific anime by ID. Use this when the user asks 'what is this anime about?' or wants more details.",
            "parameters": {
                "type": "object",
                "properties": {
                    "anime_id": {"type": "integer", "description": "The ID of the anime"}
                },
                "required": ["anime_id"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "delete_anime",
            "description": "Delete an anime from the user's list. Use this when the user asks to remove or delete an anime.",
            "parameters": {
                "type": "object",
                "properties": {
                    "title": {"type": "string", "description": "The title of the anime to delete (approximate match)"}
                },
                "required": ["title"]
            }
        }
    }
]


def run_mcp_tool(tool_name, arguments):
    """
    Executes the MCP server as a subprocess to handle the tool call.
    This is a simplified implementation invoking the server via direct invocation logic 
    (mimicking what a client would do, or simpler: we can just import the logic if it was in Python, 
    but it's in Node).
    
    Since we don't have a full MCP Client in Python set up, we will implement a specific 
    script runner or communicating with the running server.
    
    For reliability and simplicity in this prototype, we'll run a one-off node script 
    that imports the MCP server logic or acts as a client. 
    However, the MCP server is long-running stdio.
    
    BEST APPROACH FOR MVP:
    We'll assume the MCP server is built and we can start it.
    We will use a simple subprocess interaction:
    Start server -> Send JSON-RPC request -> Read response -> Close.
    """
    
    mcp_server_path = os.path.join(settings.BASE_DIR, '../mcp-server/build/index.js')
    
    # Construct JSON-RPC request
    request = {
        "jsonrpc": "2.0",
        "id": 1,
        "method": "tools/call",
        "params": {
            "name": tool_name,
            "arguments": arguments
        }
    }
    
    try:
        process = subprocess.Popen(
            ['node', mcp_server_path],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            env={**os.environ, "MAL_CLIENT_ID": os.environ.get("MAL_CLIENT_ID", "")}
        )
        
        # We need to handle the handshake? 
        # The MCP SDK might expect initialization first.
        # Sending initialize request...
        init_req = {
            "jsonrpc": "2.0",
            "id": 0,
            "method": "initialize",
            "params": {
                "protocolVersion": "2024-11-05",
                "capabilities": {},
                "clientInfo": {"name": "django-client", "version": "1.0"}
            }
        }

        # Be careful with line buffering. The SDK uses JSON-RPC over stdio messages (newline delimited likely).
        
        # Send Init
        process.stdin.write(json.dumps(init_req) + "\n")
        process.stdin.flush()
        
        # Read Init Response
        # We might get log lines first? SDK usually writes JSON lines.
        while True:
            line = process.stdout.readline()
            if not line:
                break
            try:
                resp = json.loads(line)
                if resp.get("id") == 0:
                    break # Init done
            except:
                pass # Ignore non-json lines
                
        # Send Tool Call
        process.stdin.write(json.dumps(request) + "\n")
        process.stdin.flush()
        
        # Read Tool Response
        result = None
        while True:
            line = process.stdout.readline()
            if not line:
                break
            try:
                resp = json.loads(line)
                if resp.get("id") == 1:
                    result = resp
                    break
            except:
                continue

        process.terminate()
        
        if result and "result" in result:
             # MCP content format: { content: [{ type: "text", text: "..." }] }
             content = result["result"].get("content", [])
             if content:
                 return content[0].get("text", "")
        return "No content returned from tool."

    except Exception as e:
        return f"Error executing tool: {str(e)}"

class ChatBridgeView(APIView):
    def post(self, request):
        try:
            user_message = request.data.get('message')
            history = request.data.get('history', [])
            
            # Construct messages for Groq
            current_date = datetime.now().strftime("%Y-%m-%d")
            messages = [{"role": "system", "content": f"You are a helpful Anime Assistant. Current Date: {current_date}. User requests to 'add', 'save', or 'track' an anime require a TWO-STEP process: 1. Call 'search_anime' to find the ID, Image URL, GENRES, EPISODES, and DURATION. 2. Call 'save_anime' with these details. YOU MUST CALL 'save_anime' TO ACTUALLY ADD IT TO THE DATABASE. DO NOT just say you did it."}]
            for msg in history:
                messages.append({"role": "user" if msg['sender'] == 'user' else "assistant", "content": msg['text']})
            messages.append({"role": "user", "content": user_message})

            # Initialize Groq client
            api_key = os.environ.get("GROQ_API_KEY")
            if not api_key:
                return Response({"error": "GROQ_API_KEY not configured"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
            client = Groq(api_key=api_key)

            # Initial Loop for Agentic Behavior (Max 5 turns)
            turn_count = 0
            max_turns = 5
            
            while turn_count < max_turns:
                turn_count += 1
                
                print(f"DEBUG: Turn {turn_count} calling Groq...")
                try:
                    completion = client.chat.completions.create(
                        model="llama-3.1-8b-instant",  # Switched to faster/lighter model to avoid 70b rate limits
                        messages=messages,
                        tools=TOOLS,
                        tool_choice="auto",
                        parallel_tool_calls=False # Keep simple for now
                    )
                except Exception as e:
                    print(f"ERROR: Groq API call failed: {str(e)}")
                    # If this happens during a loop (Turn > 1), we might have already executed some tools.
                    # We should return what we have or a specific error message.
                    if turn_count > 1:
                         return Response({"response": "I processed your request, but I got a bit confused at the end. Please check if the action was completed."})
                    return Response({"error": "AI Service Error: " + str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
                
                response_message = completion.choices[0].message
                print(f"DEBUG: Turn {turn_count} response. Tools: {len(response_message.tool_calls) if response_message.tool_calls else 0}")

                # If no tool calls, we are done. Return the text.
                if not response_message.tool_calls:
                    return Response({"response": response_message.content})
                
                # If there are tool calls, append to history and execute
                messages.append(response_message)
                
                for tool_call in response_message.tool_calls:
                     function_name = tool_call.function.name
                     arguments = json.loads(tool_call.function.arguments)
                     
                     print(f"DEBUG: Executing tool {function_name} with args {arguments}")
                     
                     if function_name == "save_anime":
                         # Execute Save Tool Locally
                         try:
                             obj, created = SavedAnime.objects.update_or_create(
                                 anime_id=arguments.get('anime_id'),
                                 defaults={
                                     'title': arguments.get('title'),
                                     'image_url': arguments.get('image_url'),
                                     'genres': ", ".join(arguments.get('genres', [])),
                                     'status': arguments.get('status', 'plan_to_watch'),
                                     'num_episodes': arguments.get('num_episodes'),
                                     'average_episode_duration': arguments.get('average_episode_duration')
                                 }
                             )
                             action = "saved" if created else "updated"
                             tool_result = f"Successfully {action} {arguments.get('title')} as {obj.get_status_display()}"
                         except Exception as e:
                             tool_result = f"Error saving anime: {str(e)}"
                     
                     elif function_name == "update_status":
                         # Execute Update Status Tool Locally
                         try:
                             title = arguments.get('title')
                             new_status = arguments.get('status')
                             anime = SavedAnime.objects.filter(title__icontains=title).first()
                             
                             if anime:
                                 anime.status = new_status
                                 anime.save()
                                 tool_result = f"Successfully updated '{anime.title}' to {anime.get_status_display()}"
                             else:
                                 tool_result = f"Could not find anime matching '{title}' in your list."
                         except Exception as e:
                             tool_result = f"Error updating status: {str(e)}"
                     elif function_name == "delete_anime":
                         # Execute Delete Tool Locally
                         try:
                             title = arguments.get('title')
                             anime = SavedAnime.objects.filter(title__icontains=title).first()
                             
                             if anime:
                                 deleted_title = anime.title
                                 anime.delete()
                                 tool_result = f"Successfully deleted '{deleted_title}' from your list."
                             else:
                                 tool_result = f"Could not find anime matching '{title}' in your list to delete."
                         except Exception as e:
                             tool_result = f"Error deleting anime: {str(e)}"

                     elif function_name == "get_anime_details":
                         # Map to MCP tool name 'get_details'
                         tool_result = run_mcp_tool("get_details", arguments)

                     else:
                         # Execute tool via MCP Bridge
                         tool_result = run_mcp_tool(function_name, arguments)
 
                     print(f"DEBUG: Tool result: {str(tool_result)[:100]}...")
                     
                     messages.append({
                         "tool_call_id": tool_call.id,
                         "role": "tool",
                         "name": function_name,
                         "content": tool_result,
                     })
            
            return Response({"response": "I'm sorry, I reached my maximum thinking limit."})
        except Exception as e:
            import traceback
            traceback.print_exc()
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class SearchAnimeView(APIView):
    def get(self, request):
        query = request.query_params.get('q')
        if not query:
            return Response({"error": "Query parameter 'q' is required"}, status=status.HTTP_400_BAD_REQUEST)
            
        try:
            # Call MCP tool
            # Reusing run_mcp_tool which executes 'node' subprocess
            result_json_str = run_mcp_tool("search_anime", {"query": query, "limit": 6})
            
            try:
                # The result is expected to be a JSON string from the MCP tool
                data = json.loads(result_json_str)
                return Response(data)
            except json.JSONDecodeError:
                return Response({"error": "Failed to parse search results", "raw": result_json_str}, status=500)
                
        except Exception as e:
             return Response({"error": str(e)}, status=500)

class ScheduleView(APIView):
    def get(self, request):
        try:
            available_minutes = int(request.query_params.get('minutes', 60))
            available_seconds = available_minutes * 60
            
            # Filter candidates: "watching" (priority) or "plan_to_watch"
            candidates = SavedAnime.objects.filter(
                status__in=[SavedAnime.WATCHING, SavedAnime.PLAN_TO_WATCH],
                average_episode_duration__isnull=False,
                average_episode_duration__gt=0
            )
            
            recommendations = []
            
            for anime in candidates:
                duration = anime.average_episode_duration
                if duration <= available_seconds:
                    max_episodes = available_seconds // duration
                    
                    # Cap at reasonable binge session (e.g., 5 eps)
                    max_episodes = min(max_episodes, 5)
                    
                    if max_episodes > 0:
                        recommendations.append({
                            "anime_id": anime.anime_id,
                            "title": anime.title,
                            "image_url": anime.image_url,
                            "episode_duration": duration // 60, # minutes
                            "can_watch": max_episodes,
                            "total_duration": (max_episodes * duration) // 60,
                            "status": anime.status
                        })
            
            # Sort by "watching" first, then by how much time it fills (descending)
            recommendations.sort(key=lambda x: (
                0 if x['status'] == 'watching' else 1, 
                -x['total_duration']
            ))
            
            return Response(recommendations)
            
        except ValueError:
             return Response({"error": "Invalid minutes parameter"}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
             return Response({"error": str(e)}, status=500)
