import React, { useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { ChatInterface } from './ChatInterface';

export const ChatBubble: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
            {isOpen && (
                <div className="mb-4 bg-white dark:bg-anime-gray border border-gray-200 dark:border-gray-700 rounded-lg shadow-2xl w-[90vw] md:w-[400px] h-[70vh] md:h-[600px] overflow-hidden flex flex-col animate-in slide-in-from-bottom-10 fade-in duration-200">
                    <div className="p-2 bg-anime-cream dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex justify-end items-center">
                        <button onClick={() => setIsOpen(false)} className="text-gray-400 dark:text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 p-1">
                            <X size={20} />
                        </button>
                    </div>
                    <div className="flex-1 overflow-hidden">
                        <ChatInterface />
                    </div>
                </div>
            )}

            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`p-4 rounded-full shadow-lg transition-all ${isOpen ? 'bg-gray-800 hover:bg-black' : 'bg-anime-orange hover:bg-anime-orange-light'
                    } text-white hover:scale-110 active:scale-95`}
            >
                {isOpen ? <X size={24} /> : <MessageCircle size={24} />}
            </button>
        </div>
    );
};
