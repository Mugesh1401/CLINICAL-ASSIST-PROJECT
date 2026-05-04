import React from 'react';
import type { Vitals, PatientInfo, Turn } from '../types';
import { RecordButton } from './RecordButton';
import { Tooltip } from './Tooltip';
import { TranscriptionDisplay } from './TranscriptionDisplay';

type RecordingStatus = 'idle' | 'recording' | 'paused';

interface PreConsultationScreenProps {
    patientInfo: PatientInfo;
    onPatientInfoChange: (info: PatientInfo) => void;
    vitals: Vitals;
    onVitalsChange: (vitals: Vitals) => void;
    preliminaryNotes: string;
    onPreliminaryNotesChange: (notes: string) => void;
    medicalHistory: string;
    onMedicalHistoryChange: (history: string) => void;
    onGenerateTriageReport: () => void;
    isGeneratingTriage: boolean;
    intakeRecordingStatus: RecordingStatus;
    onToggleIntakeRecording: () => void;
    isProcessingIntake: boolean;
    intakeTranscriptionTurns: Turn[];
    currentIntakeTranscription: string;
    doctorName: string;
    onBack: () => void;
}

const VitalInput: React.FC<{ label: string; value: string; onChange: (value: string) => void; placeholder: string; unit: string; disabled?: boolean; }> = ({ label, value, onChange, placeholder, unit, disabled }) => {
    const id = React.useId();
    return (
        <div>
            <label htmlFor={id} className="block text-sm font-medium text-slate-700 dark:text-slate-300">{label}</label>
            <div className="mt-1 relative rounded-md shadow-sm">
                <input
                    type="text"
                    id={id}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className="block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md placeholder-slate-400 dark:placeholder-slate-500 text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:bg-slate-100 dark:disabled:bg-slate-700/50 disabled:cursor-not-allowed"
                    placeholder={placeholder}
                    disabled={disabled}
                />
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                    <span className="text-slate-500 dark:text-slate-400 text-sm">{unit}</span>
                </div>
            </div>
        </div>
    );
};

const PatientInfoInput: React.FC<{ label: string; id: string; value: string; onChange: (value: string) => void; placeholder: string; type?: string; disabled?: boolean; }> = ({ label, id, value, onChange, placeholder, type = 'text', disabled }) => (
    <div>
        <label htmlFor={id} className="block text-sm font-medium text-slate-700 dark:text-slate-300">{label}</label>
        <div className="mt-1">
            <input
                type={type}
                id={id}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm placeholder-slate-400 dark:placeholder-slate-500 text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:bg-slate-100 dark:disabled:bg-slate-700/50 disabled:cursor-not-allowed"
                placeholder={placeholder}
                disabled={disabled}
            />
        </div>
    </div>
);


export const PreConsultationScreen: React.FC<PreConsultationScreenProps> = ({
    patientInfo,
    onPatientInfoChange,
    vitals,
    onVitalsChange,
    preliminaryNotes,
    onPreliminaryNotesChange,
    medicalHistory,
    onMedicalHistoryChange,
    onGenerateTriageReport,
    isGeneratingTriage,
    intakeRecordingStatus,
    onToggleIntakeRecording,
    isProcessingIntake,
    intakeTranscriptionTurns,
    currentIntakeTranscription,
    doctorName,
    onBack
}) => {
    
    const handleVitalChange = (key: keyof Vitals, value: string) => {
        onVitalsChange({ ...vitals, [key]: value });
    };

    const handlePatientInfoChange = (key: keyof PatientInfo, value: string) => {
        onPatientInfoChange({ ...patientInfo, [key]: value });
    };

    const isRecording = intakeRecordingStatus !== 'idle';
    const areFieldsDisabled = isRecording || isProcessingIntake;
    const isAnyDataPresent = Object.values(patientInfo).some(v => v) || Object.values(vitals).some(v => v) || preliminaryNotes || medicalHistory;

    return (
        <div className="max-w-4xl mx-auto bg-white dark:bg-slate-800 rounded-2xl shadow-lg p-6 md:p-8 space-y-8 animate-fade-in">
            <div className="text-center">
                <h2 className="text-xl md:text-2xl font-bold text-slate-700 dark:text-slate-300 mb-1">Nurse's Triage & Intake</h2>
                <p className="text-slate-500 dark:text-slate-400 max-w-2xl mx-auto">Patient: <span className="font-semibold">{patientInfo.name}</span> for <span className="font-semibold">{doctorName}</span></p>
            </div>
            
            <div className="space-y-6">
                <div className="flex flex-col items-center justify-center gap-4 p-4 bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-700 rounded-lg">
                    <h3 className="font-semibold text-slate-700 dark:text-slate-300">
                        {isRecording ? "Audio Intake in Progress..." : "Start Audio Intake"}
                    </h3>
                     <div className="flex justify-center items-center py-2 gap-4">
                        <RecordButton 
                            status={intakeRecordingStatus} 
                            onClick={onToggleIntakeRecording} 
                            stoppedText="Start Audio Intake"
                            recordingText="Stop & Process"
                        />
                    </div>
                </div>

                <TranscriptionDisplay 
                    turns={intakeTranscriptionTurns} 
                    currentTranscription={currentIntakeTranscription} 
                    isRecording={intakeRecordingStatus === 'recording'}
                />

                 {isProcessingIntake && (
                    <div role="status" className="flex items-center justify-center p-4 bg-blue-50 dark:bg-blue-900/50 border border-blue-200 dark:border-blue-700 rounded-lg">
                        <div className="w-8 h-8 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin" aria-hidden="true"></div>
                        <p className="ml-3 text-slate-600 dark:text-slate-300 font-semibold">Extracting data from audio...</p>
                    </div>
                )}

            </div>

            {/* Patient Information Section */}
            <div className="space-y-4">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 border-b dark:border-slate-600 pb-2">Patient Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <PatientInfoInput label="Patient Name" id="patient-name" value={patientInfo.name} onChange={(v) => handlePatientInfoChange('name', v)} placeholder="e.g., John Doe" disabled={areFieldsDisabled} />
                    <PatientInfoInput label="Age" id="patient-age" value={patientInfo.age} onChange={(v) => handlePatientInfoChange('age', v)} placeholder="e.g., 45" disabled={areFieldsDisabled}/>
                    <PatientInfoInput label="Gender" id="patient-gender" value={patientInfo.gender} onChange={(v) => handlePatientInfoChange('gender', v)} placeholder="e.g., Male" disabled={areFieldsDisabled}/>
                    <PatientInfoInput label="Phone Number" id="patient-phone" value={patientInfo.phone} onChange={(v) => handlePatientInfoChange('phone', v)} placeholder="e.g., +15551234567" type="tel" disabled={areFieldsDisabled}/>
                </div>
            </div>

            {/* Vital Signs Section */}
            <div className="space-y-4">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 border-b dark:border-slate-600 pb-2">Vital Signs</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <VitalInput label="Blood Pressure" value={vitals.bp} onChange={(v) => handleVitalChange('bp', v)} placeholder="e.g., 120/80" unit="mmHg" disabled={areFieldsDisabled}/>
                    <VitalInput label="Pulse" value={vitals.pulse} onChange={(v) => handleVitalChange('pulse', v)} placeholder="e.g., 72" unit="bpm" disabled={areFieldsDisabled}/>
                    <VitalInput label="SpO2" value={vitals.spo2} onChange={(v) => handleVitalChange('spo2', v)} placeholder="e.g., 98" unit="%" disabled={areFieldsDisabled}/>
                    <VitalInput label="Temperature" value={vitals.temp} onChange={(v) => handleVitalChange('temp', v)} placeholder="e.g., 98.6" unit="°F" disabled={areFieldsDisabled}/>
                    <VitalInput label="Weight" value={vitals.weight} onChange={(v) => handleVitalChange('weight', v)} placeholder="e.g., 70" unit="Kgs" disabled={areFieldsDisabled}/>
                    <VitalInput label="Random Glucose" value={vitals.glucose} onChange={(v) => handleVitalChange('glucose', v)} placeholder="e.g., 140" unit="mg/dL" disabled={areFieldsDisabled}/>
                </div>
            </div>

            {/* Preliminary Notes Section */}
            <div className="space-y-4">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 border-b dark:border-slate-600 pb-2">Chief Complaint / Preliminary Notes</h3>
                <textarea
                    className="w-full p-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-200 border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition disabled:bg-slate-100 dark:disabled:bg-slate-700/50 disabled:cursor-not-allowed"
                    value={preliminaryNotes}
                    onChange={(e) => onPreliminaryNotesChange(e.target.value)}
                    placeholder="This will be auto-filled from the audio intake, or you can type manually."
                    rows={5}
                    disabled={areFieldsDisabled}
                />
            </div>
            
            {/* Medical History Section */}
            <div className="space-y-4">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 border-b dark:border-slate-600 pb-2">Medical History</h3>
                <textarea
                    className="w-full p-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-200 border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition disabled:bg-slate-100 dark:disabled:bg-slate-700/50 disabled:cursor-not-allowed"
                    value={medicalHistory}
                    onChange={(e) => onMedicalHistoryChange(e.target.value)}
                    placeholder="Enter relevant patient medical history (e.g., allergies, chronic conditions, past surgeries)."
                    rows={5}
                    disabled={areFieldsDisabled}
                />
            </div>

            {/* Action Buttons */}
            <div className="flex justify-center items-center gap-4 pt-4">
                <button
                    onClick={onBack}
                    disabled={isGeneratingTriage || isProcessingIntake}
                    className="w-full max-w-xs bg-slate-200 text-slate-700 font-bold py-3 px-6 rounded-lg hover:bg-slate-300 transition-colors duration-300 dark:bg-slate-600 dark:text-slate-200 dark:hover:bg-slate-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    Cancel
                </button>
                <button
                    onClick={onGenerateTriageReport}
                    disabled={isGeneratingTriage || isRecording || isProcessingIntake || !isAnyDataPresent}
                    className="w-full max-w-xs bg-blue-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-blue-700 transition-colors duration-300 shadow-md text-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {isGeneratingTriage ? 'Generating...' : 'Generate Triage Report'}
                </button>
            </div>
        </div>
    );
};