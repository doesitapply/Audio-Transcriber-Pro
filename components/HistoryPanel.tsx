
import React from 'react';
import { TranscriptionResult, Status } from '../types';
import { PlusIcon, MicIcon, FileIcon } from './Icons';

interface HistoryPanelProps {
  results: TranscriptionResult[];
  currentResultId: string | null;
  onSelectResult: (id: string) => void;
  onNewSession: () => void;
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({ results, currentResultId, onSelectResult, onNewSession }) => {
  return (
    <aside className="w-80 h-full bg-brand-dark/40 backdrop-blur-3xl border-r border-white/5 flex flex-col flex-shrink-0 z-20 overflow-hidden">
      <div className="p-6 border-b border-white/5 flex-shrink-0">
        <button
          onClick={onNewSession}
          className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-brand-primary text-white font-black uppercase tracking-widest text-[11px] rounded-2xl hover:bg-brand-primary/90 transition-all shadow-lg shadow-brand-primary/20 active:scale-95"
        >
          <PlusIcon className="w-4 h-4" />
          <span>New Mission</span>
        </button>
      </div>
      
      <div className="flex-1 overflow-y-auto p-6 space-y-6 min-h-0">
        <div>
          <h2 className="text-[10px] font-black text-neutral-500 uppercase tracking-[0.2em] mb-4 flex-shrink-0">Operations Log</h2>
          {results.length === 0 ? (
             <div className="p-8 text-center rounded-3xl border-2 border-dashed border-white/5">
                 <p className="text-xs text-neutral-600 font-medium">No active sessions indexed.</p>
             </div>
          ) : (
              <div className="space-y-3">
                  {results.map(result => {
                      const isActive = result.id === currentResultId;
                      const isLive = result.fileName.startsWith('Live');
                      return (
                          <button
                              key={result.id}
                              onClick={() => onSelectResult(result.id)}
                              className={`w-full text-left p-4 rounded-2xl flex items-center gap-4 transition-all group border ${
                                  isActive 
                                      ? 'bg-brand-primary/10 border-brand-primary/30 shadow-xl shadow-brand-primary/5' 
                                      : 'bg-white/5 border-transparent hover:bg-white/10'
                              }`}
                          >
                              <div className={`w-10 h-10 rounded-xl flex-shrink-0 flex items-center justify-center transition-colors ${isActive ? 'bg-brand-primary text-white' : 'bg-white/10 text-neutral-500 group-hover:text-neutral-300'}`}>
                                  {isLive ? <MicIcon className="w-5 h-5" /> : <FileIcon className="w-5 h-5" />}
                              </div>
                              <div className="flex-grow min-w-0">
                                  <p className={`font-bold text-sm truncate ${isActive ? 'text-white' : 'text-neutral-400 group-hover:text-neutral-200'}`}>{result.fileName}</p>
                                  <div className="flex items-center gap-2 mt-1">
                                      <div className={`w-1.5 h-1.5 rounded-full ${
                                          result.status === Status.Loading ? 'bg-brand-secondary animate-pulse' :
                                          result.status === Status.Error ? 'bg-brand-danger' : 'bg-neutral-600'
                                      }`}></div>
                                      <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-600">
                                          {result.status === Status.Loading ? 'Processing' : 
                                           result.status === Status.Error ? 'Critical Error' : 'Ready'}
                                      </p>
                                  </div>
                              </div>
                          </button>
                      )
                  })}
              </div>
          )}
        </div>
      </div>
    </aside>
  );
};
