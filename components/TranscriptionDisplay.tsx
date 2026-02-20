
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { PencilIcon, SparklesIcon, ScaleIcon, CloseIcon, PlusIcon, VolumeIcon, CopyIcon, SearchIcon, IntelligenceIcon } from './Icons';
import { Loader } from './Loader';
import { Status, TranscriptionResult, LegalPersona, EvidenceClip } from '../types';
import * as geminiService from '../services/geminiService';

interface TranscriptionDisplayProps {
  result: TranscriptionResult;
  memory: any;
  onSummarize: (persona: LegalPersona) => void;
  onLegalAnalysis: (persona: LegalPersona) => void;
  onUpdateTranscription: (text: string) => void;
  onSendMessage: (message: string) => void;
  onPlaySpeech: () => void;
  onAddToDraft: (text: string) => void;
  onClipEvidence: (clip: EvidenceClip) => void;
  onClose: () => void;
  onUpdateResult: (id: string, updates: Partial<TranscriptionResult>) => void;
}

type Tab = 'record' | 'analysis';

export const TranscriptionDisplay: React.FC<TranscriptionDisplayProps> = ({ result, onSummarize, onLegalAnalysis, onUpdateTranscription, onSendMessage, onClipEvidence, onClose, onUpdateResult }) => {
  const [activeTab, setActiveTab] = useState<Tab>('record');
  const [isEditing, setIsEditing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSpeaker, setFilterSpeaker] = useState<string | null>(null);
  const [localText, setLocalText] = useState(result.transcription);
  const [refiningLineId, setRefiningLineId] = useState<string | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);

  const parsedLines = useMemo(() => {
    return result.transcription.split('\n').filter(l => l.trim()).map((line, idx) => {
      const speakerMatch = line.match(/^\*\*([^*]+)\*\*:/);
      const timeMatch = line.match(/\[(\d{2}:\d{2})\]/);
      const speaker = speakerMatch ? speakerMatch[1] : 'SYSTEM';
      const time = timeMatch ? timeMatch[1] : '00:00';
      const content = line.replace(/^\*\*([^*]+)\*\*:/, '').replace(/\[\d{2}:\d{2}\]/, '').trim();
      
      return {
        id: `line-${idx}`,
        speaker,
        time,
        content,
        isCritical: /objection|ruling|denied|granted|bias|error|violation|contempt/i.test(line),
        isSearchHit: searchQuery && content.toLowerCase().includes(searchQuery.toLowerCase())
      };
    });
  }, [result.transcription, searchQuery]);

  const uniqueSpeakers = useMemo(() => {
    return Array.from(new Set(parsedLines.map(l => l.speaker)));
  }, [parsedLines]);

  const filteredLines = useMemo(() => {
    return parsedLines.filter(l => !filterSpeaker || l.speaker === filterSpeaker);
  }, [parsedLines, filterSpeaker]);

  const handleTabChange = (t: Tab) => {
    setActiveTab(t);
    if (t === 'analysis' && result.summaryStatus === Status.Idle) {
      onSummarize(LegalPersona.FederalAppellate);
      onLegalAnalysis(LegalPersona.FederalAppellate);
    }
  };

  const playAudio = async () => {
    if (result.speechStatus === Status.Loading) return;
    if (result.briefingAudio) return startPlayback(result.briefingAudio);
    onUpdateResult(result.id, { speechStatus: Status.Loading });
    try {
      const base64 = await geminiService.generateBriefingAudio(result.summary || result.transcription.substring(0, 1000));
      onUpdateResult(result.id, { briefingAudio: base64, speechStatus: Status.Success });
      startPlayback(base64);
    } catch (e) {
      onUpdateResult(result.id, { speechStatus: Status.Error });
    }
  };

  const handleNeuralRefine = async (line: any) => {
    setRefiningLineId(line.id);
    try {
      const refinedText = await geminiService.refineTranscriptionSegment(line.content);
      const newTranscript = result.transcription.replace(line.content, refinedText);
      onUpdateTranscription(newTranscript);
    } catch (e) {
      console.error("Refinement failed", e);
    } finally {
      setRefiningLineId(null);
    }
  };

  const startPlayback = async (base64: string) => {
    if (!audioContextRef.current) audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    const ctx = audioContextRef.current;
    const bytes = geminiService.decodeBase64(base64);
    const buffer = await geminiService.decodeAudioData(bytes, ctx, 24000, 1);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start();
  };

  const scrollToLine = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="h-full w-full flex flex-col bg-brand-dark overflow-hidden animate-fade-in relative min-h-0">
      {/* Tactical Control Bar */}
      <header className="px-6 py-4 forensic-glass flex justify-between items-center z-50 pt-safe shadow-2xl flex-shrink-0">
        <div className="flex items-center gap-4 md:gap-6">
          <button onClick={onClose} className="p-2.5 hover:bg-white/5 rounded-2xl text-neutral-500 hover:text-white transition-all active:scale-90">
            <CloseIcon className="w-5 h-5 md:w-6 md:h-6"/>
          </button>
          <div className="hidden sm:flex flex-col">
            <h2 className="text-sm md:text-base font-black text-white tracking-tight truncate max-w-[150px] md:max-w-[250px]">{result.fileName}</h2>
            <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[9px] font-black uppercase tracking-[0.25em] text-brand-primary">Uplink Active</span>
                <span className="hidden md:inline-block text-[8px] px-2 py-0.5 bg-brand-primary/10 text-brand-primary rounded-lg font-black border border-brand-primary/20">REVERSAL: {result.insights?.metrics.reversalProbability || 0}%</span>
            </div>
          </div>
        </div>

        <div className="flex gap-1 forensic-glass p-1 rounded-2xl border border-white/5 shadow-inner">
          <TabButton active={activeTab === 'record'} label="VERBATIM" onClick={() => handleTabChange('record')} icon={<PencilIcon className="w-4 h-4"/>} />
          <TabButton active={activeTab === 'analysis'} label="AUDIT" onClick={() => handleTabChange('analysis')} icon={<IntelligenceIcon className="w-4 h-4"/>} />
        </div>

        <div className="flex items-center gap-3">
            <button onClick={playAudio} className={`w-10 h-10 md:w-12 md:h-12 rounded-2xl flex items-center justify-center transition-all ${result.speechStatus === Status.Loading ? 'bg-brand-primary text-white animate-pulse' : 'forensic-glass text-neutral-400 hover:text-white hover:border-brand-primary/40'}`}>
                <VolumeIcon className="w-5 h-5 md:w-6 md:h-6"/>
            </button>
        </div>
      </header>

      {activeTab === 'record' && (
        <div className="px-6 py-3 bg-brand-dark/80 border-b border-white/5 flex flex-wrap gap-4 items-center justify-between z-40 relative backdrop-blur-3xl shadow-lg flex-shrink-0">
          <div className="flex items-center gap-4 flex-1 max-w-xl relative group">
              <SearchIcon className="absolute left-4 w-4 h-4 text-neutral-600 group-focus-within:text-brand-primary transition-colors"/>
              <input 
                type="text" 
                placeholder="Deep Search Record..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl pl-11 pr-5 py-2.5 text-xs font-medium text-neutral-300 focus:outline-none focus:ring-1 focus:ring-brand-primary/50 transition-all shadow-inner"
              />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
             <FilterChip active={filterSpeaker === null} label="ALL" onClick={() => setFilterSpeaker(null)} />
             {uniqueSpeakers.map(s => (
               <FilterChip key={s} active={filterSpeaker === s} label={s} onClick={() => setFilterSpeaker(s)} />
             ))}
          </div>
        </div>
      )}

      <div className="flex-1 overflow-hidden flex relative min-h-0">
        {activeTab === 'record' && (
          <>
            <div ref={transcriptRef} className="scroll-container relative scroll-smooth bg-black/[0.1]">
               <div className="absolute left-[70px] md:left-[85px] top-0 bottom-0 w-[1px] md:w-[2px] bg-white/[0.03]"></div>
               <div className="py-12 pb-60">
                  {filteredLines.length > 0 ? filteredLines.map((line) => (
                    <div 
                        id={line.id}
                        key={line.id} 
                        className={`transcript-line group py-6 md:py-8 pr-12 md:pr-24 relative border-l-4 transition-all duration-300 ${line.isCritical ? 'border-brand-danger bg-brand-danger/[0.05]' : 'border-transparent'} ${line.isSearchHit ? 'bg-brand-primary/10 shadow-[inset_6px_0_0_#8B5CF6]' : 'hover:bg-white/[0.02]'}`}
                    >
                        <div className="absolute left-[12px] md:left-[15px] top-7 md:top-9 flex flex-col items-center gap-3">
                            <span className="text-[10px] md:text-[11px] font-mono text-neutral-700 font-bold tabular-nums">[{line.time}]</span>
                            {line.isCritical && <div className="w-2 h-2 rounded-full bg-brand-danger animate-pulse shadow-[0_0_10px_#F43F5E]"></div>}
                        </div>
                        <div className="flex flex-col gap-2 md:gap-3 max-w-5xl ml-14 md:ml-16">
                            <div className="flex items-center gap-3">
                                <span className={`text-[10px] md:text-[11px] font-black uppercase tracking-[0.3em] ${line.isCritical ? 'text-brand-danger' : 'text-brand-secondary'}`}>
                                  {line.speaker}
                                </span>
                                {line.isCritical && <span className="text-[8px] bg-brand-danger/20 text-brand-danger px-2 py-0.5 rounded-md font-black tracking-widest border border-brand-danger/30">ERROR DETECTED</span>}
                            </div>
                            <p className={`text-base md:text-xl leading-relaxed transition-all ${line.isSearchHit ? 'text-white text-glow-violet' : 'text-neutral-300'} font-sans font-medium selection:bg-brand-primary/40`}>
                              {line.content}
                            </p>
                        </div>

                        <div className="absolute right-6 md:right-12 top-1/2 -translate-y-1/2 flex items-center gap-2 md:gap-3 opacity-0 group-hover:opacity-100 transition-all translate-x-4 md:translate-x-0">
                             <ActionButton icon={<PlusIcon className="w-4 h-4 md:w-5 md:h-5"/>} onClick={() => onClipEvidence({ id: Math.random().toString(), text: line.content, timestamp: line.time, speaker: line.speaker, category: line.isCritical ? 'error' : 'fact' })} title="Clip" />
                             <ActionButton icon={<SparklesIcon className={`w-4 h-4 md:w-5 md:h-5 ${refiningLineId === line.id ? 'animate-spin text-brand-primary' : ''}`}/>} onClick={() => handleNeuralRefine(line)} title="Neural Refine" />
                             <ActionButton icon={<ScaleIcon className="w-4 h-4 md:w-5 md:h-5"/>} onClick={() => onSendMessage(`Analyze segment: "${line.content}"`)} title="Legal Audit" />
                        </div>
                    </div>
                  )) : (
                    <div className="h-full flex flex-col items-center justify-center p-32 text-center">
                        <SearchIcon className="w-12 h-12 text-neutral-800 mb-6"/>
                        <p className="text-sm font-black text-neutral-700 uppercase tracking-[0.4em]">Zero Matching Units Found</p>
                    </div>
                  )}
               </div>
            </div>

            <div className="hidden md:flex w-16 forensic-glass border-l border-white/10 flex-col items-center py-12 gap-px overflow-y-auto shadow-2xl flex-shrink-0">
               <div className="text-[9px] font-black text-neutral-600 mb-6 vertical-text uppercase tracking-[0.4em] opacity-60">Record Mini-Map</div>
               {parsedLines.map((line) => (
                  <button 
                    key={`map-${line.id}`} 
                    onClick={() => scrollToLine(line.id)}
                    className={`mini-map-indicator transition-all hover:scale-150 ${line.isCritical ? 'bg-brand-danger w-3 h-2 rounded-sm' : line.isSearchHit ? 'bg-brand-primary scale-125' : 'bg-white/10 hover:bg-white/40'}`}
                    title={`Jump to ${line.time}`}
                  />
               ))}
            </div>
          </>
        )}

        {activeTab === 'analysis' && (
          <div className="flex-1 scroll-container grid grid-cols-1 lg:grid-cols-2 gap-px bg-white/5 p-px h-full min-h-0">
              <div className="bg-brand-dark p-8 md:p-16 flex flex-col gap-8 md:gap-10 h-full min-h-0">
                  <header className="flex justify-between items-center flex-shrink-0">
                    <div className="flex flex-col">
                        <h3 className="text-xs md:text-sm font-black text-brand-primary uppercase tracking-[0.5em] leading-none mb-2">Tactical Memo</h3>
                        <p className="text-[10px] text-neutral-600 font-bold">Strategy Synthesis</p>
                    </div>
                    <button onClick={() => {}} className="p-3 forensic-glass rounded-xl text-neutral-500 hover:text-white transition-all"><CopyIcon className="w-5 h-5"/></button>
                  </header>
                  <div className="flex-1 overflow-y-auto no-scrollbar min-h-0 pb-12">
                    {result.summaryStatus === Status.Loading ? (
                        <div className="h-full flex items-center justify-center py-32"><Loader title="Synthesizing..." /></div>
                    ) : (
                        <div className="prose prose-invert max-w-none text-neutral-300 text-base md:text-lg leading-loose whitespace-pre-wrap font-sans animate-fade-in">
                            {result.summary || "Synthesis pending. Scan record to generate tactical guidance."}
                        </div>
                    )}
                  </div>
              </div>

              <div className="bg-brand-dark p-8 md:p-16 flex flex-col gap-8 md:gap-10 h-full border-l border-white/5 min-h-0">
                  <header className="flex justify-between items-center flex-shrink-0">
                    <div className="flex flex-col">
                        <h3 className="text-xs md:text-sm font-black text-brand-danger uppercase tracking-[0.5em] leading-none mb-2">Constitutional Audit</h3>
                        <p className="text-[11px] text-neutral-600 font-bold">Error Detection Matrix</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full bg-brand-danger animate-pulse shadow-[0_0_15px_#F43F5E]"></div>
                        <span className="text-[9px] font-black text-neutral-500 uppercase tracking-widest">Active Scan</span>
                    </div>
                  </header>
                  <div className="flex-1 overflow-y-auto no-scrollbar min-h-0 pb-12">
                    {result.legalAnalysisStatus === Status.Loading ? (
                        <div className="h-full flex items-center justify-center py-32"><Loader title="Scanning..." /></div>
                    ) : (
                        <div className="prose prose-invert max-w-none text-neutral-300 text-base md:text-lg leading-loose whitespace-pre-wrap font-sans animate-fade-in">
                            {result.legalAnalysis || "Audit report ready. No defects detected in current pass."}
                        </div>
                    )}
                  </div>
              </div>
          </div>
        )}
      </div>

      {/* Floating Record Control */}
      {activeTab === 'record' && (
        <div className="absolute bottom-12 left-1/2 -translate-x-1/2 z-50">
            <button 
                onClick={() => { setLocalText(result.transcription); setIsEditing(true); }} 
                className="flex items-center gap-3 px-8 md:px-10 py-4 md:py-5 forensic-glass text-white rounded-[2rem] font-black uppercase tracking-[0.4em] text-[10px] md:text-[11px] shadow-[0_20px_60px_rgba(0,0,0,0.8)] hover:border-brand-primary/60 transition-all active:scale-95 group"
            >
                <div className="w-7 h-7 md:w-8 md:h-8 rounded-xl bg-brand-primary/20 flex items-center justify-center transition-transform group-hover:scale-110">
                    <PencilIcon className="w-3 h-3 md:w-4 md:h-4 text-brand-primary"/>
                </div>
                Deep Refine
            </button>
        </div>
      )}

      {/* Fullscreen Modal Editor */}
      {isEditing && (
        <div className="fixed inset-0 z-[100] forensic-glass flex items-center justify-center p-4 md:p-8 animate-fade-in backdrop-blur-3xl">
            <div className="w-full max-w-5xl bg-brand-dark rounded-[2.5rem] md:rounded-[3.5rem] border border-white/10 shadow-2xl overflow-hidden flex flex-col h-[90vh]">
                <header className="px-8 md:px-12 py-6 md:py-10 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
                    <div className="flex flex-col">
                        <h4 className="text-xl md:text-2xl font-black text-white tracking-tighter leading-none mb-2">Correction Terminal</h4>
                        <p className="text-[10px] md:text-[11px] font-bold text-neutral-600 uppercase tracking-[0.2em]">Manual Override Protocol</p>
                    </div>
                    <button onClick={() => setIsEditing(false)} className="p-3 md:p-4 forensic-glass rounded-2xl text-neutral-500 hover:text-white transition-all active:scale-90"><CloseIcon className="w-6 h-6 md:w-8 md:h-8"/></button>
                </header>
                <textarea 
                  value={localText} 
                  onChange={e => setLocalText(e.target.value)}
                  className="flex-1 bg-transparent p-8 md:p-16 text-neutral-300 font-mono text-base md:text-lg leading-relaxed focus:outline-none resize-none scroll-container"
                  spellCheck={false}
                />
                <div className="px-8 md:px-10 py-6 md:py-8 bg-white/[0.03] border-t border-white/5 flex flex-wrap justify-end items-center gap-4 md:gap-10">
                    <button onClick={() => setIsEditing(false)} className="px-6 md:px-10 py-3 md:py-4 rounded-2xl text-[10px] md:text-[11px] font-black text-neutral-500 uppercase tracking-widest hover:text-neutral-300">Discard changes</button>
                    <button onClick={() => { onUpdateTranscription(localText); setIsEditing(false); }} className="px-8 md:px-12 py-4 md:py-5 bg-brand-primary text-white rounded-2xl md:rounded-[1.5rem] text-[10px] md:text-[11px] font-black uppercase tracking-[0.3em] shadow-2xl active:scale-95 transition-all">Publish Modified Record</button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

const TabButton: React.FC<{ active: boolean, label: string, onClick: () => void, icon: React.ReactNode }> = ({ active, label, onClick, icon }) => (
  <button onClick={onClick} className={`flex items-center gap-2 md:gap-3 px-4 md:px-8 py-2 md:py-3 rounded-xl md:rounded-2xl text-[9px] md:text-[10px] font-black tracking-[0.2em] md:tracking-[0.25em] transition-all duration-300 ${active ? 'bg-brand-primary text-white shadow-xl scale-105' : 'text-neutral-500 hover:text-neutral-300'}`}>
    {icon}
    <span className="hidden xs:inline">{label}</span>
  </button>
);

const FilterChip: React.FC<{ active: boolean, label: string, onClick: () => void }> = ({ active, label, onClick }) => (
  <button onClick={onClick} className={`whitespace-nowrap px-4 md:px-6 py-1.5 md:py-2 rounded-xl text-[9px] md:text-[10px] font-black uppercase tracking-[0.15em] md:tracking-[0.2em] transition-all ${active ? 'bg-brand-primary text-white border-transparent' : 'bg-white/5 text-neutral-600 border border-white/10 hover:text-neutral-400'}`}>
    {label}
  </button>
);

const ActionButton: React.FC<{ icon: React.ReactNode, onClick: () => void, title: string }> = ({ icon, onClick, title }) => (
  <button onClick={onClick} className="w-9 h-9 md:w-12 md:h-12 rounded-xl md:rounded-2xl forensic-glass flex items-center justify-center text-neutral-500 hover:text-brand-primary hover:border-brand-primary/60 transition-all shadow-xl active:scale-90 group" title={title}>
    <div className="transition-transform group-hover:scale-110">{icon}</div>
  </button>
);
