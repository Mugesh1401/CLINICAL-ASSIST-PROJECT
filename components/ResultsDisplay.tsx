import React, { useState, useRef, useEffect } from 'react';
import { CorrectionInput } from './CorrectionInput';
import { Tooltip } from './Tooltip';
import { downloadAsFile, downloadAsPdf } from '../utils/exportUtils';
import type { PrescriptionDetails } from '../types';
import { decode, decodeAudioData } from '../utils/audioUtils';
import type { AIService } from '../services/aiService';
import { DocumentTextIcon, ClipboardListIcon, PillIcon, ThumbsUpIcon, ThumbsDownIcon, DownloadIcon, UserIcon, HospitalIcon, SyringeIcon, BeakerIcon, HeartPulseIcon, SpeakerIcon, StopIcon, LanguageIcon } from '../constants/icons';

interface ResultsDisplayProps {
  englishTranscript: string;
  summary: string;
  prescriptionDetails: PrescriptionDetails | null;
  detectedLanguages: string;
  isLoading: boolean;
  correctionTarget: keyof PrescriptionDetails | null;
  isMicRecordingForCorrection: boolean;
  isProcessingCorrection: boolean;
  currentCorrectionText: string;
  onCorrectionTextChange: (text: string) => void;
  onStartCorrection: (sectionKey: keyof PrescriptionDetails) => void;
  onCorrectionAction: () => void;
  summaryFeedback: 'up' | 'down' | null;
  onSummaryFeedback: (feedback: 'up' | 'down' | null) => void;
  prescriptionFeedback: { [key in keyof PrescriptionDetails]?: 'up' | 'down' };
  onPrescriptionFeedback: (sectionKey: keyof PrescriptionDetails, feedback: 'up' | 'down') => void;
  onShare: (target: 'pharmacy' | 'nursing' | 'patient') => void;
  onNewConsultation: () => void;
  doctorName: string;
  clinicName: string;
  clinicAddress: string;
  dateTimeFormat: string;
  aiService: AIService | null;
}

const MiniSpinner: React.FC<{ className?: string }> = ({ className }) => (
    <div className={`w-5 h-5 border-2 border-slate-300 dark:border-slate-600 border-t-blue-500 rounded-full animate-spin ${className}`} />
);

const LoadingSpinner: React.FC<{ text: string }> = ({ text }) => (
  <div role="status" className="flex items-center justify-center p-8">
    <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" aria-hidden="true"></div>
    <p className="ml-4 text-slate-600 dark:text-slate-400">{text}</p>
  </div>
);

const ResultCard: React.FC<{ title: string; icon: React.ReactNode; content: string; children?: React.ReactNode; isScrollable?: boolean }> = ({ title, icon, content, children, isScrollable }) => (
  <div className="bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-700 rounded-lg p-6 transition-shadow duration-300 hover:shadow-lg dark:hover:shadow-slate-900/50">
    <div className="flex justify-between items-start mb-3">
        <div className="flex items-center">
            {icon}
            <h4 className="text-md font-semibold text-slate-800 dark:text-slate-200">{title}</h4>
        </div>
        <div>{children}</div>
    </div>
    {/* The padding-left is set to match the icon width + margin-right for alignment */}
    <div className={`prose prose-slate dark:prose-invert max-w-none text-slate-600 dark:text-slate-300 whitespace-pre-wrap pl-10 ${isScrollable ? 'max-h-96 overflow-y-auto' : ''}`}>
        {content}
    </div>
  </div>
);

const VoiceFeedbackButton: React.FC<{
  sectionKey: string;
  audioState: { sectionKey: string | null; status: 'idle' | 'loading' | 'playing' | 'error' };
  onClick: () => void;
  disabled: boolean;
}> = ({ sectionKey, audioState, onClick, disabled }) => {
    const isThisSectionActive = audioState.sectionKey === sectionKey;
    const baseClasses = 'p-1.5 rounded-full transition-colors duration-200';
    const iconSize = 'w-5 h-5';

    const getIcon = () => {
        if (isThisSectionActive) {
            if (audioState.status === 'loading') {
                return <MiniSpinner className={iconSize} />;
            }
            if (audioState.status === 'playing') {
                return <StopIcon className={iconSize} />;
            }
        }
        return <SpeakerIcon className={iconSize} />;
    };

    const getTooltip = () => {
        if (isThisSectionActive && audioState.status === 'playing') {
            return "Stop playback";
        }
        return "Read aloud";
    };

    return (
        <Tooltip text={getTooltip()}>
            <button
                onClick={onClick}
                disabled={disabled || (isThisSectionActive && audioState.status === 'loading')}
                className={`${baseClasses} text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-wait`}
                aria-label={getTooltip()}
            >
                {getIcon()}
            </button>
        </Tooltip>
    );
};

export const ResultsDisplay: React.FC<ResultsDisplayProps> = ({ 
    englishTranscript, 
    summary, 
    prescriptionDetails,
    detectedLanguages,
    isLoading, 
    correctionTarget,
    isMicRecordingForCorrection,
    isProcessingCorrection,
    currentCorrectionText,
    onCorrectionTextChange,
    onStartCorrection,
    onCorrectionAction,
    summaryFeedback,
    onSummaryFeedback,
    prescriptionFeedback,
    onPrescriptionFeedback,
    onShare,
    onNewConsultation,
    doctorName,
    clinicName,
    clinicAddress,
    dateTimeFormat,
    aiService
}) => {
  // State for export dropdown
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  
  const [audioState, setAudioState] = useState<{ sectionKey: string | null; status: 'idle' | 'loading' | 'playing' | 'error' }>({ sectionKey: null, status: 'idle' });
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
            setIsExportMenuOpen(false);
        }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
        document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [exportMenuRef]);

  const stopCurrentAudio = () => {
    if (audioSourceRef.current) {
      audioSourceRef.current.stop();
      audioSourceRef.current.disconnect();
      audioSourceRef.current = null;
    }
    setAudioState({ sectionKey: null, status: 'idle' });
  };

  const handlePlayAudio = async (sectionKey: string, textToRead: string) => {
    if (audioState.sectionKey === sectionKey && audioState.status === 'playing') {
      stopCurrentAudio();
      return;
    }
    
    stopCurrentAudio(); // Stop any currently playing audio before starting a new one

    if (!aiService) {
      console.error("AI Service is not available for TTS.");
      setAudioState({ sectionKey, status: 'error' });
      return;
    }

    setAudioState({ sectionKey, status: 'loading' });

    try {
      const base64Audio = await aiService.generateSpeech(textToRead);

      if (!base64Audio) {
        throw new Error("Received no audio data from the API.");
      }

      if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      const audioContext = audioContextRef.current;
      
      const audioBuffer = await decodeAudioData(
        decode(base64Audio),
        audioContext,
        24000, // Gemini TTS sample rate is 24kHz
        1      // Mono audio
      );

      const source = audioContext.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContext.destination);
      source.start();

      audioSourceRef.current = source;
      setAudioState({ sectionKey, status: 'playing' });

      source.onended = () => {
        if (audioSourceRef.current === source) {
            stopCurrentAudio();
        }
      };

    } catch (err) {
      console.error("Failed to play audio:", err);
      setAudioState({ sectionKey, status: 'error' });
      // Reset after a few seconds
      setTimeout(() => setAudioState({ sectionKey: null, status: 'idle'}), 3000);
    }
  };

  const generateCombinedReport = () => {
    let report = '# Clinical Consultation Report\n\n';
    if (englishTranscript) {
        report += `## Final English Transcript\n---\n${englishTranscript}\n\n`;
    }
    if (summary) {
        report += `## Consultation Summary\n---\n${summary}\n\n`;
    }
    if (prescriptionDetails) {
        Object.entries(prescriptionDetails).forEach(([key, value]) => {
            if (typeof value === 'string' && value && value !== 'Not mentioned.') {
                const title = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
                report += `## ${title}\n---\n${value}\n\n`;
            }
        });
    }
    return report.trim();
  };

  const handleExport = (type: 'transcript' | 'summary' | 'prescription' | 'all' | 'pdf') => {
    const timestamp = new Date().toISOString().replace(/:/g, '-').slice(0, 19);
    switch (type) {
        case 'transcript':
            downloadAsFile(`transcript-${timestamp}.txt`, englishTranscript);
            break;
        case 'summary':
            downloadAsFile(`summary-${timestamp}.txt`, summary);
            break;
        case 'prescription':
            const allPrescriptions = prescriptionDetails ? Object.entries(prescriptionDetails)
                .filter(([, value]) => typeof value === 'string' && value && value !== 'Not mentioned.')
                .map(([key, value]) => {
                    const title = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
                    return `${title}\n---\n${value}`;
                }).join('\n\n') : 'No prescription details found.';
            downloadAsFile(`prescription-details-${timestamp}.txt`, allPrescriptions);
            break;
        case 'all':
            downloadAsFile(`report-${timestamp}.md`, generateCombinedReport(), 'text/markdown;charset=utf-8');
            break;
        case 'pdf':
            const allPrescriptionText = prescriptionDetails ? Object.entries(prescriptionDetails)
                .filter(([, value]) => typeof value === 'string' && value && value !== 'Not mentioned.')
                .map(([key, value]) => {
                    const title = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
                    return `${title}\n\n${value}`;
                }).join('\n\n---\n\n') : 'No prescription details found.';
            downloadAsPdf(`summary-prescription-${timestamp}.pdf`, summary, allPrescriptionText, doctorName, clinicName, clinicAddress, dateTimeFormat);
            break;
    }
    setIsExportMenuOpen(false); // Close menu after exporting
  };

  if (isLoading) {
    return <LoadingSpinner text="Analyzing conversation..." />;
  }

  if (!englishTranscript && !summary && !prescriptionDetails) {
    return null;
  }

  const isActionDisabled = !!correctionTarget || isProcessingCorrection;
  const iconClasses = "w-6 h-6 mr-4 text-slate-500 dark:text-slate-400 flex-shrink-0";
  
  const baseFeedbackClasses = 'p-1.5 rounded-full transition-colors duration-200';
  const iconFeedbackSize = 'w-5 h-5';
  const handleSummaryFeedback = (clicked: 'up' | 'down') => {
      onSummaryFeedback(summaryFeedback === clicked ? null : clicked);
  };

  const prescriptionSections: { [key in keyof PrescriptionDetails]: { title: string; icon: React.ReactNode; } } = {
      medicationPrescription: { title: 'Medication Prescription', icon: <PillIcon className={iconClasses} /> },
      injections: { title: 'Injections', icon: <SyringeIcon className={iconClasses} /> },
      therapeuticServices: { title: 'Therapeutic / Treatment Services', icon: <ClipboardListIcon className={iconClasses} /> },
      laboratoryServices: { title: 'Clinical Laboratory Services', icon: <BeakerIcon className={iconClasses} /> },
      diagnosticImaging: { title: 'Diagnostic Imaging (X-Ray, etc.)', icon: <DocumentTextIcon className={iconClasses} /> },
      cardioPulmonaryDiagnostics: { title: 'Cardiac & Pulmonary Diagnostics', icon: <HeartPulseIcon className={iconClasses} /> },
      minorProcedures: { title: 'Minor Procedures', icon: <ClipboardListIcon className={iconClasses} /> },
      preventiveSupportServices: { title: 'Preventive & Support Services', icon: <ClipboardListIcon className={iconClasses} /> },
      homeHealthcare: { title: 'Home Healthcare Instructions', icon: <ClipboardListIcon className={iconClasses} /> },
      admissionNotes: { title: 'Admission Notes', icon: <DocumentTextIcon className={iconClasses} /> }
  };

  return (
    <div className="space-y-6">
       <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 border-b dark:border-slate-600 pb-2">Analysis Results</h3>

        {detectedLanguages && (
            <div className="flex items-center bg-sky-50 text-sky-800 dark:bg-sky-900/70 dark:text-sky-300 p-3 rounded-lg border border-sky-200 dark:border-sky-800">
                <LanguageIcon className="w-5 h-5 mr-3 flex-shrink-0" />
                <p className="text-sm">
                    <span className="font-semibold">Languages Detected:</span> {detectedLanguages}
                </p>
            </div>
        )}

       <div className="space-y-6">
            {englishTranscript && <ResultCard icon={<DocumentTextIcon className={iconClasses} />} title="Final English Transcript" content={englishTranscript} isScrollable={true} />}
            {summary && (
                <ResultCard icon={<ClipboardListIcon className={iconClasses} />} title="Consultation Summary" content={summary}>
                     <div className="flex items-center space-x-4">
                        <VoiceFeedbackButton
                            sectionKey="summary"
                            audioState={audioState}
                            onClick={() => handlePlayAudio('summary', summary)}
                            disabled={!aiService || isActionDisabled}
                        />
                        <div className="flex items-center space-x-2">
                            <Tooltip text="Good Quality">
                                <button 
                                    onClick={() => handleSummaryFeedback('up')}
                                    className={`${baseFeedbackClasses} ${summaryFeedback === 'up' ? 'bg-blue-600 text-white' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600'}`}
                                    aria-pressed={summaryFeedback === 'up'}
                                    aria-label="Good quality summary"
                                >
                                    <ThumbsUpIcon className={iconFeedbackSize} />
                                </button>
                            </Tooltip>
                            <Tooltip text="Poor Quality">
                                <button 
                                    onClick={() => handleSummaryFeedback('down')}
                                    className={`${baseFeedbackClasses} ${summaryFeedback === 'down' ? 'bg-red-600 text-white' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600'}`}
                                    aria-pressed={summaryFeedback === 'down'}
                                    aria-label="Poor quality summary"
                                >
                                    <ThumbsDownIcon className={iconFeedbackSize} />
                                </button>
                            </Tooltip>
                        </div>
                    </div>
                </ResultCard>
            )}
            
            {prescriptionDetails && Object.entries(prescriptionDetails).map(([key, value]) => {
                const sectionKey = key as keyof PrescriptionDetails;
                if (typeof value !== 'string' || !value || value.trim() === 'Not mentioned.') return null;

                const sectionConfig = prescriptionSections[sectionKey];
                if (!sectionConfig) return null;
                
                const isThisSectionBeingCorrected = correctionTarget === sectionKey;
                const currentFeedback = prescriptionFeedback[sectionKey];

                return (
                    <div key={key}>
                        <ResultCard icon={sectionConfig.icon} title={sectionConfig.title} content={value}>
                            {!isThisSectionBeingCorrected && (
                                <div className="flex items-center space-x-4">
                                    <VoiceFeedbackButton
                                        sectionKey={sectionKey}
                                        audioState={audioState}
                                        onClick={() => handlePlayAudio(sectionKey, value)}
                                        disabled={!aiService || isActionDisabled}
                                    />
                                    <div className="flex items-center space-x-2">
                                        <Tooltip text="Good Quality">
                                            <button
                                                onClick={() => onPrescriptionFeedback(sectionKey, 'up')}
                                                className={`${baseFeedbackClasses} ${currentFeedback === 'up' ? 'bg-blue-600 text-white' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600'}`}
                                                aria-pressed={currentFeedback === 'up'}
                                                aria-label="Good quality prescription"
                                            >
                                                <ThumbsUpIcon className={iconFeedbackSize} />
                                            </button>
                                        </Tooltip>
                                        <Tooltip text="Poor Quality">
                                            <button
                                                onClick={() => onPrescriptionFeedback(sectionKey, 'down')}
                                                className={`${baseFeedbackClasses} ${currentFeedback === 'down' ? 'bg-red-600 text-white' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600'}`}
                                                aria-pressed={currentFeedback === 'down'}
                                                aria-label="Poor quality prescription"
                                            >
                                                <ThumbsDownIcon className={iconFeedbackSize} />
                                            </button>
                                        </Tooltip>
                                    </div>
                                    <Tooltip text="Provide a spoken or typed correction for this section.">
                                        <button 
                                            onClick={() => onStartCorrection(sectionKey)}
                                            disabled={isActionDisabled}
                                            className="text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                            aria-controls={`correction-input-${key}`}
                                            aria-expanded={isThisSectionBeingCorrected}
                                        >
                                            Correct
                                        </button>
                                    </Tooltip>
                                </div>
                            )}
                        </ResultCard>
                        {isThisSectionBeingCorrected && (
                            <div className="mt-2">
                                <CorrectionInput 
                                    id={`correction-input-${key}`}
                                    isCorrecting={isMicRecordingForCorrection}
                                    isProcessing={isProcessingCorrection}
                                    currentText={currentCorrectionText}
                                    onTextChange={onCorrectionTextChange}
                                    onToggleRecord={onCorrectionAction}
                                />
                            </div>
                        )}
                    </div>
                );
            })}
       </div>
       {prescriptionDetails && !correctionTarget && (
           <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 pt-4 border-t border-slate-200 dark:border-slate-700 mt-6">
                <div>
                   <button 
                    onClick={onNewConsultation}
                    disabled={isActionDisabled}
                    className="w-full sm:w-auto bg-slate-200 text-slate-700 font-bold py-2 px-6 rounded-lg hover:bg-slate-300 transition-colors duration-300 shadow-md disabled:opacity-50 disabled:cursor-not-allowed dark:bg-slate-600 dark:text-slate-200 dark:hover:bg-slate-500">
                       Start New Consultation
                   </button>
                </div>
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:justify-end sm:items-center gap-4 w-full sm:w-auto">
                   <div className="relative w-full sm:w-auto" ref={exportMenuRef}>
                       <Tooltip text="Export results to a file">
                           <button
                               onClick={() => setIsExportMenuOpen(prev => !prev)}
                               disabled={isActionDisabled}
                               className="w-full sm:w-auto bg-slate-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-slate-700 transition-colors duration-300 shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                               aria-haspopup="true"
                               aria-expanded={isExportMenuOpen}
                           >
                               <DownloadIcon className="w-5 h-5" />
                               Export
                           </button>
                       </Tooltip>
                       {isExportMenuOpen && (
                           <div className="absolute bottom-full right-0 mb-2 w-56 bg-white dark:bg-slate-700 rounded-md shadow-lg ring-1 ring-black dark:ring-slate-600 ring-opacity-5 z-10">
                               <div className="py-1" role="menu" aria-orientation="vertical" aria-labelledby="options-menu">
                                   <a href="#" onClick={(e) => { e.preventDefault(); handleExport('pdf'); }} className="block w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-600 font-medium" role="menuitem">Export Summary & Rx (.pdf)</a>
                                   <div className="border-t border-slate-200 dark:border-slate-600 my-1"></div>
                                   <a href="#" onClick={(e) => { e.preventDefault(); handleExport('all'); }} className="block w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-600" role="menuitem">Export All (.md)</a>
                                   <a href="#" onClick={(e) => { e.preventDefault(); handleExport('transcript'); }} className="block w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-600" role="menuitem">Export Transcript (.txt)</a>
                                   <a href="#" onClick={(e) => { e.preventDefault(); handleExport('summary'); }} className="block w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-600" role="menuitem">Export Summary (.txt)</a>
                                   <a href="#" onClick={(e) => { e.preventDefault(); handleExport('prescription'); }} className="block w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-600" role="menuitem">Export Prescription Details (.txt)</a>
                               </div>
                           </div>
                       )}
                   </div>
                   <Tooltip text="Share with the Patient or Caretaker via WhatsApp">
                       <button 
                        onClick={() => onShare('patient')}
                        disabled={isActionDisabled}
                        className="w-full sm:w-auto bg-indigo-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-indigo-700 transition-colors duration-300 shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                           <UserIcon className="w-5 h-5" />
                           Share with Patient
                       </button>
                   </Tooltip>
                   <Tooltip text="Share with Nursing Station via WhatsApp">
                       <button 
                        onClick={() => onShare('nursing')}
                        disabled={isActionDisabled}
                        className="w-full sm:w-auto bg-blue-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-blue-700 transition-colors duration-300 shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                           <HospitalIcon className="w-5 h-5" />
                           Share with Nursing
                       </button>
                   </Tooltip>
                   <Tooltip text="Share medication details with Pharmacy via WhatsApp">
                       <button 
                        onClick={() => onShare('pharmacy')}
                        disabled={isActionDisabled}
                        className="w-full sm:w-auto bg-green-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-green-700 transition-colors duration-300 shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                           <PillIcon className="w-5 h-5" />
                           Share with Pharmacy
                       </button>
                   </Tooltip>
               </div>
           </div>
       )}
    </div>
  );
};