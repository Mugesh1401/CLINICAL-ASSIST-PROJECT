import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { getAiService, type RecordingControls } from './services/geminiService';
import { TranscriptionDisplay } from './components/TranscriptionDisplay';
import { ResultsDisplay } from './components/ResultsDisplay';
import { Header } from './Header';
import { ErrorBanner } from './components/ErrorBanner';
import { CustomPrompts } from './components/CustomPrompts';
import { defaultPrompts, type Prompts } from './prompts/defaultPrompts';
import type { Turn, AIProviderSettings, PrescriptionDetails, Vitals, PatientInfo, Doctor, Appointment, Role, User, Permission, RoleName, DoctorSchedule, AppointmentStatus } from './types';
import { SettingsModal, type ReminderSettings } from './components/SettingsModal';
import { ShareModal } from './components/ShareModal';
import { AudioVisualizer } from './components/AudioVisualizer';
import type { AIService } from './services/aiService';
import { PreConsultationScreen } from './components/PreConsultationScreen';
import { TriageReviewScreen } from './components/TriageReviewScreen';
import { RecordButton } from './components/RecordButton';
import { Tooltip } from './components/Tooltip';
import { ClinicConfigScreen } from './components/ClinicConfigScreen';
import { PatientBookingScreen } from './components/PatientBookingScreen';
import { AppointmentsDashboard } from './components/AppointmentsDashboard';
import { DispatchScreen } from './components/DispatchScreen';
import { EditAppointmentModal } from './components/EditAppointmentModal';
import { generateDoctorReminderMessage, generatePatientReminderMessage, sendWhatsAppMessage } from './utils/scheduleUtils';
import { RBACScreen } from './components/RBACScreen';
import { AccessDenied } from './components/AccessDenied';
import { LoginScreen } from './components/LoginScreen';
import { AlertIcon, ArrowLeftIcon } from './constants/icons';
import { getFriendlyErrorMessage } from './utils/apiUtils';
import { PreConsultationSummary } from './components/PreConsultationSummary';
import { findOrCreatePatient } from './utils/patientUtils';

export type AppMode = 'patient-booking' | 'clinic-admin';
type ConsultationState = 'dashboard' | 'config' | 'rbac' | 'nurse-intake' | 'triage-review' | 'doctor-consultation' | 'dispatch-orders';

const ApiKeyErrorDisplay: React.FC = () => {
  return (
    <div className="min-h-screen font-sans">
      <Header onSettingsClick={() => {}} appMode="clinic-admin" onModeChange={() => {}} onLogout={() => {}} currentUser={null} />
      <main className="container mx-auto p-4 md:p-8 flex items-center justify-center" style={{minHeight: 'calc(100vh-100px)'}}>
        <div className="max-w-3xl w-full mx-auto bg-white dark:bg-slate-800 rounded-2xl shadow-lg p-8">
          <div className="flex flex-col md:flex-row items-center text-center md:text-left">
            <AlertIcon className="w-20 h-20 text-amber-500 mb-4 md:mb-0 md:mr-6 flex-shrink-0" />
            <div>
              <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-2">Configuration Required</h1>
              <p className="text-slate-600 dark:text-slate-400">
                The Google Gemini provider is selected, but the required API key was not found in the application's environment.
              </p>
            </div>
          </div>
          <div className="mt-8 space-y-6 text-slate-700 dark:text-slate-300">
            <h2 className="text-lg font-semibold border-b dark:border-slate-600 pb-2">How to Fix This</h2>
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 bg-blue-600 text-white rounded-full h-8 w-8 flex items-center justify-center font-bold text-lg">1</div>
              <div>
                <h3 className="font-semibold">Get Your API Key</h3>
                <p>Visit Google AI Studio to generate your own free API key.</p>
                <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="inline-block mt-2 bg-blue-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors">Create API Key</a>
              </div>
            </div>
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 bg-blue-600 text-white rounded-full h-8 w-8 flex items-center justify-center font-bold text-lg">2</div>
              <div>
                <h3 className="font-semibold">Set the Environment Variable</h3>
                <p>In your cloud deployment service, add a new environment variable:</p>
                <div className="mt-2 p-3 bg-slate-100 dark:bg-slate-700 rounded-md text-sm">
                  <p><span className="font-semibold">Name:</span> <code className="bg-slate-200 dark:bg-slate-600 dark:text-slate-200 px-1 py-0.5 rounded">API_KEY</code></p>
                  <p className="mt-1"><span className="font-semibold">Value:</span> <code className="bg-slate-200 dark:bg-slate-600 dark:text-slate-200 px-1 py-0.5 rounded">[Your API key]</code></p>
                </div>
              </div>
            </div>
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 bg-blue-600 text-white rounded-full h-8 w-8 flex items-center justify-center font-bold text-lg">3</div>
              <div>
                <h3 className="font-semibold">Redeploy</h3>
                <p>Redeploy your application for the new variable to take effect.</p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

// For providing better context to the correction prompt.
const prescriptionSectionTitles: { [key in keyof PrescriptionDetails]: string } = {
    medicationPrescription: 'Medication Prescription',
    injections: 'Injections',
    therapeuticServices: 'Therapeutic / Treatment Services',
    laboratoryServices: 'Clinical Laboratory Services',
    diagnosticImaging: 'Diagnostic Imaging (X-Ray, etc.)',
    cardioPulmonaryDiagnostics: 'Cardiac & Pulmonary Diagnostics',
    minorProcedures: 'Minor Procedures',
    preventiveSupportServices: 'Preventive & Support Services',
    homeHealthcare: 'Home Healthcare Instructions',
    admissionNotes: 'Admission Notes'
};

const getDefaultRolesAndAdmin = (): { roles: Role[], users: User[] } => {
    const allPermissions: Permission[] = ['viewDashboard', 'manageAppointments', 'manageClinicConfig', 'manageUsersAndRoles', 'performIntake', 'startConsultation', 'dispatchOrders'];
    
    const roles: Role[] = [
        { id: 'admin', name: 'Admin', permissions: new Set(allPermissions) },
        { id: 'doctor', name: 'Doctor', permissions: new Set(['viewDashboard', 'startConsultation', 'dispatchOrders']) },
        { id: 'nurse', name: 'Nurse', permissions: new Set(['viewDashboard', 'performIntake', 'dispatchOrders', 'manageAppointments']) },
        { id: 'receptionist', name: 'Receptionist', permissions: new Set(['viewDashboard', 'manageAppointments']) },
    ];

    const adminUser: User = { id: 'admin-user-01', name: 'Admin User', roleId: 'admin', password: 'admin', email: 'admin@clinic.app' };
    const users: User[] = [adminUser];

    return { roles, users };
};

export const App: React.FC = () => {
  const [apiKeyMissing, setApiKeyMissing] = useState(false);
  const [appMode, setAppMode] = useState<AppMode>('clinic-admin');
  const [consultationState, setConsultationState] = useState<ConsultationState>('dashboard');
  const [recordingStatus, setRecordingStatus] = useState<'idle' | 'recording' | 'paused'>('idle');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [transcriptionTurns, setTranscriptionTurns] = useState<Turn[]>([]);
  const [currentTranscription, setCurrentTranscription] = useState<string>('');
  const [englishTranscript, setEnglishTranscript] = useState<string>('');
  const [summary, setSummary] = useState<string>('');
  const [prescriptionDetails, setPrescriptionDetails] = useState<PrescriptionDetails | null>(null);
  const [detectedLanguages, setDetectedLanguages] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [correctionTarget, setCorrectionTarget] = useState<keyof PrescriptionDetails | null>(null);
  const [isProcessingCorrection, setIsProcessingCorrection] = useState<boolean>(false);
  const [currentCorrectionText, setCurrentCorrectionText] = useState<string>('');
  const [customPrompts, setCustomPrompts] = useState<Prompts>(defaultPrompts);
  const [summaryFeedback, setSummaryFeedback] = useState<'up' | 'down' | null>(null);
  const [prescriptionFeedback, setPrescriptionFeedback] = useState<{ [key in keyof PrescriptionDetails]?: 'up' | 'down' }>({});
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [pharmacyNumber, setPharmacyNumber] = useState<string>('');
  const [nursingStationNumber, setNursingStationNumber] = useState<string>('');
  const [patientNumber, setPatientNumber] = useState<string>('');
  const [clinicName, setClinicName] = useState<string>('');
  const [clinicAddress, setClinicAddress] = useState<string>('');
  const [dateTimeFormat, setDateTimeFormat] = useState<string>('MMMM D, YYYY, hh:mm A');
  const [isShareModalOpen, setIsShareModalOpen] = useState<boolean>(false);
  const [shareTarget, setShareTarget] = useState<'pharmacy' | 'nursing' | 'patient' | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [aiProviderSettings, setAiProviderSettings] = useState<AIProviderSettings>({ provider: 'gemini' });
  const [activeStream, setActiveStream] = useState<MediaStream | null>(null);
  
  // State for Intake & Triage
  const [activeAppointment, setActiveAppointment] = useState<Appointment | null>(null);
  const [patientInfo, setPatientInfo] = useState<PatientInfo>({ name: '', age: '', gender: '', phone: '' });
  const [vitals, setVitals] = useState<Vitals>({ bp: '', pulse: '', spo2: '', temp: '', weight: '', glucose: '' });
  const [preliminaryNotes, setPreliminaryNotes] = useState('');
  const [medicalHistory, setMedicalHistory] = useState<string>('');
  const [intakeRecordingStatus, setIntakeRecordingStatus] = useState<'idle' | 'recording' | 'paused'>('idle');
  const [intakeTranscriptionTurns, setIntakeTranscriptionTurns] = useState<Turn[]>([]);
  const [currentIntakeTranscription, setCurrentIntakeTranscription] = useState<string>('');
  const [isProcessingIntake, setIsProcessingIntake] = useState<boolean>(false);
  const [isGeneratingTriage, setIsGeneratingTriage] = useState<boolean>(false);
  const [triageReport, setTriageReport] = useState<string>('');

  // State for Multi-Doctor Clinic Management
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [schedules, setSchedules] = useState<{ [doctorId: string]: DoctorSchedule }>({});
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [activeDoctorId, setActiveDoctorId] = useState<string | null>(null);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);

  // State for WhatsApp Integration
  const [whatsAppNumber, setWhatsAppNumber] = useState<string>('');
  const [whatsAppToken, setWhatsAppToken] = useState<string>('');

  // State for Post-Consultation Dispatch
  const [dispatchAppointment, setDispatchAppointment] = useState<Appointment | null>(null);
  const [departmentContacts, setDepartmentContacts] = useState<{ [key: string]: string }>({});

  // State for Automated Reminders
  const [reminderSettings, setReminderSettings] = useState<ReminderSettings>({ enabled: false, intervals: [24, 1] });
  
  // --- RBAC & Auth State ---
  const [roles, setRoles] = useState<Role[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // --- Central Patient Store ---
  const [patients, setPatients] = useState<PatientInfo[]>([]);

  const recordingControlsRef = useRef<RecordingControls | null>(null);
  const correctionControlsRef = useRef<RecordingControls | null>(null);
  const intakeRecordingControlsRef = useRef<RecordingControls | null>(null);
  
  const allContacts = useMemo(() => ({
    ...departmentContacts,
    pharmacy: pharmacyNumber,
    nursing: nursingStationNumber
  }), [departmentContacts, pharmacyNumber, nursingStationNumber]);
  
  const getActiveAiService = useCallback((): AIService | null => {
    try {
      const service = getAiService(aiProviderSettings);
      if (apiKeyMissing) setApiKeyMissing(false);
      return service;
    } catch (err) {
      if (err instanceof Error && err.message.includes("API_KEY")) {
        setApiKeyMissing(true);
      } else if (err instanceof Error) {
        setError(err.message);
      }
      return null;
    }
  }, [aiProviderSettings, apiKeyMissing]);

  // Load all settings from localStorage on initial render
  useEffect(() => {
    const loadSettings = () => {
        try {
            const isFirstRun = !localStorage.getItem('clinicRoles');
            if (isFirstRun) {
                const { roles: defaultRoles, users: defaultUsers } = getDefaultRolesAndAdmin();
                const rolesWithSets = defaultRoles.map(r => ({ ...r, permissions: new Set(r.permissions) }));
                setRoles(rolesWithSets);
                setUsers(defaultUsers);
                localStorage.setItem('clinicRoles', JSON.stringify(defaultRoles.map(r => ({ ...r, permissions: Array.from(r.permissions) }))));
                localStorage.setItem('clinicUsers', JSON.stringify(defaultUsers));
            } else {
                const savedRoles: any[] = JSON.parse(localStorage.getItem('clinicRoles') || '[]');
                setRoles(savedRoles.map(r => ({ ...r, permissions: new Set(r.permissions) })));
                
                const savedUsers = JSON.parse(localStorage.getItem('clinicUsers') || '[]');
                setUsers(savedUsers);
                
                const savedCurrentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
                setCurrentUser(savedCurrentUser);
            }

            setPharmacyNumber(localStorage.getItem('pharmacyWhatsAppNumber') || '');
            setNursingStationNumber(localStorage.getItem('nursingStationWhatsAppNumber') || '');
            setPatientNumber(localStorage.getItem('patientWhatsAppNumber') || '');
            setClinicName(localStorage.getItem('clinicName') || '');
            setClinicAddress(localStorage.getItem('clinicAddress') || '');
            setDateTimeFormat(localStorage.getItem('dateTimeFormat') || 'MMMM D, YYYY, hh:mm A');
            setWhatsAppNumber(localStorage.getItem('whatsAppNumber') || '');
            setWhatsAppToken(localStorage.getItem('whatsAppToken') || '');

            const savedAiSettings = localStorage.getItem('aiProviderSettings');
            if (savedAiSettings) setAiProviderSettings(JSON.parse(savedAiSettings));
            
            const savedDoctors = localStorage.getItem('clinicDoctors');
            if(savedDoctors) {
                const parsedDoctors: Doctor[] = JSON.parse(savedDoctors);
                const updatedDoctors = parsedDoctors.map(doc => ({
                    ...doc,
                    isAvailable: doc.isAvailable ?? true
                }));
                setDoctors(updatedDoctors);
            }
            const savedSchedules = localStorage.getItem('doctorSchedules');
            if (savedSchedules) setSchedules(JSON.parse(savedSchedules));
            const savedAppointments = localStorage.getItem('appointments');
            if (savedAppointments) setAppointments(JSON.parse(savedAppointments));
            
            const savedContacts = localStorage.getItem('departmentContacts');
            if (savedContacts) setDepartmentContacts(JSON.parse(savedContacts));

            const savedReminders = localStorage.getItem('reminderSettings');
            if (savedReminders) setReminderSettings(JSON.parse(savedReminders));

            const savedPatients = localStorage.getItem('clinicPatients');
            if (savedPatients) setPatients(JSON.parse(savedPatients));

            const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;
            const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            const initialTheme = savedTheme || (prefersDark ? 'dark' : 'light');
            setTheme(initialTheme);
        } catch (e) {
            console.error("Failed to parse settings from localStorage", e);
            setError("Could not load saved settings. They may be corrupted.");
        }
    };
    loadSettings();
  }, []);

  // Automated Reminder Logic
  useEffect(() => {
    const checkAndSendReminders = () => {
        if (!reminderSettings.enabled) return;
        
        const now = new Date();
        const appointmentsToUpdate: Appointment[] = [];

        appointments.forEach(app => {
            if (app.status !== 'booked') return;

            const appointmentTime = new Date(app.appointmentTime);
            if (appointmentTime <= now) return;

            let wasUpdated = false;

            reminderSettings.intervals.forEach(intervalHours => {
                const alreadySent = app.remindersSent?.[intervalHours];
                if (alreadySent) return;

                const reminderTime = new Date(appointmentTime.getTime() - intervalHours * 60 * 60 * 1000);
                
                if (now >= reminderTime) {
                    const patient = app.patientInfo;
                    const doctor = doctors.find(d => d.id === app.doctorId);

                    if (patient?.phone && doctor) {
                        const patientMessage = generatePatientReminderMessage(app, doctor.name, clinicName);
                        sendWhatsAppMessage(patient.phone, patientMessage, setError);
                    }

                    if (doctor?.phone) {
                        const doctorMessage = generateDoctorReminderMessage(app, doctor.name);
                        sendWhatsAppMessage(doctor.phone, doctorMessage, setError);
                    }

                    if (!app.remindersSent) app.remindersSent = {};
                    app.remindersSent[intervalHours] = true;
                    wasUpdated = true;
                }
            });

            if (wasUpdated) appointmentsToUpdate.push(app);
        });

        if (appointmentsToUpdate.length > 0) {
            const updatedAppointmentMap = new Map(appointmentsToUpdate.map(app => [app.id, app]));
            const newAppointments = appointments.map(app => updatedAppointmentMap.get(app.id) || app);
            handleSaveAppointments(newAppointments);
        }
    };

    const intervalId = setInterval(checkAndSendReminders, 60 * 1000);
    return () => clearInterval(intervalId);

  }, [appointments, doctors, reminderSettings, clinicName]);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(null), 8000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  const hasPermission = useCallback((permission: Permission): boolean => {
    if (!currentUser) return false;
    const userRole = roles.find(r => r.id === currentUser.roleId);
    return userRole?.permissions.has(permission) ?? false;
  }, [currentUser, roles]);
  
  const handleSaveConfiguration = (newDoctors: Doctor[], newSchedules: { [doctorId: string]: DoctorSchedule }) => {
    setDoctors(newDoctors);
    setSchedules(newSchedules);
    localStorage.setItem('clinicDoctors', JSON.stringify(newDoctors));
    localStorage.setItem('doctorSchedules', JSON.stringify(newSchedules));
  };
  
  const handleSaveAppointments = (newAppointments: Appointment[]) => {
      setAppointments(newAppointments);
      localStorage.setItem('appointments', JSON.stringify(newAppointments));
  };
  
  const handleSavePatients = (newPatients: PatientInfo[]) => {
      setPatients(newPatients);
      localStorage.setItem('clinicPatients', JSON.stringify(newPatients));
  };

  const handleSaveRbac = (newRoles: Role[], newUsers: User[]) => {
      setRoles(newRoles);
      setUsers(newUsers);
      localStorage.setItem('clinicRoles', JSON.stringify(newRoles.map(r => ({ ...r, permissions: Array.from(r.permissions) }))));
      localStorage.setItem('clinicUsers', JSON.stringify(newUsers));
      // check if current user was deleted
      if (currentUser && !newUsers.find(u => u.id === currentUser.id)) {
          setCurrentUser(newUsers[0] || null);
      }
  };

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem('currentUser', JSON.stringify(user));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('currentUser');
  };

  const handleUpdateAppointment = (updatedAppointment: Appointment) => {
    const updatedAppointments = appointments.map(app => 
        app.id === updatedAppointment.id ? updatedAppointment : app
    );
    handleSaveAppointments(updatedAppointments);
    setEditingAppointment(null);
  };
  
  const handleCancelAppointment = (appointmentId: string) => {
      if (window.confirm("Are you sure you want to cancel this appointment? This action cannot be undone.")) {
          const updatedAppointments = appointments.map(app => 
              app.id === appointmentId ? { ...app, status: 'cancelled' as AppointmentStatus } : app
          );
          handleSaveAppointments(updatedAppointments);
      }
  };

  const handleTranscriptionUpdate = useCallback((text: string) => setCurrentTranscription(text), []);
  const handleTurnComplete = useCallback((turn: Turn) => {
    if (turn.text.trim()) setTranscriptionTurns(prev => [...prev, turn]);
    setCurrentTranscription('');
  }, []);
  const handleCorrectionUpdate = useCallback((text: string) => setCurrentCorrectionText(text), []);
  const handleCorrectionTurnComplete = useCallback((turn: Turn) => {
    if (turn.text.trim()) {
      setCurrentCorrectionText(prev => `${prev} ${turn.text}`.trim());
    }
  }, []);

  const handleRecordingError = useCallback((errorMessage: string) => {
    setError(errorMessage);
    setRecordingStatus('idle');
    setCorrectionTarget(null);
    setIsProcessing(false);
    setIsGeneratingTriage(false);
    setIntakeRecordingStatus('idle');
    setIsProcessingIntake(false);
    recordingControlsRef.current?.stop();
    correctionControlsRef.current?.stop();
    intakeRecordingControlsRef.current?.stop();
    setActiveStream(null);
  }, []);
  
  const processResults = async (): Promise<{ summary: string; prescription: PrescriptionDetails; } | null> => {
    setIsProcessing(true);
    setError(null);

    let preamble = '';
    const patientInfoText = [ patientInfo.name && `- Name: ${patientInfo.name}`, patientInfo.age && `- Age: ${patientInfo.age}`, patientInfo.gender && `- Gender: ${patientInfo.gender}`, patientInfo.phone && `- Phone: ${patientInfo.phone}` ].filter(Boolean).join('\n');
    if (patientInfoText) preamble += `**PATIENT INFORMATION**\n${patientInfoText}\n\n`;

    if (medicalHistory) preamble += `**MEDICAL HISTORY**\n${medicalHistory}\n\n`;

    const vitalsText = [ vitals.bp && `- Blood Pressure: ${vitals.bp} mmHg`, vitals.pulse && `- Pulse: ${vitals.pulse} bpm`, vitals.spo2 && `- SpO2: ${vitals.spo2}%`, vitals.temp && `- Temperature: ${vitals.temp}°F`, vitals.weight && `- Weight: ${vitals.weight} Kgs`, vitals.glucose && `- Random Glucose: ${vitals.glucose} mg/dL` ].filter(Boolean).join('\n');
    if (triageReport) preamble += `**NURSE'S TRIAGE REPORT**\n\n${triageReport}\n\n`;

    let rawDataContent = '';
    if (vitalsText) rawDataContent += `**Vital Signs:**\n${vitalsText}\n\n`;
    if (preliminaryNotes) rawDataContent += `**Chief Complaint / Preliminary Notes:**\n${preliminaryNotes}\n\n`;
    if (rawDataContent) {
        const rawDataTitle = triageReport ? `**Original Intake Data**` : `**PRE-CONSULTATION REPORT**`;
        preamble += `${rawDataTitle}\n\n${rawDataContent}`;
    }

    if (triageReport || vitalsText || preliminaryNotes) preamble += '---\n\n';
    preamble += '**LIVE CONSULTATION TRANSCRIPT**\n\n';

    const fullTranscript = transcriptionTurns.map(t => `${t.speaker}: ${t.text}`).join('\n');
    const transcriptWithPreamble = preamble + fullTranscript;

    if (fullTranscript.trim().length === 0) {
      setError("No conversation was recorded. Cannot generate summary.");
      setIsProcessing(false);
      return null;
    }
    
    const aiService = getActiveAiService();
    if (!aiService) {
        setIsProcessing(false);
        return null;
    }

    try {
      const results = await aiService.processTranscript(transcriptWithPreamble, {
        englishTranscriptPromptTemplate: customPrompts.englishTranscriptPromptTemplate,
        summaryPromptTemplate: customPrompts.summaryPromptTemplate,
        prescriptionPromptTemplate: customPrompts.prescriptionPromptTemplate,
      });
      setEnglishTranscript(results.englishTranscript);
      setSummary(results.summary);
      setPrescriptionDetails(results.prescription);
      setDetectedLanguages(results.detectedLanguages);
      return { summary: results.summary, prescription: results.prescription };
    } catch (err) {
      console.error(err);
      setError(getFriendlyErrorMessage(err, 'generate results'));
      return null;
    } finally {
      setIsProcessing(false);
    }
  };

  const handleToggleRecording = async () => {
    if (recordingStatus === 'recording') {
      recordingControlsRef.current?.pause();
      setRecordingStatus('paused');
    } else if (recordingStatus === 'paused') {
      recordingControlsRef.current?.resume();
      setRecordingStatus('recording');
    } else if (recordingStatus === 'idle') {
      setError(null);
      setTranscriptionTurns([]);
      setCurrentTranscription('');
      setEnglishTranscript('');
      setSummary('');
      setPrescriptionDetails(null);
      setDetectedLanguages('');
      setSummaryFeedback(null);
      setPrescriptionFeedback({});
      
      const aiService = getActiveAiService();
      if (!aiService) return;

      try {
        const controls = await aiService.startLiveSession({
          onTranscriptionUpdate: handleTranscriptionUpdate,
          onTurnComplete: handleTurnComplete,
          onError: handleRecordingError,
          onStreamCreated: setActiveStream,
        }, customPrompts.liveSystemInstruction);
        recordingControlsRef.current = controls;
        setRecordingStatus('recording');
      } catch (err) {
        console.error('Failed to start recording session:', err);
        setError(getFriendlyErrorMessage(err, 'start recording'));
      }
    }
  };
  
  const handleFinalizeRecording = async () => {
    if (recordingStatus === 'recording' || recordingStatus === 'paused') {
      recordingControlsRef.current?.stop();
      recordingControlsRef.current = null;
      setActiveStream(null);
      setRecordingStatus('idle');
      
      const results = await processResults();

      if (activeAppointment && results) {
          const updatedAppointments = appointments.map(app =>
              app.id === activeAppointment.id
              ? { ...app, 
                  status: 'completed' as AppointmentStatus,
                  summary: results.summary,
                  prescriptionDetails: results.prescription,
                }
              : app
          );
          handleSaveAppointments(updatedAppointments);
      }
    }
  };

  const processFinalCorrection = useCallback(async () => {
    const correctionText = currentCorrectionText;
    if (!correctionTarget || !correctionText.trim() || !prescriptionDetails) {
        setCurrentCorrectionText('');
        setCorrectionTarget(null);
        return;
    }
    
    const originalContent = prescriptionDetails[correctionTarget];
    if (typeof originalContent !== 'string') {
        setCorrectionTarget(null);
        return;
    }

    correctionControlsRef.current?.stop();
    correctionControlsRef.current = null;

    const aiService = getActiveAiService();
    if (!aiService) return;

    setIsProcessingCorrection(true);
    try {
      const { correctedContent } = await aiService.getCorrectedPrescription({
        transcript: englishTranscript,
        originalContent: originalContent,
        sectionTitle: prescriptionSectionTitles[correctionTarget],
        correctionText: correctionText,
        promptTemplate: customPrompts.correctionPromptTemplate,
      });
      setPrescriptionDetails(prev => prev ? { ...prev, [correctionTarget]: correctedContent } : null);
    } catch (err) {
      console.error('Failed to correct content:', err);
      setError(getFriendlyErrorMessage(err, 'process correction'));
    } finally {
      setIsProcessingCorrection(false);
      setCurrentCorrectionText('');
      setCorrectionTarget(null);
    }
  }, [englishTranscript, prescriptionDetails, currentCorrectionText, customPrompts, getActiveAiService, correctionTarget]);

  const handleStartCorrection = (sectionKey: keyof PrescriptionDetails) => {
    if (correctionTarget === sectionKey) {
        correctionControlsRef.current?.stop();
        correctionControlsRef.current = null;
        setCurrentCorrectionText('');
        setCorrectionTarget(null);
    } else {
        if (correctionTarget) {
            correctionControlsRef.current?.stop();
            correctionControlsRef.current = null;
        }
        setCurrentCorrectionText('');
        setCorrectionTarget(sectionKey);
    }
  };
  
  const handleCorrectionAction = async () => {
    const isMicRecording = !!correctionControlsRef.current;
    
    if (isMicRecording) {
      // If mic is on, this button press means "Finalize"
      correctionControlsRef.current?.stop();
      correctionControlsRef.current = null;
      // The recorded text is already in `currentCorrectionText`. Now process it.
      await processFinalCorrection();
    } else {
      // Mic is off. Either starting mic or finalizing typed text.
      if (currentCorrectionText.trim()) {
        // User typed and clicked "Finalize"
        await processFinalCorrection();
      } else {
        // User clicked "Correct" to start recording.
        const aiService = getActiveAiService();
        if (!aiService || !correctionTarget) return;

        try {
          const controls = await aiService.startLiveSession({
            onTranscriptionUpdate: handleCorrectionUpdate,
            onTurnComplete: handleCorrectionTurnComplete,
            onError: handleRecordingError,
          }, "You are a medical scribe correcting a prescription. Transcribe the user's spoken correction accurately.");
          correctionControlsRef.current = controls;
        } catch (err) {
          console.error('Failed to start correction session:', err);
          setError(getFriendlyErrorMessage(err, 'start correction recording'));
          setCorrectionTarget(null);
        }
      }
    }
  };

  const handleReset = () => {
    setTranscriptionTurns([]);
    setCurrentTranscription('');
    setEnglishTranscript('');
    setSummary('');
    setPrescriptionDetails(null);
    setDetectedLanguages('');
    setSummaryFeedback(null);
    setPrescriptionFeedback({});
    setCorrectionTarget(null);
    if(recordingControlsRef.current) {
      recordingControlsRef.current.stop();
      recordingControlsRef.current = null;
    }
    if (intakeRecordingControlsRef.current) {
        intakeRecordingControlsRef.current.stop();
        intakeRecordingControlsRef.current = null;
    }
    setRecordingStatus('idle');
    setIntakeRecordingStatus('idle');
    setActiveStream(null);
    setPatientInfo({ name: '', age: '', gender: '', phone: '' });
    setVitals({ bp: '', pulse: '', spo2: '', temp: '', weight: '', glucose: '' });
    setPreliminaryNotes('');
    setMedicalHistory('');
    setIntakeTranscriptionTurns([]);
    setCurrentIntakeTranscription('');
    setTriageReport('');
    setActiveAppointment(null);
  };
  
  // --- Intake & Triage Handlers ---
  const handleToggleIntakeRecording = async () => {
    if (intakeRecordingStatus === 'recording' || intakeRecordingStatus === 'paused') {
      intakeRecordingControlsRef.current?.stop();
      intakeRecordingControlsRef.current = null;
      setIntakeRecordingStatus('idle');
      
      const fullTranscript = [...intakeTranscriptionTurns, { speaker: 'Current', text: currentIntakeTranscription }].map(t => `${t.speaker}: ${t.text}`).join('\n');
      if (!fullTranscript.trim()) return;
      
      const aiService = getActiveAiService();
      if (!aiService) return;
      
      setIsProcessingIntake(true);
      try {
        const { patientInfo: extractedPatientInfo, vitals: extractedVitals, preliminaryNotes: extractedNotes } = await aiService.extractIntakeData(fullTranscript, customPrompts.intakeDataExtractionPromptTemplate);
        
        setPatientInfo(prev => ({ ...prev, ...Object.fromEntries(Object.entries(extractedPatientInfo).filter(([, v]) => v && v.toString().trim())) }));
        setVitals(prev => ({ ...prev, ...Object.fromEntries(Object.entries(extractedVitals).filter(([, v]) => v && v.toString().trim())) }));
        setPreliminaryNotes(prev => {
            const trimmedNotes = (extractedNotes || '').trim();
            if (!trimmedNotes) return prev;
            return prev ? `${prev}\n${trimmedNotes}` : trimmedNotes;
        });

      } catch (err) {
        setError(getFriendlyErrorMessage(err, 'extract data from intake'));
      } finally {
        setIsProcessingIntake(false);
      }
    } else {
      setIntakeTranscriptionTurns([]);
      setCurrentIntakeTranscription('');
      const aiService = getActiveAiService();
      if (!aiService) return;
      try {
        const controls = await aiService.startLiveSession({
          onTranscriptionUpdate: (text) => setCurrentIntakeTranscription(text),
          onTurnComplete: (turn) => setIntakeTranscriptionTurns(prev => [...prev, turn]),
          onError: handleRecordingError,
        }, "You are a nurse performing a patient intake. Your task is to listen to the conversation, which may be in multiple languages, and you MUST translate and transcribe it into English. Pay close attention to patient demographics (name, age, gender), vital signs, and the chief complaint.");
        intakeRecordingControlsRef.current = controls;
        setIntakeRecordingStatus('recording');
      } catch (err) {
        console.error('Failed to start intake recording session:', err);
        setError(getFriendlyErrorMessage(err, 'start intake recording'));
      }
    }
  };
  
  const handleGenerateTriageReport = async () => {
      const aiService = getActiveAiService();
      if (!aiService) return;
      
      setIsGeneratingTriage(true);
      try {
          const { triageReport } = await aiService.generateTriageReport(vitals, preliminaryNotes, customPrompts.nurseTriageReportPromptTemplate);
          setTriageReport(triageReport);
          setConsultationState('triage-review');
      } catch(err) {
          setError(getFriendlyErrorMessage(err, 'generate triage report'));
      } finally {
          setIsGeneratingTriage(false);
      }
  };

  const handleFinalizeIntake = () => {
      if (activeAppointment && patientInfo.name && patientInfo.phone) {
          const { finalPatientInfo, updatedPatientList } = findOrCreatePatient(patientInfo, patients);
          if (updatedPatientList) {
              handleSavePatients(updatedPatientList);
          }

          const updatedAppointments = appointments.map(app =>
              app.id === activeAppointment.id
              ? { ...app, 
                  status: 'waiting-for-doctor' as AppointmentStatus,
                  patientInfo: finalPatientInfo,
                  vitals,
                  preliminaryNotes,
                  medicalHistory,
                  triageReport
                }
              : app
          );
          handleSaveAppointments(updatedAppointments);
      }
      setConsultationState('dashboard');
  };

  const handleStartNurseIntake = (appointment: Appointment) => {
    handleReset();
    setActiveAppointment(appointment);
    setPatientInfo(appointment.patientInfo || { name: appointment.patientName, age: '', gender: '', phone: '' });
    setVitals(appointment.vitals || { bp: '', pulse: '', spo2: '', temp: '', weight: '', glucose: '' });
    setPreliminaryNotes(appointment.preliminaryNotes || '');
    setMedicalHistory(appointment.medicalHistory || '');
    setTriageReport(appointment.triageReport || '');
    setConsultationState('nurse-intake');
  };
  
  const handleEditIntake = (appointment: Appointment) => {
    handleReset();
    setActiveAppointment(appointment);
    setPatientInfo(appointment.patientInfo || { name: appointment.patientName, age: '', gender: '', phone: '' });
    setVitals(appointment.vitals || { bp: '', pulse: '', spo2: '', temp: '', weight: '', glucose: '' });
    setPreliminaryNotes(appointment.preliminaryNotes || '');
    setMedicalHistory(appointment.medicalHistory || '');
    setTriageReport(appointment.triageReport || '');
    setConsultationState('nurse-intake');
  };

  const handleStartConsultation = (appointment: Appointment) => {
    handleReset();
    setActiveAppointment(appointment);
    setPatientInfo(appointment.patientInfo || { name: appointment.patientName, age: '', gender: '', phone: '' });
    setVitals(appointment.vitals || { bp: '', pulse: '', spo2: '', temp: '', weight: '', glucose: '' });
    setPreliminaryNotes(appointment.preliminaryNotes || '');
    setMedicalHistory(appointment.medicalHistory || '');
    setTriageReport(appointment.triageReport || '');
    if (appointment.summary) setSummary(appointment.summary);
    if (appointment.prescriptionDetails) setPrescriptionDetails(appointment.prescriptionDetails);

    setConsultationState('doctor-consultation');
  };

  const handleStartDispatch = (appointment: Appointment) => {
    setDispatchAppointment(appointment);
    setConsultationState('dispatch-orders');
  };
  
  const handleMarkAsDispatched = (appointmentId: string, sectionKey: keyof PrescriptionDetails) => {
      const updatedAppointments = appointments.map(app => {
          if (app.id === appointmentId) {
              return {
                  ...app,
                  dispatchStatus: {
                      ...(app.dispatchStatus || {}),
                      [sectionKey]: true
                  }
              }
          }
          return app;
      });
      handleSaveAppointments(updatedAppointments);
      
      if(dispatchAppointment?.id === appointmentId) {
          setDispatchAppointment(prev => prev ? ({
              ...prev,
              dispatchStatus: {
                  ...(prev.dispatchStatus || {}),
                  [sectionKey]: true
              }
          }) : null);
      }
  };

  const generateCombinedReport = () => {
    let report = '# Clinical Consultation Report\n\n';
    if (englishTranscript) { report += `## Final English Transcript\n---\n${englishTranscript}\n\n`; }
    if (summary) { report += `## Consultation Summary\n---\n${summary}\n\n`; }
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

  // --- General App Handlers ---
  const handleNewConsultation = () => {
    handleReset();
    setConsultationState('dashboard');
  };

  const handleShare = (target: 'pharmacy' | 'nursing' | 'patient') => {
    setShareTarget(target);
    setIsShareModalOpen(true);
  };
  
  const handleSendShare = (number: string, saveAsDefault: boolean) => {
      let message = '';
      if (shareTarget === 'pharmacy') {
        const medDetails = prescriptionDetails?.medicationPrescription || 'No medication prescribed.';
        message = `*Medication Prescription for ${patientInfo.name || 'Patient'}*\n\n${medDetails}`;
        if (saveAsDefault) { setPharmacyNumber(number); localStorage.setItem('pharmacyWhatsAppNumber', number); }
      } else if (shareTarget === 'nursing') {
        const nonMedOrders = [ prescriptionDetails?.injections, prescriptionDetails?.therapeuticServices, prescriptionDetails?.laboratoryServices, prescriptionDetails?.minorProcedures ].filter(v => v && v !== 'Not mentioned.').join('\n\n');
        message = `*Nursing Orders for ${patientInfo.name || 'Patient'}*\n\n${nonMedOrders || 'No specific nursing orders.'}`;
        if (saveAsDefault) { setNursingStationNumber(number); localStorage.setItem('nursingStationWhatsAppNumber', number); }
      } else {
        message = `*Summary of your consultation*\n\n${summary}`;
        if (saveAsDefault) { setPatientNumber(number); localStorage.setItem('patientWhatsAppNumber', number); }
      }
      sendWhatsAppMessage(number, message, setError);
      setIsShareModalOpen(false);
  };

  const handleSaveSettings = (
      newPharmacyNumber: string, newNursingStationNumber: string, newPatientNumber: string, newClinicName: string, newClinicAddress: string, newDateTimeFormat: string,
      newAiSettings: AIProviderSettings, newWhatsAppNumber: string, newWhatsAppToken: string, newDepartmentContacts: { [key: string]: string }, newReminderSettings: ReminderSettings
  ) => {
      setPharmacyNumber(newPharmacyNumber); localStorage.setItem('pharmacyWhatsAppNumber', newPharmacyNumber);
      setNursingStationNumber(newNursingStationNumber); localStorage.setItem('nursingStationWhatsAppNumber', newNursingStationNumber);
      setPatientNumber(newPatientNumber); localStorage.setItem('patientWhatsAppNumber', newPatientNumber);
      setClinicName(newClinicName); localStorage.setItem('clinicName', newClinicName);
      setClinicAddress(newClinicAddress); localStorage.setItem('clinicAddress', newClinicAddress);
      setDateTimeFormat(newDateTimeFormat); localStorage.setItem('dateTimeFormat', newDateTimeFormat);
      setAiProviderSettings(newAiSettings); localStorage.setItem('aiProviderSettings', JSON.stringify(newAiSettings));
      setWhatsAppNumber(newWhatsAppNumber); localStorage.setItem('whatsAppNumber', newWhatsAppNumber);
      setWhatsAppToken(newWhatsAppToken); localStorage.setItem('whatsAppToken', newWhatsAppToken);
      setDepartmentContacts(newDepartmentContacts); localStorage.setItem('departmentContacts', JSON.stringify(newDepartmentContacts));
      setReminderSettings(newReminderSettings); localStorage.setItem('reminderSettings', JSON.stringify(newReminderSettings));
      setIsSettingsOpen(false);
  };
  
  const handleModeChange = (mode: AppMode) => {
      if (mode === 'clinic-admin' && !currentUser) { return; }
      setAppMode(mode);
  };

  const handleLoginAttempt = (name: string, pass: string): User | null => {
      const user = users.find(u => u.name.toLowerCase() === name.toLowerCase() && u.password === pass);
      if (user) {
          handleLogin(user);
          return user;
      }
      return null;
  };

  const handleCheckUserExists = (name: string): boolean => {
    return users.some(u => u.name.toLowerCase() === name.toLowerCase());
  };

  // --- Render Logic ---
  if (apiKeyMissing) return <ApiKeyErrorDisplay />;

  if (appMode === 'patient-booking') {
      return (
          <div className="min-h-screen font-sans">
              <Header onSettingsClick={() => setIsSettingsOpen(true)} appMode={appMode} onModeChange={handleModeChange} onLogout={handleLogout} currentUser={currentUser} />
              <main className="container mx-auto p-4 md:p-8">
                <PatientBookingScreen aiService={getActiveAiService()!} schedules={schedules} appointments={appointments} doctors={doctors} onAppointmentsChange={handleSaveAppointments} prompts={customPrompts} onError={setError} patients={patients} onPatientsChange={handleSavePatients} />
              </main>
          </div>
      );
  }

  if (!currentUser) {
      return <LoginScreen onLogin={handleLoginAttempt} onCheckUserExists={handleCheckUserExists} />;
  }

  const renderContent = () => {
    switch (consultationState) {
        case 'dashboard':
            return <AppointmentsDashboard appointments={appointments} doctors={doctors} activeDoctorId={activeDoctorId} onActiveDoctorChange={setActiveDoctorId} onStartIntake={handleStartNurseIntake} onManageClinic={() => setConsultationState('config')} onManageUsers={() => setConsultationState('rbac')} aiService={getActiveAiService()!} prompts={customPrompts} schedules={schedules} onAppointmentsChange={handleSaveAppointments} onError={setError} currentUser={currentUser} roles={roles} hasPermission={hasPermission} onStartConsultation={handleStartConsultation} onStartDispatch={handleStartDispatch} onEditAppointment={setEditingAppointment} onCancelAppointment={handleCancelAppointment} onEditIntake={handleEditIntake} patients={patients} onPatientsChange={handleSavePatients} />;
        case 'config':
            return hasPermission('manageClinicConfig') ? <ClinicConfigScreen doctors={doctors} schedules={schedules} onSave={handleSaveConfiguration} onBack={() => setConsultationState('dashboard')} /> : <AccessDenied onBack={() => setConsultationState('dashboard')} />;
        case 'rbac':
            return hasPermission('manageUsersAndRoles') ? <RBACScreen users={users} roles={roles} onSave={handleSaveRbac} onBack={() => setConsultationState('dashboard')} /> : <AccessDenied onBack={() => setConsultationState('dashboard')} />;
        case 'nurse-intake':
            return hasPermission('performIntake') ? <PreConsultationScreen patientInfo={patientInfo} onPatientInfoChange={setPatientInfo} vitals={vitals} onVitalsChange={setVitals} preliminaryNotes={preliminaryNotes} onPreliminaryNotesChange={setPreliminaryNotes} medicalHistory={medicalHistory} onMedicalHistoryChange={setMedicalHistory} onGenerateTriageReport={handleGenerateTriageReport} isGeneratingTriage={isGeneratingTriage} intakeRecordingStatus={intakeRecordingStatus} onToggleIntakeRecording={handleToggleIntakeRecording} isProcessingIntake={isProcessingIntake} intakeTranscriptionTurns={intakeTranscriptionTurns} currentIntakeTranscription={currentIntakeTranscription} doctorName={doctors.find(d => d.id === activeAppointment?.doctorId)?.name || 'N/A'} onBack={() => setConsultationState('dashboard')} /> : <AccessDenied onBack={() => setConsultationState('dashboard')} />;
        case 'triage-review':
             return hasPermission('performIntake') ? <TriageReviewScreen patientInfo={patientInfo} vitals={vitals} preliminaryNotes={preliminaryNotes} triageReport={triageReport} onFinalizeIntake={handleFinalizeIntake} doctorName={doctors.find(d => d.id === activeAppointment?.doctorId)?.name || 'N/A'} onBack={() => setConsultationState('nurse-intake')} /> : <AccessDenied onBack={() => setConsultationState('dashboard')} />;
        case 'doctor-consultation':
            if (!hasPermission('startConsultation')) return <AccessDenied onBack={() => setConsultationState('dashboard')} />;
            return (
                <div className="max-w-4xl mx-auto bg-white dark:bg-slate-800 rounded-2xl shadow-lg p-6 md:p-8 space-y-8 animate-fade-in">
                    <div className="flex justify-between items-center">
                        <h2 className="text-xl md:text-2xl font-bold text-slate-700 dark:text-slate-300">
                            Doctor Consultation
                        </h2>
                        <button 
                            onClick={() => setConsultationState('dashboard')}
                            className="flex items-center gap-2 text-sm bg-slate-200 text-slate-700 font-semibold py-2 px-4 rounded-lg hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600 transition-colors"
                        >
                            <ArrowLeftIcon className="w-4 h-4" />
                            Back to Dashboard
                        </button>
                    </div>

                    <PreConsultationSummary
                        patientInfo={patientInfo}
                        vitals={vitals}
                        preliminaryNotes={preliminaryNotes}
                        medicalHistory={medicalHistory}
                        triageReport={triageReport}
                        appointmentTime={activeAppointment?.appointmentTime || ''}
                    />

                    <div className="flex justify-center items-center py-4 gap-4">
                        <RecordButton status={recordingStatus} onClick={handleToggleRecording} disabled={!!correctionTarget} />
                        {(recordingStatus === 'recording' || recordingStatus === 'paused') && (
                            <Tooltip text="End recording and generate summary.">
                            <button onClick={handleFinalizeRecording} className="bg-slate-600 text-white font-semibold h-16 py-2 px-8 rounded-full shadow-lg hover:bg-slate-700 transition-colors transform hover:scale-105" aria-label="Finalize Recording">
                                Finalize
                            </button>
                            </Tooltip>
                        )}
                    </div>

                    {activeStream && <AudioVisualizer stream={activeStream} />}
                    <TranscriptionDisplay turns={transcriptionTurns} currentTranscription={currentTranscription} isRecording={recordingStatus === 'recording'} />

                    <ResultsDisplay
                        englishTranscript={englishTranscript}
                        summary={summary}
                        prescriptionDetails={prescriptionDetails}
                        detectedLanguages={detectedLanguages}
                        isLoading={isProcessing}
                        correctionTarget={correctionTarget}
                        isMicRecordingForCorrection={!!correctionControlsRef.current}
                        isProcessingCorrection={isProcessingCorrection}
                        currentCorrectionText={currentCorrectionText}
                        onCorrectionTextChange={setCurrentCorrectionText}
                        onStartCorrection={handleStartCorrection}
                        onCorrectionAction={handleCorrectionAction}
                        summaryFeedback={summaryFeedback}
                        onSummaryFeedback={(feedback) => setSummaryFeedback(prev => prev === feedback ? null : feedback)}
                        prescriptionFeedback={prescriptionFeedback}
                        onPrescriptionFeedback={(key, feedback) => setPrescriptionFeedback(prev => ({ ...prev, [key]: prev[key] === feedback ? undefined : feedback }))}
                        onShare={handleShare}
                        onNewConsultation={handleNewConsultation}
                        doctorName={doctors.find(d => d.id === activeAppointment?.doctorId)?.name || 'Current Doctor'}
                        clinicName={clinicName}
                        clinicAddress={clinicAddress}
                        dateTimeFormat={dateTimeFormat}
                        aiService={getActiveAiService()}
                    />
                     <CustomPrompts prompts={customPrompts} onPromptsChange={setCustomPrompts} disabled={recordingStatus !== 'idle'} />
                </div>
            );
        case 'dispatch-orders':
            if (!dispatchAppointment || !hasPermission('dispatchOrders')) return <AccessDenied onBack={() => setConsultationState('dashboard')} />;
            return <DispatchScreen appointment={dispatchAppointment} doctorName={doctors.find(d => d.id === dispatchAppointment.doctorId)?.name || 'N/A'} departmentContacts={allContacts} onBack={() => setConsultationState('dashboard')} onError={setError} onMarkAsDispatched={handleMarkAsDispatched} clinicName={clinicName} />;
        default:
            return <div>Unknown state</div>;
    }
  };


  return (
    <div className="min-h-screen font-sans">
      <Header onSettingsClick={() => setIsSettingsOpen(true)} appMode={appMode} onModeChange={handleModeChange} onLogout={handleLogout} currentUser={currentUser} />

      <main className="container mx-auto p-4 md:p-8">
        {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
        {renderContent()}
      </main>

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSave={handleSaveSettings}
        initialPharmacyNumber={pharmacyNumber}
        initialNursingStationNumber={nursingStationNumber}
        initialPatientNumber={patientNumber}
        initialClinicName={clinicName}
        initialClinicAddress={clinicAddress}
        initialDateTimeFormat={dateTimeFormat}
        initialAiSettings={aiProviderSettings}
        currentTheme={theme}
        onThemeChange={setTheme}
        initialWhatsAppNumber={whatsAppNumber}
        initialWhatsAppToken={whatsAppToken}
        initialDepartmentContacts={departmentContacts}
        initialReminderSettings={reminderSettings}
      />
      <ShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        onSend={handleSendShare}
        target={shareTarget!}
        initialNumber={
            shareTarget === 'pharmacy' ? pharmacyNumber :
            shareTarget === 'nursing' ? nursingStationNumber :
            patientNumber
        }
      />
      {editingAppointment && <EditAppointmentModal isOpen={!!editingAppointment} onClose={() => setEditingAppointment(null)} onSave={handleUpdateAppointment} appointmentToEdit={editingAppointment} doctors={doctors} />}
    </div>
  );
};