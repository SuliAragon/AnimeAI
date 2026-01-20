import os
import django
import sys
import json
import subprocess

# Setup Django Environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'anime_backend.settings')
django.setup()

from api.models import SavedAnime
from django.conf import settings

def load_env_file(filepath):
    """Load environment variables from a .env file."""
    env_vars = {}
    try:
        with open(filepath) as f:
            for line in f:
                if line.strip() and not line.startswith('#'):
                    key, value = line.strip().split('=', 1)
                    env_vars[key] = value.strip('"').strip("'")
    except FileNotFoundError:
        print(f"Warning: {filepath} not found.")
    return env_vars

# Load .env manually from current directory (backend/)
env_vars = load_env_file(os.path.join(os.path.dirname(os.path.abspath(__file__)), '.env'))
os.environ.update(env_vars)

def run_get_details(anime_id):
    """
    Simulates calling the MCP get_details tool via subprocess (as done in views.py)
    """
    mcp_server_path = os.path.join(settings.BASE_DIR, '../mcp-server/build/index.js')
    
    request = {
        "jsonrpc": "2.0",
        "id": 1,
        "method": "tools/call",
        "params": {
            "name": "get_details",
            "arguments": {"anime_id": anime_id}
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
        
        # Init handshake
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
            if not line: break
            try:
                resp = json.loads(line)
                if resp.get("id") == 0: break
            except: pass

        # Send Tool Call
        process.stdin.write(json.dumps(request) + "\n")
        process.stdin.flush()
        
        # Read Response
        result = None
        while True:
            line = process.stdout.readline()
            if not line: break
            try:
                resp = json.loads(line)
                if resp.get("id") == 1:
                    result = resp
                    break
            except: continue
            
        process.terminate()
        
        if result and "result" in result:
             content = result["result"].get("content", [])
             if content:
                 return json.loads(content[0].get("text", "{}"))
        return None

    except Exception as e:
        print(f"Error fetching details for {anime_id}: {e}")
        return None

def backfill():
    animes = SavedAnime.objects.filter(num_episodes__isnull=True) | SavedAnime.objects.filter(average_episode_duration__isnull=True)
    total = animes.count()
    print(f"Found {total} animes to update...")
    
    for i, anime in enumerate(animes):
        print(f"[{i+1}/{total}] Fetching data for: {anime.title} ({anime.anime_id})")
        details = run_get_details(anime.anime_id)
        
        if details:
            if 'num_episodes' in details:
                anime.num_episodes = details['num_episodes']
            
            if 'average_episode_duration' in details:
                anime.average_episode_duration = details['average_episode_duration']
            
            anime.save()
            print(f"  -> Updated! Ep: {anime.num_episodes}, Dur: {anime.average_episode_duration}")
        else:
            print("  -> Failed to get details.")

if __name__ == '__main__':
    backfill()
