import React, { useState, useRef, useEffect } from 'react';
import { Send, User, Bot, Loader2, Menu } from 'lucide-react';
import { Message } from '../types';
import { MathRenderer } from './MathRenderer';
import { motion, AnimatePresence } from 'motion/react';

interface ChatProps {
  messages: Message[];
  onSendMessage: (content: string) => void;
  isLoading: boolean;
  onToggleSidebar: () => void;
}

export const Chat: React.FC<ChatProps> = ({ messages, onSendMessage, isLoading, onToggleSidebar }) => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      onSendMessage(input.trim());
      setInput('');
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-white relative min-w-0">
      {/* Mobile Header */}
      <div className="md:hidden flex items-center gap-3 p-4 border-b border-slate-100 bg-white/80 backdrop-blur-md sticky top-0 z-20">
        <button 
          onClick={onToggleSidebar}
          className="p-2 -ml-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
        >
          <Menu size={24} />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white shadow-md shadow-indigo-100">
            <Bot size={18} />
          </div>
          <span className="font-bold text-slate-900">MathMate</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 md:space-y-8">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto px-4">
            <div className="w-12 h-12 md:w-16 md:h-16 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600 mb-4 md:mb-6">
              <Bot size={32} className="md:w-8 md:h-8 w-6 h-6" />
            </div>
            <h2 className="text-xl md:text-2xl font-bold text-slate-900 mb-2">Welcome to MathMate!</h2>
            <p className="text-sm md:text-base text-slate-500">
              I'm your specialized math tutor. Ask me any question, and I'll help you solve it step-by-step using your teacher's methods.
            </p>
          </div>
        )}

        <AnimatePresence initial={false}>
          {messages.map((message) => (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-3 md:gap-4 ${message.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div className={`w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm ${
                message.role === 'user' 
                  ? 'bg-slate-900 text-white' 
                  : 'bg-indigo-600 text-white'
              }`}>
                {message.role === 'user' ? <User size={16} className="md:w-5 md:h-5" /> : <Bot size={16} className="md:w-5 md:h-5" />}
              </div>
              
              <div className={`max-w-[85%] md:max-w-[80%] p-4 md:p-5 rounded-2xl shadow-sm text-sm md:text-base ${
                message.role === 'user'
                  ? 'bg-slate-50 text-slate-800 rounded-tr-none'
                  : 'bg-white border border-slate-100 text-slate-800 rounded-tl-none'
              }`}>
                <MathRenderer content={message.content} />
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {isLoading && (
          <div className="flex gap-3 md:gap-4">
            <div className="w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl bg-indigo-600 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
              <Bot size={16} className="md:w-5 md:h-5" />
            </div>
            <div className="bg-white border border-slate-100 p-4 md:p-5 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-2 text-slate-400 italic text-sm md:text-base">
              <Loader2 size={16} className="animate-spin md:w-4 md:h-4" />
              MathMate is thinking...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 md:p-6 bg-white border-t border-slate-100">
        <form onSubmit={handleSubmit} className="max-w-4xl mx-auto relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a math question..."
            className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 md:py-4 pl-4 md:pl-6 pr-14 md:pr-16 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm md:text-base text-slate-800 placeholder:text-slate-400"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="absolute right-1.5 top-1.5 bottom-1.5 px-3 md:px-4 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:hover:bg-indigo-600 transition-all flex items-center justify-center"
          >
            <Send size={16} className="md:w-4 md:h-4" />
          </button>
        </form>
        <p className="text-center text-[9px] md:text-[10px] text-slate-400 mt-3 md:mt-4 uppercase tracking-widest font-bold">
          Powered by Gemini AI • MathMate v1.0
        </p>
      </div>
    </div>
  );
}
;
