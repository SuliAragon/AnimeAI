import os
import django
import sys
import json
import subprocess
from django.db.models import Q
from dotenv import load_dotenv

# Load env vars from backend/.env
load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), '.env'))

# Setup Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'anime_backend.settings')
django.setup()

from api.models import SavedAnime
from django.conf import settings

def run_mcp_tool(tool_name, arguments):
    """
    Executes the MCP server as a subprocess to handle the tool call.
    Copied from views.py for standalone execution.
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
        
        # Send Init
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
        process.stdin.write(json.dumps(init_req) + "\n")
        process.stdin.flush()
        
        # Read Init Response
        while True:
            line = process.stdout.readline()
            if not line:
                break
            try:
                resp = json.loads(line)
                if resp.get("id") == 0:
                    break 
            except:
                pass 
                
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
             content = result["result"].get("content", [])
             if content:
                 return content[0].get("text", "")
        return None

    except Exception as e:
        print(f"Error executing tool: {str(e)}")
        return None

def backfill_genres():
    # Find anime with empty genres
    incomplete_anime = SavedAnime.objects.filter(Q(genres__isnull=True) | Q(genres=''))
    
    count = incomplete_anime.count()
    print(f"Found {count} anime entries missing genres.")
    
    if count == 0:
        print("No backfill needed.")
        return

    for anime in incomplete_anime:
        print(f"Fetching details for: {anime.title} (ID: {anime.anime_id})...")
        
        # Call get_details
        response_text = run_mcp_tool("get_details", {"anime_id": anime.anime_id})
        
        if response_text:
            try:
                data = json.loads(response_text)
                
                # Extract genres
                # MAL API returns genres as list of objects: [{id: 1, name: "Action"}, ...]
                genres_data = data.get('genres', [])
                genre_names = [g.get('name') for g in genres_data]
                
                if genre_names:
                    anime.genres = ", ".join(genre_names)
                    anime.save()
                    print(f"-> Updated with genres: {anime.genres}")
                else:
                    print("-> No genres found in API response.")
                    
            except json.JSONDecodeError:
                print("-> Error decoding API response.")
            except Exception as e:
                 print(f"-> Error processing: {e}")
        else:
            print("-> Failed to get response from MCP tool.")

if __name__ == "__main__":
    backfill_genres()
