
import React, { useState } from 'react';
import { IntelligenceMemory, LegalEntityProfile } from '../types';
import { LightBulbIcon, ActivityIcon, UserGroupIcon, TrashIcon, CloseIcon } from './Icons';

interface MemoryVaultProps {
    memory: IntelligenceMemory;
    onUpdateMemory: (m: IntelligenceMemory) => void;
    onClose: () => void;
}

const ReputationGauge: React.FC<{ score: number }> = ({ score }) => {
    const color = score > 70 ? 'bg-brand-secondary' : score > 40 ? 'bg-amber-500' : 'bg-brand-danger';
    return (
        <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden mt-2">
            <div className={`h-full ${color} transition-all duration-700 ease-out`} style={{ width: `${score}%` }}></div>
        </div>
    );
};

export const MemoryVault: React.FC<MemoryVaultProps> = ({ memory, onUpdateMemory, onClose }) => {
    const [selectedEntity, setSelectedEntity] = useState<string | null>(null);

    const deleteEntity = (id: string) => {
        if (!window.confirm("Purge this entity from intelligence memory?")) return;
        const newEntities = { ...memory.entities };
        delete newEntities[id];
        onUpdateMemory({ ...memory, entities: newEntities });
        if (selectedEntity === id) setSelectedEntity(null);
    };

    const entities = Object.values(memory.entities) as LegalEntityProfile[];
    const judgeCount = entities.filter(e => e.role === 'judge').length;
    const attorneyCount = entities.filter(e => e.role === 'attorney').length;

    return (
        <div className="h-full flex flex-col gap-8 animate-fade-in py-6 overflow-hidden min-h-0">
            <header className="flex flex-wrap justify-between items-end gap-6 border-b border-white/5 pb-8 flex-shrink-0">
                <div className="flex items-center gap-5">
                    <div className="w-16 h-16 rounded-[1.5rem] bg-brand-secondary/10 flex items-center justify-center border border-brand-secondary/20 shadow-2xl shadow-brand-secondary/5">
                        <LightBulbIcon className="w-8 h-8 text-brand-secondary" />
                    </div>
                    <div>
                        <h2 className="text-4xl font-black text-white tracking-tight leading-none mb-2">Intelligence Vault</h2>
                        <p className="text-neutral-500 font-medium max-w-xl">Deep indexing of judicial behaviors and patterns archived across all sessions.</p>
                    </div>
                </div>
                <button onClick={onClose} className="px-6 py-3 bg-white/5 hover:bg-white/10 rounded-2xl text-xs font-black uppercase tracking-widest text-neutral-300 transition-all active:scale-95 border border-white/5">
                  Exit Repository
                </button>
            </header>

            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 overflow-hidden min-h-0">
                {/* Tactical Stats */}
                <div className="lg:col-span-3 space-y-6 overflow-y-auto pb-10 min-h-0">
                    <div className="glass-panel p-8 rounded-[2rem] border-white/5">
                        <h3 className="text-[10px] font-black text-neutral-500 uppercase tracking-[0.2em] mb-6">Archive Statistics</h3>
                        <div className="space-y-6">
                            {[
                              { label: 'Total Index', value: entities.length, color: 'text-white' },
                              { label: 'Judicial Officers', value: judgeCount, color: 'text-brand-primary' },
                              { label: 'Legal Counsel', value: attorneyCount, color: 'text-brand-secondary' }
                            ].map(stat => (
                              <div key={stat.label} className="flex flex-col">
                                  <span className="text-[10px] font-bold text-neutral-600 uppercase tracking-widest mb-1">{stat.label}</span>
                                  <span className={`text-4xl font-black tabular-nums ${stat.color}`}>{stat.value}</span>
                              </div>
                            ))}
                        </div>
                    </div>

                    <div className="glass-panel p-8 rounded-[2rem] border-white/5">
                        <h3 className="text-[10px] font-black text-neutral-500 uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
                            <ActivityIcon className="w-4 h-4" /> Global Trends
                        </h3>
                        <div className="space-y-3">
                            {memory.globalObservedPatterns.length > 0 ? (
                                memory.globalObservedPatterns.map((p, i) => (
                                    <div key={i} className="text-xs font-medium text-neutral-300 p-4 bg-white/5 rounded-2xl border border-white/5 leading-relaxed">{p}</div>
                                ))
                            ) : <p className="text-xs text-neutral-600 font-medium italic">No multi-session trends synthesized.</p>}
                        </div>
                    </div>
                </div>

                {/* Main Repository Explorer */}
                <div className="lg:col-span-9 flex flex-col gap-6 overflow-hidden min-h-0">
                    <div className="flex-1 overflow-y-auto pr-2 pb-10 min-h-0">
                        {entities.length > 0 ? (
                          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                            {entities.map(entity => (
                                <div 
                                    key={entity.id} 
                                    onClick={() => setSelectedEntity(entity.id === selectedEntity ? null : entity.id)}
                                    className={`group p-8 rounded-[2rem] border transition-all cursor-pointer ${
                                        selectedEntity === entity.id 
                                        ? 'bg-brand-primary/10 border-brand-primary/40 shadow-2xl' 
                                        : 'glass-panel border-white/5 hover:border-white/20 hover:translate-y-[-2px]'
                                    }`}
                                >
                                    <div className="flex justify-between items-start">
                                        <div className="flex items-center gap-5">
                                            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110 ${
                                                entity.role === 'judge' ? 'bg-brand-primary/10 text-brand-primary' : 'bg-brand-secondary/10 text-brand-secondary'
                                            }`}>
                                                <UserGroupIcon className="w-8 h-8" />
                                            </div>
                                            <div>
                                                <h4 className="text-xl font-black text-white tracking-tight mb-1">{entity.name}</h4>
                                                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-500">{entity.role}</span>
                                            </div>
                                        </div>
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); deleteEntity(entity.id); }}
                                            className="p-2 text-neutral-700 hover:text-brand-danger transition-colors"
                                            title="Purge"
                                        >
                                            <TrashIcon className="w-5 h-5" />
                                        </button>
                                    </div>
                                    
                                    <div className="mt-8 grid grid-cols-2 gap-8 border-t border-white/5 pt-6">
                                        <div>
                                            <p className="text-[10px] text-neutral-600 uppercase font-black tracking-widest">Reputation Integrity</p>
                                            <ReputationGauge score={entity.reputationScore} />
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[10px] text-neutral-600 uppercase font-black tracking-widest">Last Encountered</p>
                                            <p className="text-xs font-mono font-bold text-neutral-400 mt-1">{new Date(entity.lastSeen).toLocaleDateString()}</p>
                                        </div>
                                    </div>

                                    {selectedEntity === entity.id && (
                                        <div className="mt-8 space-y-6 animate-fade-in border-t border-white/5 pt-6">
                                            <div>
                                                <p className="text-[10px] text-brand-primary uppercase font-black tracking-widest mb-4">Tactical Behavior Patterns</p>
                                                <div className="flex flex-wrap gap-2">
                                                    {entity.behaviorPatterns.map((bp, i) => (
                                                        <span key={i} className="text-[10px] font-bold bg-brand-primary/10 text-brand-primary px-3 py-1.5 rounded-xl border border-brand-primary/20">{bp}</span>
                                                    ))}
                                                </div>
                                            </div>
                                            <div>
                                                <p className="text-[10px] text-brand-secondary uppercase font-black tracking-widest mb-3">Intelligence Assessment</p>
                                                <p className="text-sm text-neutral-300 italic leading-relaxed bg-white/5 p-5 rounded-2xl border border-white/5">"{entity.notes}"</p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                          </div>
                        ) : (
                          <div className="h-full flex flex-col items-center justify-center glass-panel rounded-[3rem] border-dashed border-white/10 p-20 text-center">
                              <div className="w-24 h-24 rounded-full bg-white/5 flex items-center justify-center mb-8">
                                <LightBulbIcon className="w-12 h-12 text-neutral-700" />
                              </div>
                              <h4 className="text-2xl font-bold text-neutral-400 mb-2">Vault Unpopulated</h4>
                              <p className="text-neutral-600 max-w-sm">Archive sessions to build your tactical memory of court actors and behaviors.</p>
                          </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
