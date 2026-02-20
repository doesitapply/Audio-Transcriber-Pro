
import React, { useEffect, useState } from 'react';
import { Objection } from '../types';
import { ScaleIcon, CloseIcon } from './Icons';

interface ObjectionToastProps {
  objection: Objection;
  onDismiss: (id: string) => void;
}

export const ObjectionToast: React.FC<ObjectionToastProps> = ({ objection, onDismiss }) => {
  const [exit, setExit] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setExit(true);
      setTimeout(() => onDismiss(objection.id), 500);
    }, 6000);
    return () => clearTimeout(timer);
  }, [objection.id, onDismiss]);

  const severityColor = 
    objection.severity === 'high' ? 'bg-brand-danger' : 
    objection.severity === 'med' ? 'bg-amber-500' : 'bg-brand-primary';

  return (
    <div className={`w-full max-w-sm glass-card rounded-3xl border-l-4 p-5 shadow-2xl transition-all duration-500 flex gap-4 pointer-events-auto ${exit ? 'translate-x-[120%] opacity-0' : 'translate-x-0 opacity-100'} ${objection.severity === 'high' ? 'border-brand-danger' : objection.severity === 'med' ? 'border-amber-500' : 'border-brand-primary'}`}>
      <div className={`w-12 h-12 rounded-2xl flex-shrink-0 flex items-center justify-center text-white shadow-lg ${severityColor}`}>
        <ScaleIcon className="w-6 h-6"/>
      </div>
      <div className="flex-1">
        <div className="flex justify-between items-start mb-1">
          <h4 className="text-sm font-black text-white uppercase tracking-tight">{objection.type}</h4>
          <button onClick={() => { setExit(true); setTimeout(() => onDismiss(objection.id), 500); }} className="p-1 text-neutral-500 hover:text-white"><CloseIcon className="w-4 h-4"/></button>
        </div>
        <p className="text-xs text-neutral-300 leading-relaxed font-medium">
          {objection.description}
        </p>
        <div className="mt-2 flex items-center gap-2">
           <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-full text-white ${severityColor}`}>
             {objection.severity} risk
           </span>
           {objection.timestamp && <span className="text-[8px] font-mono text-neutral-500">at {objection.timestamp}</span>}
        </div>
      </div>
    </div>
  );
};
