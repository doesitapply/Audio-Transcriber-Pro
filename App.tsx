
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useLiveRecorder } from './hooks/useLiveRecorder';
import * as geminiService from './services/geminiService';
import { TranscriptionDisplay } from './components/TranscriptionDisplay';
import { LiveHUD } from './components/LiveHUD';
import { FileUpload } from './components/FileUpload';
import { ProgressBar } from './components/ProgressBar';
import { SettingsModal } from './components/SettingsModal';
import { SessionSetupModal } from './components/SessionSetupModal';
import { MemoryVault } from './components/MemoryVault';
import { DraftingTable } from './components/DraftingTable';
import { ExportModal } from './components/ExportModal';
import { Status, TranscriptionResult, Message, AppState, IntelligenceMemory, LegalPersona, EvidenceClip, Objection } from './types';
import { SettingsIcon, UploadIcon, MicIcon, LightBulbIcon, ScaleIcon, FileIcon, ActivityIcon, ExportIcon, IntelligenceIcon } from './components/Icons';

const MEMORY_STORAGE_KEY = 'gemini-legal-vault-v4';
const INITIAL_MEMORY: IntelligenceMemory = {
    entities: {}, globalObservedPatterns: [], masterDraft: '', evidenceClips: [], version: 1
};

const App: React.FC = () => {
  const [results, setResults] = useState<TranscriptionResult[]>([]);
  const [memory, setMemory] = useState<IntelligenceMemory>(() => {
      try {
          const saved = window.localStorage.getItem(MEMORY_STORAGE_KEY);
          if (saved) return JSON.parse(saved);
      } catch (e) {}
      return INITIAL_MEMORY;
  });

  const [currentResultId, setCurrentResultId] = useState<string | null>(null);
  const [exportResultId, setExportResultId] = useState<string | null>(null);
  const [appState, setAppState] = useState<AppState>(AppState.Idle);
  const [activeTab, setActiveTab] = useState<'home' | 'archive' | 'vault' | 'draft'>('home');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [liveObjections, setLiveObjections] = useState<Objection[]>([]);

  const { liveState, startRecording, stopRecording, liveTranscript, recordingTime, mediaStream } = useLiveRecorder();

  useEffect(() => {
      window.localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(memory));
  }, [memory]);

  const updateResult = useCallback((id: string, updates: Partial<TranscriptionResult>) => {
    setResults(prev => prev.map(r => r.id === id ? { ...r, ...updates } : r));
  }, []);

  const handleStartLiveSession = () => {
    setLiveObjections([]);
    setAppState(AppState.Live);
    startRecording();
  };

  const handleStopLiveSession = async () => {
    const finalTranscript = await stopRecording();
    const newId = `live-${Date.now()}`;
    const newResult: TranscriptionResult = {
      id: newId,
      fileName: `Live Record #${newId.slice(-4)}`,
      transcription: finalTranscript,
      summary: '',
      legalAnalysis: '',
      entities: [],
      chatHistory: [],
      objections: liveObjections,
      status: Status.Success,
      summaryStatus: Status.Idle,
      legalAnalysisStatus: Status.Idle,
      speechStatus: Status.Idle,
      insightStatus: Status.Idle,
      chatStatus: Status.Idle,
      progress: 100,
      persona: LegalPersona.FederalAppellate
    };
    setResults(prev => [newResult, ...prev]);
    setAppState(AppState.Idle);
    setActiveTab('archive');
    
    const updatedMemory = await geminiService.learnFromTranscript(finalTranscript, memory);
    setMemory(updatedMemory);
  };

  const handleBatchTranscription = useCallback(async (mediaSource: Blob, fileName: string) => {
    const newId = `res-${Date.now()}`;
    const newResult: TranscriptionResult = {
      id: newId, 
      fileName: fileName.length > 20 ? fileName.slice(0, 17) + "..." : fileName, 
      transcription: '', 
      summary: '', 
      legalAnalysis: '', 
      entities: [], 
      chatHistory: [], 
      objections: [],
      status: Status.Loading, 
      summaryStatus: Status.Idle, 
      legalAnalysisStatus: Status.Idle, 
      speechStatus: Status.Idle, 
      insightStatus: Status.Idle, 
      chatStatus: Status.Idle,
      progress: 0, 
      progressMessage: 'Forensic Ingest...',
      persona: LegalPersona.FederalAppellate
    };
    setResults(prev => [newResult, ...prev]);
    setCurrentResultId(newId);
    setAppState(AppState.Analysis);
    try {
      const text = await geminiService.transcribeAudio(mediaSource, (p) => updateResult(newId, { progress: p.value, progressMessage: p.message }));
      updateResult(newId, { transcription: text, status: Status.Success, progress: 100 });
      const insights = await geminiService.generateInsights(text);
      updateResult(newId, { insights, insightStatus: Status.Success });
    } catch (err) {
      updateResult(newId, { status: Status.Error });
    }
  }, [updateResult]);

  const handleSendMessage = useCallback(async (id: string, msg: string) => {
    const result = results.find(r => r.id === id);
    if (!result) return;
    const history: Message[] = [...result.chatHistory, { role: 'user', text: msg }];
    updateResult(id, { chatHistory: history, chatStatus: Status.Loading });
    try {
      const res = await geminiService.chatAboutTranscript(result.transcription, history);
      updateResult(id, { chatHistory: [...history, { role: 'model', text: res.text, groundingChunks: res.groundingChunks }], chatStatus: Status.Success });
    } catch (e) { updateResult(id, { chatStatus: Status.Error }); }
  }, [results, updateResult]);

  const handleClipEvidence = (clip: EvidenceClip) => setMemory(prev => ({ ...prev, evidenceClips: [clip, ...(prev.evidenceClips || [])] }));

  const lastResult = useMemo(() => results[0], [results]);

  const renderActiveScreen = () => {
    if (appState === AppState.Live) {
      return (
        <LiveHUD 
          transcript={liveTranscript} 
          time={recordingTime} 
          state={liveState} 
          onStop={handleStopLiveSession} 
          mediaStream={mediaStream} 
          onObjectionsDetected={(newObs) => setLiveObjections(prev => [...prev, ...newObs])}
        />
      );
    }
    
    if (appState === AppState.Analysis && currentResultId) {
      const result = results.find(r => r.id === currentResultId);
      if (result?.status === Status.Loading && !result.transcription) return (
        <div className="h-full flex flex-col items-center justify-center p-8 bg-brand-dark">
            <div className="mb-10 relative">
                <div className="w-24 h-24 bg-brand-primary/10 rounded-full border border-brand-primary/30 flex items-center justify-center animate-pulse">
                    <IntelligenceIcon className="w-12 h-12 text-brand-primary"/>
                </div>
                <div className="absolute -inset-6 bg-brand-primary/5 rounded-full blur-3xl animate-pulse"></div>
            </div>
            <ProgressBar progress={result.progress} message={result.progressMessage || 'Synthesizing forensic record...'} />
        </div>
      );
      if (result) return (
        <TranscriptionDisplay 
          result={result} 
          memory={memory} 
          onSummarize={(p) => geminiService.summarizeText(result.transcription, p).then(t => updateResult(result.id, { summary: t, summaryStatus: Status.Success }))} 
          onLegalAnalysis={() => geminiService.analyzeLegalText(result.transcription).then(t => updateResult(result.id, { legalAnalysis: t, legalAnalysisStatus: Status.Success }))} 
          onUpdateTranscription={(t) => updateResult(result.id, { transcription: t })} 
          onSendMessage={(m) => handleSendMessage(result.id, m)} 
          onPlaySpeech={() => {}} 
          onAddToDraft={() => {}} 
          onClipEvidence={handleClipEvidence} 
          onClose={() => setAppState(AppState.Idle)} 
          onUpdateResult={updateResult}
        />
      );
    }

    switch (activeTab) {
      case 'home':
        return (
          <div className="flex-1 flex flex-col scroll-container p-4 md:p-8 lg:p-12 pb-40 max-w-6xl mx-auto w-full animate-fade-in">
            <header className="flex justify-between items-center mb-10 md:mb-14">
              <div className="flex flex-col">
                <h1 className="text-3xl md:text-5xl font-black text-white tracking-tighter leading-none mb-1">Mission Control</h1>
                <p className="text-brand-secondary text-[10px] md:text-[12px] font-black uppercase tracking-[0.4em] opacity-80">Forensic Suite v4.0</p>
              </div>
              <button onClick={() => setIsSettingsOpen(true)} className="w-12 h-12 forensic-glass flex items-center justify-center rounded-2xl text-neutral-400 hover:text-white transition-all active:scale-90 shadow-2xl"><SettingsIcon className="w-6 h-6"/></button>
            </header>

            {lastResult && (
              <div 
                className="mb-12 forensic-glass p-6 md:p-10 rounded-[2.5rem] border-brand-primary/20 relative overflow-hidden group cursor-pointer hover:border-brand-primary/40 transition-all shadow-xl"
                onClick={() => { setCurrentResultId(lastResult.id); setAppState(AppState.Analysis); }}
              >
                <div className="absolute top-0 right-0 p-6 md:p-10">
                    <div className="w-12 h-12 bg-brand-primary/10 rounded-xl flex items-center justify-center text-brand-primary group-hover:scale-110 transition-transform"><ActivityIcon className="w-6 h-6"/></div>
                </div>
                <h3 className="text-[10px] font-black text-neutral-600 uppercase tracking-widest mb-6">Last Intelligence Scan</h3>
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 relative z-10">
                    <div>
                        <h4 className="text-2xl md:text-3xl font-black text-white mb-2 leading-tight">{lastResult.fileName}</h4>
                        <p className="text-sm text-neutral-500 font-medium max-w-md line-clamp-1 italic">"{lastResult.transcription.slice(0, 100)}..."</p>
                    </div>
                    <div className="flex gap-8 md:gap-12">
                        <div className="flex flex-col">
                            <span className="text-[9px] font-black text-neutral-600 uppercase tracking-widest mb-1">Reversal Risk</span>
                            <span className="text-3xl md:text-4xl font-black text-brand-primary text-glow-violet">{lastResult.insights?.metrics.reversalProbability || 0}%</span>
                        </div>
                        <div className="flex flex-col">
                            <span className="text-[9px] font-black text-neutral-600 uppercase tracking-widest mb-1">Procedural Hits</span>
                            <span className="text-3xl md:text-4xl font-black text-brand-secondary">{lastResult.objections.length}</span>
                        </div>
                    </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 mb-16">
              <div 
                className="group relative h-60 md:h-72 forensic-glass p-10 rounded-[3rem] flex flex-col justify-end overflow-hidden cursor-pointer active:scale-[0.97] transition-all hover:bg-brand-primary/5 hover:border-brand-primary/40 shadow-2xl"
                onClick={() => setAppState(AppState.Setup)}
              >
                <div className="absolute top-10 left-10 w-16 h-16 bg-brand-primary rounded-[1.25rem] flex items-center justify-center shadow-2xl shadow-brand-primary/20 transition-transform group-hover:scale-110">
                    <MicIcon className="w-8 h-8 text-white"/>
                </div>
                <div className="absolute top-[-20%] right-[-10%] w-64 h-64 bg-brand-primary/10 rounded-full blur-[100px] pointer-events-none group-hover:bg-brand-primary/20 transition-all"></div>
                <div className="relative z-10">
                    <h2 className="text-3xl font-black text-white mb-3 tracking-tight">Active Monitor</h2>
                    <p className="text-neutral-500 text-[13px] font-medium max-w-[280px] leading-relaxed">Engage real-time diarization and bias detection for active proceedings.</p>
                </div>
              </div>

              <div className="h-60 md:h-72 forensic-glass p-10 rounded-[3rem] flex flex-col justify-center border-white/5 relative overflow-hidden group hover:border-brand-secondary/40 transition-all shadow-2xl">
                <div className="absolute top-10 right-10 w-14 h-14 bg-brand-secondary/10 rounded-2xl flex items-center justify-center border border-brand-secondary/20">
                    <UploadIcon className="w-7 h-7 text-brand-secondary"/>
                </div>
                <div className="relative z-10 w-full">
                    <h2 className="text-2xl font-black text-white mb-4 tracking-tight">Record Intake</h2>
                    <FileUpload onFileSelect={(f) => handleBatchTranscription(f, f.name)} disabled={false} />
                </div>
              </div>
            </div>

            <div className="px-2">
                <div className="flex justify-between items-end mb-8">
                    <h3 className="text-[11px] font-black text-neutral-500 uppercase tracking-[0.3em]">Historical Archives</h3>
                    <button onClick={() => setActiveTab('archive')} className="text-[10px] font-black text-brand-primary uppercase tracking-widest hover:underline transition-all">Deep Repository</button>
                </div>
                <div className="grid grid-cols-1 gap-4">
                    {results.length > 0 ? results.slice(0, 5).map(r => (
                        <div key={r.id} className="forensic-glass p-5 md:p-6 rounded-[2rem] flex items-center gap-6 hover:bg-white/[0.03] transition-all cursor-pointer group border-white/5 shadow-lg" onClick={() => { setCurrentResultId(r.id); setAppState(AppState.Analysis); }}>
                            <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center group-hover:bg-brand-primary/10 transition-colors border border-white/5 shadow-inner"><FileIcon className="w-6 h-6 text-neutral-500 group-hover:text-brand-primary"/></div>
                            <div className="flex-1 min-w-0">
                                <p className="text-base font-bold text-neutral-200 truncate tracking-tight">{r.fileName}</p>
                                <div className="flex items-center gap-3 mt-1">
                                    <span className="text-[9px] font-black uppercase tracking-widest text-neutral-600">Reversal: {r.insights?.metrics.reversalProbability || 0}%</span>
                                    <div className="w-1 h-1 bg-neutral-800 rounded-full"></div>
                                    <span className="text-[9px] font-black uppercase tracking-widest text-neutral-600">{new Date().toLocaleDateString()}</span>
                                </div>
                            </div>
                            <button onClick={(e) => { e.stopPropagation(); setExportResultId(r.id); }} className="p-3 forensic-glass rounded-xl text-neutral-500 hover:text-white transition-all active:scale-90"><ExportIcon className="w-5 h-5"/></button>
                        </div>
                    )) : (
                      <div className="p-16 text-center border-2 border-dashed border-white/5 rounded-[3rem] opacity-30 flex flex-col items-center gap-4">
                          <IntelligenceIcon className="w-10 h-10"/>
                          <p className="text-sm font-bold uppercase tracking-widest">Repository Empty</p>
                      </div>
                    )}
                </div>
            </div>
          </div>
        );
      case 'archive':
        return (
            <div className="flex-1 flex flex-col scroll-container p-6 pt-safe pb-40 max-w-6xl mx-auto w-full animate-fade-in">
                <h2 className="text-4xl font-black text-white mb-10 px-2 tracking-tighter">Repository</h2>
                <div className="grid grid-cols-1 gap-5">
                    {results.map(r => (
                        <div key={r.id} className="forensic-glass p-8 rounded-[2.5rem] flex flex-col gap-6 hover:border-brand-primary/30 transition-all cursor-pointer group shadow-2xl" onClick={() => { setCurrentResultId(r.id); setAppState(AppState.Analysis); }}>
                            <div className="flex justify-between items-start">
                                <div className="flex items-center gap-5">
                                    <div className="w-14 h-14 rounded-2xl bg-brand-primary/5 flex items-center justify-center text-brand-primary border border-brand-primary/10 shadow-inner group-hover:scale-110 transition-transform"><FileIcon className="w-7 h-7"/></div>
                                    <div>
                                        <h4 className="font-bold text-white text-xl tracking-tight leading-none mb-1">{r.fileName}</h4>
                                        <p className="text-[10px] text-neutral-600 font-black uppercase tracking-widest">Indexed {new Date().toLocaleDateString()}</p>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    <button onClick={(e) => { e.stopPropagation(); setExportResultId(r.id); }} className="p-3 forensic-glass rounded-xl text-neutral-500 hover:text-brand-primary transition-all active:scale-90"><ExportIcon className="w-5 h-5"/></button>
                                </div>
                            </div>
                            <p className="text-sm text-neutral-500 line-clamp-3 leading-relaxed font-medium px-2 italic">
                                "{r.transcription ? r.transcription.slice(0, 200) + "..." : "Record indexing is currently in technical progress..."}"
                            </p>
                        </div>
                    ))}
                </div>
            </div>
        );
      case 'vault': return <div className="flex-1 overflow-hidden pt-safe"><MemoryVault memory={memory} onUpdateMemory={setMemory} onClose={() => setActiveTab('home')} /></div>;
      case 'draft': return <div className="flex-1 overflow-hidden pt-safe"><DraftingTable draft={memory.masterDraft} evidenceClips={memory.evidenceClips} onUpdateDraft={(d) => setMemory(prev => ({...prev, masterDraft: d}))} onRemoveClip={(id) => setMemory(prev => ({ ...prev, evidenceClips: prev.evidenceClips.filter(c => c.id !== id)}))} results={results} onClose={() => setActiveTab('home')} /></div>;
    }
  };

  return (
    <div className="h-full w-full flex flex-col bg-brand-dark overflow-hidden relative selection:bg-brand-primary/30">
      <main className="flex-1 overflow-hidden flex flex-col relative min-h-0">
        {renderActiveScreen()}
      </main>

      {appState === AppState.Idle && (
        <nav className="fixed bottom-0 left-0 w-full forensic-glass border-t border-white/5 flex justify-around items-center px-4 md:px-8 py-5 z-50 rounded-t-[2.5rem] shadow-[0_-20px_50px_rgba(0,0,0,0.5)] safe-bottom">
            <NavIcon active={activeTab === 'home'} onClick={() => setActiveTab('home')} label="Command" icon={<ActivityIcon className="w-6 md:w-7 h-6 md:h-7"/>}/>
            <NavIcon active={activeTab === 'archive'} onClick={() => setActiveTab('archive')} label="Archive" icon={<FileIcon className="w-6 md:w-7 h-6 md:h-7"/>}/>
            <NavIcon active={activeTab === 'vault'} onClick={() => setActiveTab('vault')} label="Vault" icon={<LightBulbIcon className="w-6 md:w-7 h-6 md:h-7"/>}/>
            <NavIcon active={activeTab === 'draft'} onClick={() => setActiveTab('draft')} label="Drafts" icon={<ScaleIcon className="w-6 md:w-7 h-6 md:h-7"/>}/>
        </nav>
      )}

      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} currentSettings={{provider: 'gemini'}} onSave={() => {}} />
      <SessionSetupModal isOpen={appState === AppState.Setup} onClose={() => setAppState(AppState.Idle)} onStart={handleStartLiveSession} />
      {exportResultId && (
        <ExportModal 
          isOpen={!!exportResultId} 
          onClose={() => setExportResultId(null)} 
          result={results.find(r => r.id === exportResultId)!} 
          persona={LegalPersona.FederalAppellate}
        />
      )}
    </div>
  );
};

const NavIcon: React.FC<{active: boolean, onClick: () => void, label: string, icon: React.ReactNode}> = ({ active, onClick, label, icon }) => (
    <button onClick={onClick} className={`relative flex flex-col items-center gap-1.5 md:gap-2 transition-all duration-300 ${active ? 'text-brand-primary scale-110' : 'text-neutral-500 hover:text-neutral-300'}`}>
        {active && <div className="absolute -top-4 w-10 h-[2px] bg-brand-primary rounded-full shadow-[0_0_15px_#8B5CF6]"></div>}
        <div className={`p-2 md:p-2.5 rounded-2xl transition-all ${active ? 'bg-brand-primary/10 shadow-inner' : ''}`}>{icon}</div>
        <span className="text-[8px] md:text-[9px] font-black uppercase tracking-[0.2em]">{label}</span>
    </button>
);

export default App;
