import React, { useState, useRef, useEffect } from 'react';
import type { AIService } from '../services/aiService';
import type { DoctorSchedule, Appointment, Doctor, PatientInfo } from '../types';
import type { Prompts } from '../prompts/defaultPrompts';
import type { RecordingControls, AppointmentRequest } from '../services/aiService';
import { findAvailableSlot, generateAppointmentConfirmationMessage, sendWhatsAppMessage } from '../utils/scheduleUtils';
import { findOrCreatePatient } from '../utils/patientUtils';
import { CalendarIcon } from '../constants/icons';

interface PatientBookingScreenProps {
    aiService: AIService;
    schedules: { [doctorId: string]: DoctorSchedule };
    appointments: Appointment[];
    doctors: Doctor[];
    onAppointmentsChange: (appointments: Appointment[]) => void;
    prompts: Prompts;
    onError: (message: string) => void;
    patients: PatientInfo[];
    onPatientsChange: (patients: PatientInfo[]) => void;
}

interface ChatMessage {
    sender: 'user' | 'bot';
    text: string;
    appointment?: Appointment;
    doctorName?: string;
}

const SendIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"></path></svg>
);
const MicIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24" fill="currentColor"><path d="M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z"></path></svg>
);
const WhatsAppIcon: React.FC<{className?: string}> = ({className}) => (
    <svg className={className} viewBox="0 0 24" fill="currentColor"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zM12.04 20.13c-1.53 0-3.03-.4-4.36-1.15l-.31-.18-3.24.85.87-3.15-.2-.33c-.83-1.38-1.27-2.98-1.27-4.64 0-4.54 3.69-8.23 8.24-8.23 4.54 0 8.23 3.69 8.23 8.23 0 4.54-3.69 8.23-8.23 8.23zm4.52-6.14c-.25-.12-1.47-.73-1.7-.82-.22-.09-.38-.12-.54.12-.16.25-.64.82-.79.98-.14.16-.29.18-.54.06s-1.05-.39-2-1.23c-.74-.66-1.23-1.47-1.38-1.72s-.02-.38.11-.51c.11-.11.25-.29.38-.43s.16-.25.25-.42.04-.33-.02-.61c-.06-.29-.54-1.3-.74-1.78-.2-.48-.4-.42-.55-.42h-.53c-.16 0-.42.06-.64.31-.22.25-.86.85-.86 2.07s.88 2.4 1 2.56.86 1.39 2.09 2.02c.3.15.54.25.72.32.4.18.77.15 1.06.09.33-.06.97-.64 1.22-1.22.25-.58.25-1.08.18-1.22z"/></svg>
);

const getLocalDateString = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const BookingForm: React.FC<{
    doctors: Doctor[];
    onFormSubmit: (request: AppointmentRequest) => void;
    isProcessing: boolean;
}> = ({ doctors, onFormSubmit, isProcessing }) => {
    const [formData, setFormData] = useState({
        patientName: '',
        patientPhone: '',
        requestedDoctor: '',
        requestedDate: getLocalDateString(new Date()),
        requestedTime: 'morning',
        reasonForVisit: '',
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onFormSubmit(formData);
    };
    
    const inputClasses = "mt-1 block w-full px-3 py-2 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm";

    return (
        <form onSubmit={handleSubmit} className="space-y-4 p-4 text-slate-800 dark:text-slate-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label htmlFor="patientName" className="text-sm font-medium">Full Name</label>
                    <input type="text" name="patientName" id="patientName" value={formData.patientName} onChange={handleChange} className={inputClasses} required />
                </div>
                <div>
                    <label htmlFor="patientPhone" className="text-sm font-medium">Phone Number</label>
                    <input type="tel" name="patientPhone" id="patientPhone" value={formData.patientPhone} onChange={handleChange} className={inputClasses} required />
                </div>
                <div>
                    <label htmlFor="requestedDoctor" className="text-sm font-medium">Doctor/Specialty</label>
                    <select name="requestedDoctor" id="requestedDoctor" value={formData.requestedDoctor} onChange={handleChange} className={inputClasses}>
                        <option value="">Any Available Doctor</option>
                        {doctors.filter(d => d.isAvailable).map(doc => (
                            <option key={doc.id} value={doc.name}>{doc.name} ({doc.specialty})</option>
                        ))}
                    </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <div>
                        <label htmlFor="requestedDate" className="text-sm font-medium">Date</label>
                        <input type="date" name="requestedDate" id="requestedDate" value={formData.requestedDate} onChange={handleChange} className={inputClasses} min={getLocalDateString(new Date())} required />
                    </div>
                    <div>
                        <label htmlFor="requestedTime" className="text-sm font-medium">Time</label>
                        <select name="requestedTime" id="requestedTime" value={formData.requestedTime} onChange={handleChange} className={inputClasses}>
                            <option value="morning">Morning (8am-12pm)</option>
                            <option value="afternoon">Afternoon (12pm-5pm)</option>
                            <option value="evening">Evening (5pm-9pm)</option>
                        </select>
                    </div>
                </div>
            </div>
            <div>
                <label htmlFor="reasonForVisit" className="text-sm font-medium">Reason for Visit</label>
                <textarea name="reasonForVisit" id="reasonForVisit" value={formData.reasonForVisit} onChange={handleChange} rows={3} className={inputClasses} />
            </div>
            <button type="submit" disabled={isProcessing} className="w-full flex justify-center items-center gap-2 py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50">
                <CalendarIcon className="w-5 h-5" />
                {isProcessing ? 'Finding Slot...' : 'Find & Book Appointment'}
            </button>
        </form>
    );
};

export const PatientBookingScreen: React.FC<PatientBookingScreenProps> = ({ aiService, schedules, appointments, doctors, onAppointmentsChange, prompts, onError, patients, onPatientsChange }) => {
    const [messages, setMessages] = useState<ChatMessage[]>(() => {
        try {
            const savedHistory = localStorage.getItem('patientBookingChatHistory');
            if (savedHistory) {
                const parsedHistory = JSON.parse(savedHistory);
                if (Array.isArray(parsedHistory) && parsedHistory.length > 0) {
                    return parsedHistory;
                }
            }
        } catch (e) { console.error("Failed to load chat history", e); }
        return [{ sender: 'bot', text: "Hello! How can I help you book an appointment today?" }];
    });
    
    const [inputValue, setInputValue] = useState('');
    const [isRecording, setIsRecording] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [bookingMode, setBookingMode] = useState<'chat' | 'form'>('chat');
    const recordingControlsRef = useRef<RecordingControls | null>(null);
    const chatContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        try {
            localStorage.setItem('patientBookingChatHistory', JSON.stringify(messages));
        } catch (e) { console.error("Failed to save chat history", e); }
    }, [messages]);

    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
    }, [messages]);

    const addMessage = (sender: 'user' | 'bot', text: string, appointment?: Appointment, doctorName?: string) => {
        setMessages(prev => [...prev, { sender, text, appointment, doctorName }]);
    };

    const processBookingRequest = async (extractedDetails: AppointmentRequest) => {
        if (!extractedDetails.patientName || !extractedDetails.requestedDate || !extractedDetails.requestedTime || !extractedDetails.patientPhone) {
            addMessage('bot', "I'm sorry, I need a patient name, phone number, and a preferred day and time to book an appointment. Could you please provide those details?");
            return;
        }

        const patientRequestInfo = {
            name: extractedDetails.patientName,
            phone: extractedDetails.patientPhone,
            age: extractedDetails.patientAge,
            gender: extractedDetails.patientGender,
        };

        const { finalPatientInfo, updatedPatientList } = findOrCreatePatient(patientRequestInfo, patients);
        if (updatedPatientList) { onPatientsChange(updatedPatientList); }

        const slotInfo = findAvailableSlot(extractedDetails, schedules, appointments, doctors);

        if (slotInfo) {
            const { date, doctorId, room } = slotInfo;
            const doctor = doctors.find(d => d.id === doctorId);
            if (!doctor) throw new Error("Could not find doctor for the available slot.");

            const newAppointment: Appointment = {
                id: Date.now().toString(),
                patientName: finalPatientInfo.name,
                appointmentTime: date.toISOString(),
                reasonForVisit: extractedDetails.reasonForVisit || 'Not specified',
                status: 'booked',
                source: 'patient-portal',
                doctorId,
                room,
                patientInfo: finalPatientInfo
            };
            onAppointmentsChange([...appointments, newAppointment]);
            const friendlyDate = date.toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
            const friendlyTime = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
            addMessage('bot', `Great! I've booked an appointment for ${finalPatientInfo.name} with ${doctor.name} on ${friendlyDate} at ${friendlyTime} in ${room}.`, newAppointment, doctor.name);
        } else {
            addMessage('bot', `I'm sorry, but there are no available slots for ${extractedDetails.requestedDate} in the ${extractedDetails.requestedTime}. Please suggest another time or doctor.`);
        }
    };

    const handleUserMessage = async (requestText: string) => {
        if (!requestText.trim()) return;
        addMessage('user', requestText);
        setIsProcessing(true);

        try {
            const { intent } = await aiService.determineUserIntent(requestText, prompts.intentDeterminationPromptTemplate);
            switch (intent) {
                case 'booking':
                    const extractedDetails: AppointmentRequest = await aiService.extractAppointmentDetails(requestText, prompts.appointmentExtractionPromptTemplate);
                    await processBookingRequest(extractedDetails);
                    break;
                case 'query':
                    const { answer } = await aiService.answerGeneralQuery(requestText, doctors, prompts.generalQueryPromptTemplate);
                    addMessage('bot', answer);
                    break;
                default:
                    addMessage('bot', "I'm not sure how to help with that. You can ask me to book an appointment, or ask about our doctors and their specialties.");
                    break;
            }
        } catch (err) {
            const technicalError = err instanceof Error ? err.message : 'An unknown error occurred';
            addMessage('bot', 'I encountered an unexpected error. Please rephrase your request or try again in a few moments.');
            onError(`AI processing failed: ${technicalError}`);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleFormSubmit = async (request: AppointmentRequest) => {
        setIsProcessing(true);
        addMessage('user', `Booking request: ${request.patientName}, ${request.requestedDate} ${request.requestedTime}, for "${request.reasonForVisit || 'check-up'}"`);
        try {
            await processBookingRequest(request);
        } catch (err) {
            const technicalError = err instanceof Error ? err.message : 'An unknown error occurred';
            addMessage('bot', 'I encountered an unexpected error. Please try again in a few moments.');
            onError(`Form booking failed: ${technicalError}`);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleSend = () => {
        handleUserMessage(inputValue);
        setInputValue('');
    };

    const handleMicClick = async () => {
        if (isRecording) {
            recordingControlsRef.current?.stop();
        } else {
            setIsRecording(true);
            setInputValue('');
            try {
                let fullTranscript = '';
                const controls = await aiService.startLiveSession({
                    onTranscriptionUpdate: (text) => setInputValue(text),
                    onTurnComplete: (turn) => {
                        fullTranscript += turn.text + ' ';
                        setInputValue(fullTranscript);
                    },
                    onError: (err) => { onError(err); addMessage('bot', "Sorry, there was a connection issue during recording."); setIsRecording(false); },
                }, "You are a receptionist booking a medical appointment. Transcribe the user's request clearly.");
                recordingControlsRef.current = {
                    ...controls,
                    stop: () => {
                        controls.stop();
                        setIsRecording(false);
                        recordingControlsRef.current = null;
                    }
                };
            } catch(err) {
                const techError = err instanceof Error ? err.message : 'Unknown mic error';
                if (err instanceof DOMException && err.name === "NotAllowedError") {
                    addMessage('bot', "I can't access the microphone. Please grant permission in your browser.");
                } else {
                    addMessage('bot', "I couldn't start the microphone. Please ensure it's connected and not in use.");
                }
                onError(`Failed to start recording: ${techError}`);
                setIsRecording(false);
            }
        }
    };
    
    const handleSendConfirmation = (appointment?: Appointment, doctorName?: string) => {
        if (!appointment || !doctorName) return;
        const message = generateAppointmentConfirmationMessage(appointment, doctorName);
        sendWhatsAppMessage(appointment.patientInfo?.phone || '', message, onError);
    };

    return (
        <div className="max-w-3xl mx-auto bg-white dark:bg-slate-800 rounded-2xl shadow-lg flex flex-col h-[80vh]">
            <div className="p-4 border-b dark:border-slate-700">
                <h2 className="text-xl font-bold text-slate-700 dark:text-slate-300 text-center">Book an Appointment</h2>
                <div className="text-center mt-2">
                    <button onClick={() => setBookingMode(bookingMode === 'chat' ? 'form' : 'chat')} className="text-sm text-blue-600 dark:text-blue-400 hover:underline">
                        {bookingMode === 'chat' ? 'Prefer to use a form?' : 'Prefer the chat assistant?'}
                    </button>
                </div>
            </div>

            {bookingMode === 'chat' ? (
                <>
                    <div ref={chatContainerRef} className="flex-1 overflow-y-auto p-4 space-y-4">
                        {messages.map((msg, index) => (
                            <div key={index} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-xs md:max-w-md p-3 rounded-2xl ${msg.sender === 'user' ? 'bg-blue-600 text-white rounded-br-none' : 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-bl-none'}`}>
                                   {msg.text}
                                   {msg.appointment && (
                                        <div className="mt-3 pt-3 border-t border-slate-300 dark:border-slate-600">
                                            <p className="text-sm mb-2">I can send a confirmation via WhatsApp.</p>
                                            <button onClick={() => handleSendConfirmation(msg.appointment, msg.doctorName)} className="w-full bg-green-600 text-white font-semibold py-2 px-3 rounded-lg hover:bg-green-700 shadow flex items-center justify-center gap-2 text-sm">
                                                <WhatsAppIcon className="w-4 h-4" />
                                                Send WhatsApp Confirmation
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                        {isProcessing && (
                            <div className="flex justify-start"><div className="max-w-xs p-3 rounded-2xl bg-slate-200 dark:bg-slate-700 rounded-bl-none"><span className="animate-pulse">Thinking...</span></div></div>
                        )}
                    </div>
                    <div className="p-2 border-t dark:border-slate-700">
                        <div className="flex items-center bg-slate-100 dark:bg-slate-700 rounded-lg p-2">
                            <input type="text" value={inputValue} onChange={e => setInputValue(e.target.value)} onKeyPress={e => e.key === 'Enter' && handleSend()} placeholder="Type or record your request..." className="flex-1 bg-transparent focus:outline-none px-2 text-slate-800 dark:text-slate-200" disabled={isProcessing} />
                            <button onClick={handleMicClick} className={`p-2 rounded-full transition-colors ${isRecording ? 'bg-red-500 text-white' : 'hover:bg-slate-200 dark:hover:bg-slate-600'}`}>
                                <MicIcon className="w-6 h-6" />
                            </button>
                             <button onClick={handleSend} disabled={!inputValue.trim() || isProcessing} className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-600 disabled:opacity-50">
                                <SendIcon className="w-6 h-6 text-blue-600 dark:text-blue-500" />
                            </button>
                        </div>
                    </div>
                </>
            ) : (
                <div className="flex-1 overflow-y-auto">
                    <BookingForm doctors={doctors} onFormSubmit={handleFormSubmit} isProcessing={isProcessing} />
                </div>
            )}
        </div>
    );
};