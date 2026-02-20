
import React, { useRef, useEffect, useState } from 'react';
import { LiveRecordingState, Objection } from '../types';
import { StopIcon, ActivityIcon, IntelligenceIcon } from './Icons';
import { AudioVisualizer } from './AudioVisualizer';
import { ObjectionToast } from './ObjectionToast';
import * as geminiService from '../services/geminiService';

interface LiveHUDProps {
  transcript: string;
  time: number;
  state: LiveRecordingState;
  onStop: () => void;
  mediaStream?: MediaStream | null;
  onObjectionsDetected?: (newObs: Objection[]) => void;
}

export const LiveHUD: React.FC<LiveHUDProps> = ({ transcript, time, state, onStop, mediaStream, onObjectionsDetected }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [objections, setObjections] = useState<Objection[]>([]);
  const lastAnalyzedTranscriptRef = useRef('');
  const formattedTime = new Date(time * 1000).toISOString().substr(14, 5);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [transcript]);

  useEffect(() => {
    if (state !== 'live' || !transcript) return;
    const words = transcript.split(' ');
    const lastWordCount = lastAnalyzedTranscriptRef.current.split(' ').length;
    if (words.length - lastWordCount > 20) {
      const newSnippet = transcript.substring(lastAnalyzedTranscriptRef.current.length);
      lastAnalyzedTranscriptRef.current = transcript;
      geminiService.detectObjections(newSnippet).then(newObs => {
        if (newObs.length > 0) {
          setObjections(prev => [...prev, ...newObs]);
          if (onObjectionsDetected) onObjectionsDetected(newObs);
        }
      });
    }
  }, [transcript, state, onObjectionsDetected]);

  return (
    <div className="h-full w-full flex flex-col bg-[#010101] pt-safe animate-fade-in overflow-hidden relative font-sans">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1000px] h-[1000px] bg-brand-primary/5 rounded-full blur-[180px] pointer-events-none animate-pulse-subtle"></div>
      
      <header className="px-12 py-8 flex justify-between items-center relative z-20 bg-black/40 backdrop-blur-3xl border-b border-white/5">
          <div className="flex items-center gap-6">
              <div className="w-14 h-14 rounded-2xl forensic-glass flex items-center justify-center border border-white/10 shadow-2xl relative">
                <AudioVisualizer stream={mediaStream || null} isRecording={state === 'live'} />
              </div>
              <div className="flex flex-col">
                  <span className="text-3xl font-black text-white tabular-nums tracking-tighter leading-none mb-1">{formattedTime}</span>
                  <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-brand-danger animate-pulse shadow-[0_0_10px_#F43F5E]"></div>
                      <span className="text-[10px] font-black text-neutral-500 uppercase tracking-[0.3em]">Technical Link: Live Diarization</span>
                  </div>
              </div>
          </div>

          <div className="hidden lg:flex items-center gap-10">
              <TelemetryItem icon={<ActivityIcon className="w-4 h-4"/>} label="Signal Quality" value="Forensic A+" color="text-brand-secondary" />
              <TelemetryItem icon={<IntelligenceIcon className="w-4 h-4"/>} label="Density" value="84.2 TPS" color="text-brand-primary" />
          </div>

          <button
              onClick={onStop}
              className="flex items-center gap-4 px-8 py-4 forensic-glass hover:bg-brand-danger/20 border border-white/10 hover:border-brand-danger/40 rounded-[1.5rem] transition-all group active:scale-95 shadow-2xl"
          >
              <div className="w-6 h-6 rounded-lg bg-brand-danger/20 flex items-center justify-center transition-transform group-hover:scale-110">
                  <StopIcon className="w-3 h-3 text-brand-danger"/>
              </div>
              <span className="text-[11px] font-black text-white uppercase tracking-[0.3em]">End Ingest</span>
          </button>
      </header>

      <div className="flex-1 overflow-hidden flex flex-col px-12 relative z-20">
        <div ref={scrollRef} className="flex-1 overflow-y-auto no-scrollbar py-24 pr-10 scroll-smooth">
            {transcript ? (
                <div className="flex flex-col gap-16 max-w-6xl mx-auto">
                    {transcript.split('. ').map((sentence, idx, arr) => {
                        const isLast = idx === arr.length - 1;
                        return (
                            <p 
                                key={idx} 
                                className={`text-4xl md:text-6xl font-black leading-tight tracking-tighter transition-all duration-1000 ${isLast ? 'text-white text-glow-cyan' : 'text-neutral-800 opacity-20'}`}
                            >
                                {sentence}{idx < arr.length - 1 ? '.' : ''}
                            </p>
                        );
                    })}
                </div>
            ) : (
                <div className="h-full flex flex-col items-center justify-center gap-8">
                    <div className="w-24 h-24 rounded-[2rem] bg-brand-primary/5 flex items-center justify-center animate-pulse border border-brand-primary/20 shadow-2xl">
                        <div className="w-4 h-4 bg-brand-primary rounded-full shadow-[0_0_15px_#8B5CF6]"></div>
                    </div>
                    <div className="flex flex-col items-center gap-2">
                        <p className="text-sm font-black text-neutral-600 uppercase tracking-[0.5em]">Synchronizing Uplink</p>
                        <p className="text-[10px] font-bold text-neutral-800 uppercase tracking-widest">Awaiting Diarization Stream...</p>
                    </div>
                </div>
            )}
        </div>
      </div>

      <div className="absolute top-44 right-12 z-50 flex flex-col items-end gap-5 pointer-events-none max-w-md">
          {objections.map(o => (
            <ObjectionToast key={o.id} objection={o} onDismiss={(id) => setObjections(prev => prev.filter(x => x.id !== id))} />
          ))}
      </div>

      <div className="px-12 py-6 border-t border-white/5 bg-black/40 backdrop-blur-2xl relative z-30 flex justify-between items-center">
          <p className="text-[10px] font-mono text-neutral-700 font-bold uppercase tracking-[0.4em]">Node Protocol: Forensic-Stream-Alpha</p>
          <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-brand-secondary"></div>
                  <span className="text-[9px] font-black text-neutral-600 uppercase tracking-widest">Intelligence Locked</span>
              </div>
          </div>
      </div>
    </div>
  );
};

const TelemetryItem: React.FC<{ icon: React.ReactNode, label: string, value: string, color: string }> = ({ icon, label, value, color }) => (
    <div className="flex items-center gap-4">
        <div className={`p-2.5 rounded-xl bg-white/5 border border-white/5 ${color}`}>{icon}</div>
        <div className="flex flex-col">
            <span className="text-[8px] font-black text-neutral-600 uppercase tracking-widest mb-0.5">{label}</span>
            <span className={`text-[11px] font-black uppercase tracking-widest ${color}`}>{value}</span>
        </div>
    </div>
);
