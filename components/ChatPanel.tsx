
import React, { useState, useEffect, useRef } from 'react';
import { Message, Status } from '../types';
import { SendIcon, UserGroupIcon, SparklesIcon, FolderIcon } from './Icons';
import { Loader } from './Loader';

interface ChatPanelProps {
  history: Message[];
  status: Status;
  error?: string;
  onSendMessage: (message: string) => void;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({ history, status, error, onSendMessage }) => {
  const [input, setInput] = useState('');
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [history]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && status !== Status.Loading) {
      onSendMessage(input.trim());
      setInput('');
    }
  };

  return (
    <div className="w-full h-full flex flex-col bg-transparent overflow-hidden">
      <div ref={chatContainerRef} className="flex-1 p-6 space-y-6 overflow-y-auto no-scrollbar min-h-0">
        {history.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center p-10 opacity-50">
            <div className="w-16 h-16 rounded-3xl bg-white/5 flex items-center justify-center mb-6">
              <SparklesIcon className="w-8 h-8 text-neutral-500" />
            </div>
            <h4 className="text-lg font-bold text-white mb-2">Tactical Consultation</h4>
            <p className="text-sm text-neutral-400 max-w-xs">Ask anything about the record. Use specific citations to trigger Grounded Case Law verification.</p>
          </div>
        )}
        {history.map((msg, index) => (
          <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`flex gap-3 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className={`w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center mt-1 ${msg.role === 'user' ? 'bg-brand-primary/20 text-brand-primary' : 'bg-brand-secondary/20 text-brand-secondary'}`}>
                {msg.role === 'user' ? <UserGroupIcon className="w-4 h-4"/> : <SparklesIcon className="w-4 h-4"/>}
              </div>
              <div className="flex flex-col gap-2">
                <div
                  className={`px-5 py-4 rounded-2xl text-sm leading-relaxed shadow-lg ${
                    msg.role === 'user' ? 'bg-brand-primary text-white rounded-tr-none' : 'glass-panel text-neutral-200 rounded-tl-none border-white/10'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                </div>
                
                {msg.groundingChunks && msg.groundingChunks.length > 0 && (
                   <div className="flex flex-wrap gap-2 animate-fade-in">
                      {msg.groundingChunks.map((chunk, i) => chunk.web && (
                        <a key={i} href={chunk.web.uri} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-2 py-1 bg-white/5 border border-white/10 rounded-lg text-[10px] text-neutral-400 hover:text-brand-primary hover:border-brand-primary/40 transition-all">
                           <FolderIcon className="w-3 h-3"/> {chunk.web.title}
                        </a>
                      ))}
                   </div>
                )}
              </div>
            </div>
          </div>
        ))}
        {status === Status.Loading && (
          <div className="flex justify-start">
             <div className="flex gap-3">
               <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center animate-pulse"><SparklesIcon className="w-4 h-4 text-neutral-500"/></div>
               <div className="glass-panel px-6 py-4 rounded-2xl rounded-tl-none border-white/10">
                  <div className="flex items-center gap-3">
                    <div className="w-1.5 h-1.5 bg-brand-primary rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
                    <div className="w-1.5 h-1.5 bg-brand-primary rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    <div className="w-1.5 h-1.5 bg-brand-primary rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                  </div>
               </div>
             </div>
          </div>
        )}
      </div>
      <div className="p-6 border-t border-white/5 bg-black/20 backdrop-blur-xl flex-shrink-0">
        <form onSubmit={handleSubmit} className="relative group">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Search records or verify case law..."
            disabled={status === Status.Loading}
            className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 pr-16 text-sm text-white placeholder-neutral-500 focus:ring-2 focus:ring-brand-primary/50 focus:outline-none transition-all disabled:opacity-50 group-hover:border-white/20"
          />
          <button
            type="submit"
            disabled={status === Status.Loading || !input.trim()}
            className="absolute right-3 top-3 p-2 bg-brand-primary text-white rounded-xl hover:bg-brand-primary/90 transition-all disabled:opacity-50 shadow-lg shadow-brand-primary/20 active:scale-90"
            aria-label="Send"
          >
            <SendIcon className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
};
