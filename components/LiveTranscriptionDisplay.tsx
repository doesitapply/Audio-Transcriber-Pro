
import React from 'react';

interface LiveTranscriptionDisplayProps {
  transcript: string;
}

export const LiveTranscriptionDisplay: React.FC<LiveTranscriptionDisplayProps> = ({ transcript }) => {
  return (
    <div className="w-full h-full p-10 bg-transparent overflow-y-auto no-scrollbar">
      <div className="text-neutral-200 font-mono text-xl md:text-2xl leading-relaxed max-w-4xl mx-auto">
          {transcript ? (
            <div className="flex flex-col gap-6">
              {transcript.split('. ').map((sentence, idx) => (
                <p key={idx} className="animate-fade-in" style={{ animationDelay: `${idx * 0.1}s` }}>
                  {sentence}{idx < transcript.split('. ').length - 1 ? '.' : ''}
                </p>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-3 text-neutral-600">
               <div className="w-2 h-2 bg-brand-primary rounded-full animate-ping"></div>
               <span className="font-bold uppercase tracking-[0.2em] text-xs">Waiting for audio uplink...</span>
            </div>
          )}
      </div>
    </div>
  );
};
