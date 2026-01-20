import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { KanbanBoard } from './components/KanbanBoard';
import { ChatBubble } from './components/ChatBubble';
import { AnalyticsView } from './components/AnalyticsView';
import { ChatInterface } from './components/ChatInterface';
import { SettingsPage } from './components/SettingsPage';
import { SmartCollections } from './components/SmartCollections';

import { WatchSchedule } from './components/WatchSchedule';

const LayoutContent = () => {
  const location = useLocation();
  const isChatPage = location.pathname === '/chat';

  return (
    <div className="min-h-screen bg-anime-cream dark:bg-anime-dark dark:text-gray-100 flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Routes>
          <Route path="/" element={<KanbanBoard />} />
          <Route path="/stats" element={<AnalyticsView />} />
          <Route path="/list" element={<KanbanBoard />} />
          <Route path="/collections" element={<SmartCollections />} />
          <Route path="/schedule" element={<WatchSchedule />} />
          <Route path="/chat" element={
            <div className="h-[80vh] bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100">
              <ChatInterface />
            </div>
          } />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </main>

      {!isChatPage && <ChatBubble />}
    </div>
  );
};

import { ThemeProvider } from './context/ThemeProvider';

function App() {
  return (
    <ThemeProvider>
      <Router>
        <LayoutContent />
      </Router>
    </ThemeProvider>
  );
}

export default App;
