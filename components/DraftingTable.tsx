
import React, { useState } from 'react';
import { TranscriptionResult, EvidenceClip } from '../types';
// Fixed: Added missing ActivityIcon and PencilIcon imports
import { CloseIcon, ExportIcon, SparklesIcon, FileIcon, ScaleIcon, TrashIcon, PlusIcon, ActivityIcon, PencilIcon } from './Icons';

interface DraftingTableProps {
    draft: string;
    evidenceClips: EvidenceClip[];
    onUpdateDraft: (d: string) => void;
    onRemoveClip: (id: string) => void;
    onClose: () => void;
    results: TranscriptionResult[];
}

export const DraftingTable: React.FC<DraftingTableProps> = ({ draft, evidenceClips, onUpdateDraft, onRemoveClip, onClose, results }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [localDraft, setLocalDraft] = useState(draft);

    const handleSave = () => {
        onUpdateDraft(localDraft);
        setIsEditing(false);
    };

    const handleInjectClip = (clip: EvidenceClip) => {
        const insertion = `\n\n> **EVIDENCE CLIP [${clip.timestamp}]:** ${clip.text}\n\n`;
        setLocalDraft(prev => prev + insertion);
        if (!isEditing) onUpdateDraft(draft + insertion);
    };

    return (
        <div className="h-full flex flex-col gap-6 animate-fade-in overflow-hidden min-h-0">
            <header className="flex justify-between items-center border-b border-white/5 pb-6 flex-shrink-0">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-brand-primary/10 flex items-center justify-center border border-brand-primary/20">
                        <SparklesIcon className="w-6 h-6 text-brand-primary" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-black text-white tracking-tight">Research Drafting Table</h2>
                        <p className="text-xs text-neutral-500 font-bold uppercase tracking-widest">Evolutionary Master Motion</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <button 
                        onClick={() => {
                            const blob = new Blob([draft], { type: 'text/plain' });
                            const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `Master_Research_Draft.md`; a.click();
                        }} 
                        className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-bold uppercase tracking-widest text-neutral-300 border border-white/5 transition-all flex items-center gap-2"
                    >
                        <ExportIcon className="w-4 h-4"/> Export Draft
                    </button>
                    <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-xl transition-colors"><CloseIcon className="w-5 h-5"/></button>
                </div>
            </header>

            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 overflow-hidden min-h-0">
                {/* Evidence Clips Gutter */}
                <div className="lg:col-span-3 glass-panel rounded-[2rem] border-white/5 p-6 flex flex-col overflow-hidden min-h-0">
                    <div className="flex justify-between items-center mb-6 flex-shrink-0">
                        <h3 className="text-[10px] font-black text-neutral-500 uppercase tracking-[0.2em]">Evidence Palette</h3>
                        <span className="text-[10px] bg-brand-primary/20 text-brand-primary px-2 py-0.5 rounded-full font-bold">{evidenceClips.length} CLIPS</span>
                    </div>
                    
                    <div className="flex-1 overflow-y-auto space-y-4 pr-1 min-h-0">
                        {evidenceClips.length > 0 ? evidenceClips.map(clip => (
                            <div key={clip.id} className="p-4 bg-white/5 rounded-2xl border border-white/10 group hover:border-brand-primary/40 transition-all flex flex-col gap-3 relative overflow-hidden">
                                <div className={`absolute top-0 left-0 w-1 h-full ${clip.category === 'bias' ? 'bg-brand-danger' : 'bg-brand-primary'}`}></div>
                                <div className="flex justify-between items-start">
                                    <span className="text-[10px] font-mono font-black text-neutral-500">@{clip.timestamp}</span>
                                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button onClick={() => handleInjectClip(clip)} className="p-1.5 bg-brand-primary text-white rounded-lg hover:scale-110 transition-transform" title="Inject to Draft"><PlusIcon className="w-3 h-3"/></button>
                                        <button onClick={() => onRemoveClip(clip.id)} className="p-1.5 bg-white/10 text-neutral-500 rounded-lg hover:text-brand-danger transition-colors"><TrashIcon className="w-3 h-3"/></button>
                                    </div>
                                </div>
                                <p className="text-[11px] text-neutral-200 line-clamp-4 leading-relaxed italic">"{clip.text}"</p>
                                <div className="flex items-center gap-2">
                                    <div className="w-4 h-4 rounded bg-white/5 flex items-center justify-center"><FileIcon className="w-2 h-2 text-neutral-600"/></div>
                                    <span className="text-[9px] font-bold text-neutral-500 truncate">{clip.speaker}</span>
                                </div>
                            </div>
                        )) : (
                            <div className="h-full flex flex-col items-center justify-center opacity-30 text-center gap-3">
                                <ActivityIcon className="w-10 h-10"/>
                                <p className="text-[10px] font-bold uppercase tracking-widest max-w-[150px]">Click the magnet icon in transcripts to collect evidence.</p>
                            </div>
                        )}
                    </div>

                    <div className="mt-6 pt-6 border-t border-white/5 flex-shrink-0">
                        <div className="bg-brand-primary/10 border border-brand-primary/20 rounded-2xl p-4 animate-pulse-subtle">
                            <h4 className="text-[10px] font-black text-brand-primary uppercase tracking-widest flex items-center gap-2 mb-2">
                                <SparklesIcon className="w-3 h-3"/> Argument Seed
                            </h4>
                            <p className="text-[10px] text-neutral-400 leading-relaxed italic">"Evidence at [02:14] suggests potential bias. Inject a 'Refusal to Hear' argument block?"</p>
                        </div>
                    </div>
                </div>

                {/* Main Drafting Area */}
                <div className="lg:col-span-9 flex flex-col h-full overflow-hidden min-h-0">
                    <div className="flex justify-between items-center mb-4 flex-shrink-0">
                        <div className="flex gap-4">
                             <div className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-brand-primary rounded-full animate-pulse"></div>
                                <span className="text-[10px] font-black uppercase tracking-widest text-brand-primary">Draft Active</span>
                             </div>
                             <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10">
                                <ScaleIcon className="w-3 h-3 text-neutral-500"/>
                                <span className="text-[10px] font-bold text-neutral-500">Appellate Standards Applied</span>
                             </div>
                        </div>
                        {isEditing ? (
                            <div className="flex gap-2">
                                <button onClick={() => setIsEditing(false)} className="text-xs font-bold bg-white/5 text-neutral-400 px-4 py-2 rounded-xl transition-all">Cancel</button>
                                <button onClick={handleSave} className="text-xs font-bold bg-brand-secondary text-white px-4 py-2 rounded-xl shadow-lg shadow-brand-secondary/20 transition-all">Commit Changes</button>
                            </div>
                        ) : (
                            <button onClick={() => { setLocalDraft(draft); setIsEditing(true); }} className="text-xs font-bold bg-white/5 text-neutral-400 hover:text-white px-4 py-2 rounded-xl border border-white/5 transition-all flex items-center gap-2">
                                <PencilIcon className="w-3 h-3"/> Refine Master Motion
                            </button>
                        )}
                    </div>
                    <div className="flex-1 glass-panel rounded-[2.5rem] p-10 overflow-y-auto border-white/5 bg-brand-dark/20 relative min-h-0">
                        {isEditing ? (
                            <textarea 
                                value={localDraft} 
                                onChange={(e) => setLocalDraft(e.target.value)} 
                                className="w-full h-full bg-transparent text-neutral-200 focus:outline-none font-sans text-base leading-relaxed resize-none selection:bg-brand-primary/30"
                                placeholder="Edit your research draft here..."
                                autoFocus
                            />
                        ) : (
                            <div className="text-neutral-200 prose prose-invert max-w-none prose-sm leading-loose font-sans text-base whitespace-pre-wrap selection:bg-brand-primary/30">
                                {draft || "No draft content evolved yet. Add clips or analysis to begin."}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
