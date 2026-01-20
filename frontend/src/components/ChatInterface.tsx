import React, { useState } from 'react';
import { Send, Bot } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { useStore } from '../store';
import { sendChatMessage } from '../api';
import { useTranslation } from 'react-i18next';

export const ChatInterface: React.FC = () => {
    const { t } = useTranslation();
    const { chatHistory, addChatMessage, loading, setLoading, fetchSavedAnimes } = useStore();
    const [input, setInput] = useState('');

    React.useEffect(() => {
        if (chatHistory.length === 0) {
            addChatMessage('bot', t('chat.welcomeMessage'));
        }
    }, []);

    const handleSend = async () => {
        if (!input.trim() || loading) return;

        const message = input;
        setInput('');
        addChatMessage('user', message);
        setLoading(true);

        try {
            const response = await sendChatMessage(message, chatHistory);
            addChatMessage('bot', response);
        } catch (error) {
            addChatMessage('bot', t('chat.error'));
        } finally {
            setLoading(false);
            // Refresh the list to reflect any changes (saves/updates)
            fetchSavedAnimes();
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    return (
        <div className="flex flex-col h-full bg-white dark:bg-anime-gray rounded-lg overflow-hidden h-full">
            <div className="p-4 bg-white dark:bg-anime-gray border-b border-gray-100 dark:border-gray-700 flex items-center gap-2">
                <Bot className="text-anime-orange" />
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">{t('chat.title')}</h2>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-anime-cream dark:bg-gray-800">
                {chatHistory.map((msg, idx) => (
                    <div
                        key={idx}
                        className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                        <div
                            className={`max-w-[85%] rounded-2xl px-5 py-3 shadow-sm ${msg.sender === 'user'
                                ? 'bg-anime-orange text-white rounded-tr-none'
                                : 'bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 border border-gray-100 dark:border-gray-600 rounded-tl-none'
                                }`}
                        >
                            <div className={`prose ${msg.sender === 'user' ? 'prose-invert' : ''} max-w-none text-sm md:text-base`}>
                                <ReactMarkdown
                                    components={{
                                        img: ({ node, ...props }) => (
                                            <img {...props} referrerPolicy="no-referrer" className="rounded-lg max-w-full h-auto my-2 border border-gray-200 shadow-sm" />
                                        )
                                    }}
                                >
                                    {msg.text}
                                </ReactMarkdown>
                            </div>
                        </div>
                    </div>
                ))}
                {loading && (
                    <div className="flex justify-start">
                        <div className="bg-white dark:bg-gray-700 border border-gray-100 dark:border-gray-600 text-gray-500 dark:text-gray-300 rounded-2xl rounded-tl-none px-4 py-2 animate-pulse shadow-sm text-sm">
                            {t('chat.thinking')}
                        </div>
                    </div>
                )}
            </div>

            <div className="p-4 bg-white dark:bg-anime-gray border-t border-gray-100 dark:border-gray-700">
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder={t('chat.placeholder')}
                        className="flex-1 bg-anime-cream dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-full px-5 py-3 border border-gray-200 dark:border-gray-600 focus:outline-none focus:border-anime-orange focus:ring-1 focus:ring-anime-orange transition-all placeholder-gray-400"
                        disabled={loading}
                    />
                    <button
                        onClick={handleSend}
                        disabled={loading || !input.trim()}
                        className="bg-anime-orange hover:bg-anime-orange-light disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-full p-3 transition-colors shadow-sm"
                    >
                        <Send size={20} />
                    </button>
                </div>
            </div>
        </div>
    );
};
