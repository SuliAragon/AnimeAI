import os
import json
import subprocess
import sys

# Mock settings
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

def run_mcp_tool_test(tool_name, arguments):
    mcp_server_path = os.path.join(BASE_DIR, '../mcp-server/build/index.js')
    
    # Load env vars from .env
    env = os.environ.copy()
    env_path = os.path.join(BASE_DIR, '.env')
    if os.path.exists(env_path):
        with open(env_path, 'r') as f:
            for line in f:
                if '=' in line and not line.startswith('#'):
                    key, value = line.strip().split('=', 1)
                    env[key] = value
    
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
            env=env
        )
        
        init_req = {
            "jsonrpc": "2.0",
            "id": 0,
            "method": "initialize",
            "params": {
                "protocolVersion": "2024-11-05",
                "capabilities": {},
                "clientInfo": {"name": "test-client", "version": "1.0"}
            }
        }

        # Send Init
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
        
        if result and "error" in result:
            return f"Error from server: {result['error']}"

        return "No content returned from tool."

    except Exception as e:
        return f"Error executing tool: {str(e)}"

if __name__ == "__main__":
    # Test valid call: Search for One Piece
    print("-" * 50)
    output = run_mcp_tool_test("search_anime", {"query": "One Piece", "limit": 1})
    print("Output Snippet:", output[:500])
    
    if "Error" in output:
        sys.exit(1)
    
    print("-" * 50)
    print("Verification Successful!")
