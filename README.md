# AnimeAI

A fully-featured Anime Tracking Application with AI-powered chat capabilities.

## 🚀 Features

- **Kanban Board**: Drag-and-drop interface to manage your anime list (Watching, Completed, Plan to Watch, Dropped).
- **AI Chat Assistant**: A powerful agent that can manage your entire library.
  - 🗣️ **Natural Conversation**: Talk to it like a friend.
  - 🔍 **Search & Add**: "Add Frieren to my watching list".
  - 🔄 **Update Status**: "I just finished Naruto, mark it as completed".
  - 🗑️ **Management**: "Remove Solo Leveling from my list".
  - 💡 **Smart Recommendations**: "Recommend me something similar to Attack on Titan".
  - 📅 **Seasonal Discovery**: "What are the best animes from Winter 2024?".
- **Statistics**: Visualize your watching habits and favorite genres.
- **Dark Mode**: Beautiful, responsive UI with light/dark theme support.
- **Schedule**: View upcoming episodes for anime you are watching.

## 🛠️ Stack

- **Frontend**: React, TypeScript, Vite, TailwindCSS, Electron
- **Backend**: Django, Django REST Framework, SQLite
- **AI**: Groq API (LLM Integration)

## 📦 Setup & Installation

Follow these steps to set up the project locally.

### Prerequisites
- Node.js (v16+)
- Python (v3.10+)
- [Groq API Key](https://console.groq.com) (Free)
- [MyAnimeList Client ID](https://myanimelist.net/apiconfig) (Optional, for search functionality)

### 1. Clone the Repository
```bash
git clone https://github.com/yourusername/anime-ai.git
cd anime-ai
```

### 2. Backend Setup
```bash
cd backend

# Create virtual environment
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure Environment Variables
# COPY .env.example to .env
cp .env.example .env

# Edit .env and add your API keys:
# GROQ_API_KEY=your_key_here
# MAL_CLIENT_ID=your_id_here
```

Run migrations to set up the database:
```bash
python manage.py migrate
```

### 3. Frontend Setup
```bash
cd ../frontend
npm install
```

## 🏃‍♂️ Running the App

You can start the entire application (Backend + Frontend + Electron) with a single command from the root directory:

```bash
# Make the script executable (only needed once)
chmod +x start_app.sh

# Run the app
./start_app.sh
```

### Manual Start (Alternative)
If you prefer running terminals separately:

**Terminal 1 (Backend):**
```bash
cd backend
source venv/bin/activate
# Load env vars manually if needed
export GROQ_API_KEY=your_key
python manage.py runserver 0.0.0.0:8000
```

**Terminal 2 (Frontend):**
```bash
cd frontend
npm run dev:electron
```

## 🔒 Security Note
This project uses a `.env` file to store sensitive API keys. This file is included in `.gitignore` and **should never be committed to GitHub**. Always use `.env.example` as a template.

## 🤝 Contributing
1. Fork the repo
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License
Distributed under the MIT License.
