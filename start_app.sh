#!/bin/bash

# Build MCP Server
echo "Building MCP Server..."
cd mcp-server
npm install
npm run build
cd ..

# Kill any process running on port 8000 or 5173
echo "Cleaning up ports..."
lsof -ti:8000,5173 | xargs kill -9 2>/dev/null || true

# Start Backend
echo "Starting Django Backend..."
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python3 manage.py migrate
# Load env vars explicitly
if [ -f .env ]; then
  export $(grep -v '^#' .env | xargs)
  echo "Environment variables loaded from .env"
else
  echo "WARNING: .env file not found in backend!"
fi

python3 manage.py runserver 0.0.0.0:8000 &
BACKEND_PID=$!
cd ..

# Start Frontend
echo "Starting Frontend..."
cd frontend
npm install
npm run dev:electron &
FRONTEND_PID=$!
cd ..

echo "Application running!"
echo "Backend: http://localhost:8000"
echo "Frontend: http://localhost:5173"
echo "Press Ctrl+C to stop."

# Wait for process
trap "kill $BACKEND_PID $FRONTEND_PID; exit" INT
wait
