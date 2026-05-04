import React, { useRef, useEffect } from 'react';
import type { Turn } from '../types';

interface TranscriptionDisplayProps {
  turns: Turn[];
  currentTranscription: string;
  isRecording: boolean;
}

// Color palette for speakers
const speakerColors = [
  'text-sky-600 dark:text-sky-400',
  'text-emerald-600 dark:text-emerald-400',
  'text-amber-600 dark:text-amber-400',
  'text-rose-600 dark:text-rose-400',
  'text-indigo-600 dark:text-indigo-400',
];

const getSpeakerColor = (speaker: string): string => {
  const speakerNum = parseInt(speaker.replace('Speaker ', ''), 10);
  if (isNaN(speakerNum)) {
    return 'text-slate-900 dark:text-slate-100'; // Default color
  }
  return speakerColors[(speakerNum - 1) % speakerColors.length];
};


export const TranscriptionDisplay: React.FC<TranscriptionDisplayProps> = ({ turns, currentTranscription, isRecording }) => {
  const showDisplay = turns.length > 0 || currentTranscription || isRecording;
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Effect for auto-scrolling
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [turns, currentTranscription]);

  if (!showDisplay) {
    return null;
  }

  return (
    <div className="space-y-4">
      <h3 id="transcription-heading" className="text-lg font-semibold text-slate-800 dark:text-slate-200 border-b dark:border-slate-600 pb-2">Live Transcription</h3>
      <div 
        ref={scrollContainerRef}
        className="bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-700 rounded-lg p-4 h-64 overflow-y-auto space-y-3 font-sans"
        aria-labelledby="transcription-heading"
        aria-live="polite"
        aria-atomic="false"
      >
        {turns.map((turn, index) => (
          <div key={index} className="flex gap-3 items-start">
            <span className="font-mono text-xs text-slate-400 dark:text-slate-500 flex-shrink-0 mt-1" aria-label={`Timestamp: ${turn.timestamp}`}>
              [{turn.timestamp || '00:00:00'}]
            </span>
            <p className="text-slate-700 dark:text-slate-300">
              <span className={`font-semibold ${getSpeakerColor(turn.speaker)}`}>{turn.speaker}: </span>
              {turn.text}
            </p>
          </div>
        ))}
        {currentTranscription && (
          <div className="flex flex-col">
            <p className="text-slate-500 dark:text-slate-400 italic">
              {currentTranscription}
              <span 
                className="inline-block align-middle w-0.5 h-4 ml-1 bg-blue-500 animate-pulse" 
                aria-hidden="true"
              ></span>
            </p>
          </div>
        )}
        {isRecording && turns.length === 0 && !currentTranscription && (
             <div className="flex items-center justify-center h-full text-slate-400 dark:text-slate-500">
                <p>Listening...</p>
            </div>
        )}
      </div>
    </div>
  );
};