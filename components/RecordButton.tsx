import React from 'react';
import { Tooltip } from './Tooltip';
import { MicrophoneIcon, PauseIcon, PlayIcon } from '../constants/icons';

type RecordingStatus = 'idle' | 'recording' | 'paused';

interface RecordButtonProps {
  status: RecordingStatus;
  onClick: () => void;
  disabled?: boolean;
  stoppedText?: string;
  recordingText?: string;
  pausedText?: string;
  tooltipText?: string;
}

export const RecordButton: React.FC<RecordButtonProps> = ({ 
  status, 
  onClick, 
  disabled = false,
  stoppedText,
  recordingText,
  pausedText,
  tooltipText: tooltipOverride,
}) => {
  let text: string;
  let Icon: React.FC<{ className?: string }>;
  let buttonClasses: string;
  let tooltipText: string;
  let isPulsing = false;

  if (status === 'recording') {
    text = recordingText ?? 'Pause Recording';
    Icon = PauseIcon;
    buttonClasses = 'bg-red-500 hover:bg-red-600 dark:hover:bg-red-400 focus:ring-red-400';
    tooltipText = 'Pause the recording. You can resume later.';
    isPulsing = true;
  } else if (status === 'paused') {
    text = pausedText ?? 'Resume Recording';
    Icon = PlayIcon;
    buttonClasses = 'bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 focus:ring-blue-400';
    tooltipText = 'Resume the recording from where you left off.';
  } else { // idle
    text = stoppedText ?? 'Start Recording';
    Icon = MicrophoneIcon;
    buttonClasses = 'bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 focus:ring-blue-400';
    tooltipText = 'Start recording the consultation.';
  }
  
  if (disabled && !tooltipOverride) {
    tooltipText = 'Cannot start a new recording while a correction is in progress.';
  }
  
  const button = (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`relative flex items-center justify-center w-52 h-16 text-white font-bold py-2 px-4 rounded-full shadow-lg transition-all duration-300 ease-in-out transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-opacity-75 ${buttonClasses} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      aria-label={text}
    >
      {isPulsing && <span className="absolute h-full w-full rounded-full bg-red-500 animate-ping opacity-75"></span>}
      <span className="relative z-10 flex items-center">
        <Icon className="w-6 h-6 mr-2" />
        {text}
      </span>
    </button>
  );

  return <Tooltip text={tooltipOverride ?? tooltipText}>{button}</Tooltip>;
};