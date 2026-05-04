import React, { useState, useMemo, useEffect } from 'react';
import type { Appointment, Doctor, DoctorSchedule, Role, User, Permission, PatientInfo } from '../types';
import { WhatsAppSimulatorModal } from './WhatsAppSimulatorModal';
import type { AIService } from '../services/aiService';
import type { Prompts } from '../prompts/defaultPrompts';
import { statusDisplayInfo } from '../utils/styleUtils';
import { TimelineView } from './TimelineView';
import { Pagination } from './Pagination';
import { CalendarIcon, EditIcon, SearchIcon, ShieldIcon, TrashIcon, UserGroupIcon, WhatsAppIcon, CalendarPlusIcon } from '../constants/icons';
import { Tooltip } from './Tooltip';
import { NewAppointmentModal } from './NewAppointmentModal';


interface AppointmentsDashboardProps {
  appointments: Appointment[];
  doctors: Doctor[];
  activeDoctorId: string | null;
  onActiveDoctorChange: (doctorId: string | null) => void;
  onStartIntake: (appointment: Appointment) => void;
  onManageClinic: () => void;
  onManageUsers: () => void;
  aiService: AIService;
  prompts: Prompts;
  schedules: { [doctorId: string]: DoctorSchedule };
  onAppointmentsChange: (appointments: Appointment[]) => void;
  onError: (message: string) => void;
  currentUser: User | null;
  roles: Role[];
  hasPermission: (permission: Permission) => boolean;
  onStartConsultation: (appointment: Appointment) => void;
  onStartDispatch: (appointment: Appointment) => void;
  onEditAppointment: (appointment: Appointment) => void;
  onCancelAppointment: (appointmentId: string) => void;
  onEditIntake: (appointment: Appointment) => void;
  patients: PatientInfo[];
  onPatientsChange: (patients: PatientInfo[]) => void;
}

const StatusBadge: React.FC<{ status: Appointment['status'] }> = ({ status }) => (
  <span className={`px-2 py-1 text-xs font-semibold rounded-full ${statusDisplayInfo[status].badgeClasses}`}>
    {statusDisplayInfo[status].text}
  </span>
);

const DoctorsOnDuty: React.FC<{ doctors: Doctor[], schedules: { [doctorId: string]: DoctorSchedule } }> = ({ doctors, schedules }) => {
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });

    const onDuty = doctors.filter(doctor => {
        const doctorSchedule = schedules[doctor.id];
        return doctor.isAvailable && doctorSchedule && doctorSchedule[today] && doctorSchedule[today].length > 0;
    });

    return (
        <div className="mb-6 p-4 bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-700 rounded-lg">
            <h4 className="font-semibold text-slate-700 dark:text-slate-300 mb-2">Doctors on Duty Today ({today})</h4>
            {onDuty.length > 0 ? (
                <ul className="flex flex-wrap gap-x-4 gap-y-2">
                    {onDuty.map(doc => (
                        <li key={doc.id} className="flex items-center text-sm text-slate-600 dark:text-slate-300 bg-slate-200 dark:bg-slate-700 px-3 py-1 rounded-full">
                            <span className="w-2.5 h-2.5 mr-2 bg-green-500 rounded-full" aria-label="On Duty"></span>
                            <div>
                                {doc.name}
                                <span className="text-xs text-slate-500 dark:text-slate-400 ml-1.5">({doc.specialty})</span>
                            </div>
                        </li>
                    ))}
                </ul>
            ) : (
                 <p className="text-sm text-slate-500 dark:text-slate-400">No doctors are scheduled to be on duty today.</p>
            )}
        </div>
    );
};

const DoctorSelection: React.FC<{
    doctors: Doctor[];
    activeDoctorId: string | null;
    onSelectDoctor: (id: string | null) => void;
}> = ({ doctors, activeDoctorId, onSelectDoctor }) => {
    return (
        <div>
            <label htmlFor="doctor-select" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Filter by Doctor
            </label>
            <select
                id="doctor-select"
                value={activeDoctorId || ''}
                onChange={e => onSelectDoctor(e.target.value || null)}
                className="mt-1 block w-full max-w-xs pl-3 pr-10 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            >
                <option value="">All Doctors</option>
                {doctors.filter(d => d.isAvailable).map(doc => (
                    <option key={doc.id} value={doc.id}>
                        {doc.name} - {doc.specialty}
                    </option>
                ))}
            </select>
        </div>
    );
};


export const AppointmentsDashboard: React.FC<AppointmentsDashboardProps> = ({ appointments, doctors, activeDoctorId, onActiveDoctorChange, onStartIntake, onManageClinic, onManageUsers, aiService, prompts, schedules, onAppointmentsChange, onError, currentUser, roles, hasPermission, onStartConsultation, onStartDispatch, onEditAppointment, onCancelAppointment, onEditIntake, patients, onPatientsChange }) => {
  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);
  const [isNewAppointmentModalOpen, setIsNewAppointmentModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'timeline'>('list');
  const [timeFrame, setTimeFrame] = useState<'today' | 'past'>('today');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  const currentUserRole = useMemo(() => roles.find(r => r.id === currentUser?.roleId), [currentUser, roles]);

  useEffect(() => {
    if (currentUserRole?.name === 'Doctor' && currentUser) {
        const matchedDoctor = doctors.find(d => d.name === currentUser.name);
        if (matchedDoctor) {
            onActiveDoctorChange(matchedDoctor.id);
        } else {
            // If no doctor profile matches user name, clear selection to avoid confusion
            onActiveDoctorChange(null);
        }
    }
  }, [currentUser, currentUserRole, doctors, onActiveDoctorChange]);

  useEffect(() => {
    setCurrentPage(1);
  }, [timeFrame, activeDoctorId, currentUser, searchTerm]);
  
  useEffect(() => {
    if (timeFrame === 'past' && viewMode === 'timeline') setViewMode('list');
  }, [timeFrame, viewMode]);

  const getDoctorName = (doctorId: string) => doctors.find(d => d.id === doctorId)?.name || 'Unknown Doctor';

  const filteredAppointments = useMemo(() => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const baseAppointments = timeFrame === 'today'
      ? appointments.filter(a => new Date(a.appointmentTime) >= todayStart)
      : appointments.filter(a => new Date(a.appointmentTime) < todayStart && (a.status === 'completed' || a.status === 'cancelled'));

    baseAppointments.sort((a, b) => {
        const timeA = new Date(a.appointmentTime).getTime();
        const timeB = new Date(b.appointmentTime).getTime();
        return timeFrame === 'today' ? timeA - timeB : timeB - timeA;
    });

    const doctorFiltered = activeDoctorId
        ? baseAppointments.filter(app => app.doctorId === activeDoctorId)
        : baseAppointments;

    const roleFiltered = doctorFiltered.filter(app => {
        if (!currentUserRole) return false;
        if (['Nurse', 'Doctor'].includes(currentUserRole.name) && app.status === 'cancelled') {
            return false;
        }

        if (timeFrame === 'past') {
            if (currentUserRole.name === 'Doctor') return app.doctorId === activeDoctorId;
            return true;
        }
        
        switch (currentUserRole.name) {
            case 'Nurse':
                return ['booked', 'intake', 'waiting-for-doctor', 'completed'].includes(app.status);
            case 'Doctor':
                return ['waiting-for-doctor', 'in-consultation'].includes(app.status);
            case 'Receptionist':
            case 'Admin':
            default:
                return true;
        }
    });

    if (!searchTerm.trim()) return roleFiltered;

    const lowercasedSearchTerm = searchTerm.toLowerCase();
    return roleFiltered.filter(app => 
        app.patientName.toLowerCase().includes(lowercasedSearchTerm) ||
        getDoctorName(app.doctorId).toLowerCase().includes(lowercasedSearchTerm) ||
        (app.reasonForVisit || '').toLowerCase().includes(lowercasedSearchTerm) ||
        (app.patientInfo?.phone || '').toLowerCase().includes(lowercasedSearchTerm)
    );
  }, [timeFrame, appointments, currentUserRole, activeDoctorId, searchTerm, doctors]);
  
  const totalPages = Math.ceil(filteredAppointments.length / ITEMS_PER_PAGE);
  const paginatedAppointments = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredAppointments.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredAppointments, currentPage]);

  const handleSaveNewAppointment = (newAppointment: Appointment) => {
      onAppointmentsChange([...appointments, newAppointment]);
      setIsNewAppointmentModalOpen(false);
  };

  const getActionForAppointment = (appointment: Appointment) => {
    if (timeFrame === 'past' || appointment.status === 'cancelled') return null;
    
    if (appointment.status === 'completed' && hasPermission('dispatchOrders')) {
        return <button onClick={() => onStartDispatch(appointment)} className="bg-purple-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-purple-700 transition-colors shadow-md text-sm">View & Dispatch</button>;
    }
    
    if (appointment.status === 'booked' && hasPermission('performIntake')) {
        return <button onClick={() => onStartIntake(appointment)} className="bg-blue-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors shadow-md text-sm">Start Intake</button>;
    }
    
    if (appointment.status === 'waiting-for-doctor' && hasPermission('startConsultation') && appointment.doctorId === activeDoctorId) {
        return <button onClick={() => onStartConsultation(appointment)} className="bg-green-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-green-700 transition-colors shadow-md text-sm">Start Consultation</button>;
    }
    
    if (appointment.status === 'in-consultation' && hasPermission('startConsultation') && appointment.doctorId === activeDoctorId) {
        return <button onClick={() => onStartConsultation(appointment)} className="bg-purple-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-purple-700 transition-colors shadow-md text-sm">Resume Consultation</button>;
    }
    return null;
  };
  
  const getEmptyStateMessage = () => {
    if (searchTerm.trim() && filteredAppointments.length === 0) return `No appointments found for "${searchTerm}".`;
    if (timeFrame === 'past') return currentUserRole?.name === 'Doctor' && !activeDoctorId ? "No doctor profile found for your user." : "No past completed or cancelled appointments found.";
    
    const todaysAppointments = appointments.some(a => new Date(a.appointmentTime).getTime() >= new Date().setHours(0,0,0,0));
    if (!todaysAppointments && appointments.filter(a => a.status === 'completed').length === 0) {
      return currentUserRole?.name === 'Receptionist' ? "Use 'New Appointment' or 'Process WhatsApp Booking' to create a booking." : "There are no appointments scheduled for today.";
    }
    
    switch (currentUserRole?.name) {
      case 'Nurse': return 'No patients are waiting for intake or have completed consultations.';
      case 'Doctor':
        if (!activeDoctorId) return 'Could not find a doctor profile matching your user name. Please check the clinic configuration.';
        return 'There are no patients waiting for you or currently in a consultation.';
      default: return 'All appointment workflows for today are complete.';
    }
  };

  const getDashboardTitle = () => {
    const activeDoctor = doctors.find(d => d.id === activeDoctorId);
    if (currentUserRole?.name === 'Doctor') {
        return activeDoctor ? `${activeDoctor.name}'s Patient Queue` : "Your Patient Queue";
    }
    if (activeDoctor) {
        return `Viewing Queue for ${activeDoctor.name}`;
    }
    return "Appointments Dashboard";
  };


  return (
    <>
      <WhatsAppSimulatorModal isOpen={isSimulatorOpen} onClose={() => setIsSimulatorOpen(false)} aiService={aiService} prompts={prompts} schedules={schedules} appointments={appointments} doctors={doctors} onAppointmentsChange={onAppointmentsChange} onError={onError} patients={patients} onPatientsChange={onPatientsChange} />
      <NewAppointmentModal isOpen={isNewAppointmentModalOpen} onClose={() => setIsNewAppointmentModalOpen(false)} onSave={handleSaveNewAppointment} doctors={doctors} patients={patients} onPatientsChange={onPatientsChange} />

      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-lg p-6 md:p-8 space-y-8">
        <div className="flex flex-wrap justify-between items-start gap-4">
          <div>
              <h2 className="text-xl md:text-2xl font-bold text-slate-700 dark:text-slate-300 flex items-center">
                  <UserGroupIcon className="w-7 h-7 mr-3 text-blue-600 dark:text-blue-400" />
                  {getDashboardTitle()}
              </h2>
              <p className="text-slate-500 dark:text-slate-400">
                  Viewing as: <span className="font-semibold">{currentUserRole?.name || '...'}</span>
              </p>
          </div>
          <div className="flex w-full flex-col gap-4 sm:w-auto sm:flex-row sm:items-center">
            {hasPermission('manageAppointments') && <button onClick={() => setIsNewAppointmentModalOpen(true)} className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 py-2 px-4 font-semibold text-white transition-colors hover:bg-blue-700 shadow-md"><CalendarPlusIcon className="w-5 h-5"/>New Appointment</button>}
            {hasPermission('manageAppointments') && <button onClick={() => setIsSimulatorOpen(true)} className="flex items-center justify-center gap-2 rounded-lg bg-green-100 py-2 px-4 font-semibold text-green-800 transition-colors hover:bg-green-200 dark:bg-green-900/50 dark:text-green-300 dark:hover:bg-green-900"><WhatsAppIcon className="w-5 h-5"/>Process WhatsApp Booking</button>}
            {hasPermission('manageClinicConfig') && <button onClick={onManageClinic} className="flex items-center justify-center gap-2 rounded-lg bg-slate-200 py-2 px-4 font-semibold text-slate-700 transition-colors hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"><CalendarIcon className="w-5 h-5"/>Manage Clinic</button>}
            {hasPermission('manageUsersAndRoles') && <button onClick={onManageUsers} className="flex items-center justify-center gap-2 rounded-lg bg-slate-200 py-2 px-4 font-semibold text-slate-700 transition-colors hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"><ShieldIcon className="w-5 h-5"/>Manage Users</button>}
          </div>
        </div>
        
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-700">
            <div className="relative flex-grow max-w-lg">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3"><SearchIcon className="h-5 w-5 text-slate-400 dark:text-slate-500" /></div>
                <input type="text" placeholder="Search by patient name, phone, doctor, or reason..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="block w-full rounded-md border-0 bg-slate-100 dark:bg-slate-900/40 py-2 pl-10 pr-3 text-slate-900 dark:text-slate-200 ring-1 ring-inset ring-slate-200 dark:ring-slate-700 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:ring-2 focus:ring-inset focus:ring-blue-500 sm:text-sm" />
            </div>
            <div className="flex items-center gap-4">
                <div className="bg-slate-200 dark:bg-slate-700 p-1 rounded-lg flex items-center text-sm font-semibold">
                    <button onClick={() => setViewMode('list')} className={`px-3 py-1 rounded-md transition-colors ${viewMode === 'list' ? 'bg-white dark:bg-slate-800 text-blue-600 shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}>List</button>
                    <button onClick={() => setViewMode('timeline')} disabled={timeFrame === 'past' || !activeDoctorId} className={`px-3 py-1 rounded-md transition-colors ${viewMode === 'timeline' ? 'bg-white dark:bg-slate-800 text-blue-600 shadow-sm' : 'text-slate-600 dark:text-slate-300'} disabled:opacity-50 disabled:cursor-not-allowed`}>Timeline</button>
                </div>
                <div className="bg-slate-200 dark:bg-slate-700 p-1 rounded-lg flex items-center text-sm font-semibold">
                    <button onClick={() => setTimeFrame('today')} className={`px-3 py-1 rounded-md transition-colors ${timeFrame === 'today' ? 'bg-white dark:bg-slate-800 text-blue-600 shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}>Today</button>
                    <button onClick={() => setTimeFrame('past')} className={`px-3 py-1 rounded-md transition-colors ${timeFrame === 'past' ? 'bg-white dark:bg-slate-800 text-blue-600 shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}>Past</button>
                </div>
            </div>
        </div>

        {timeFrame === 'today' && <DoctorsOnDuty doctors={doctors} schedules={schedules} />}

        {['Admin', 'Receptionist', 'Nurse'].includes(currentUserRole?.name || '') &&
            <div className="mt-4">
                 <DoctorSelection doctors={doctors} activeDoctorId={activeDoctorId} onSelectDoctor={onActiveDoctorChange} />
            </div>
        }

        <div className="mt-6">
            {viewMode === 'timeline' && timeFrame === 'today' && activeDoctorId ? (
                <TimelineView appointments={filteredAppointments} schedules={schedules} doctors={doctors} activeDoctorId={activeDoctorId} onEditAppointment={onEditAppointment} />
            ) : (
                <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                  <div className="bg-slate-50 dark:bg-slate-900/40 p-4 min-h-[300px]">
                    {filteredAppointments.length > 0 ? (
                      <ul className="space-y-3">
                        {paginatedAppointments.map(app => (
                          <li key={app.id} className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 bg-white dark:bg-slate-800 rounded-lg shadow-sm border dark:border-slate-700 ${app.status === 'cancelled' ? 'opacity-60' : ''}`}>
                            <div className="flex sm:flex-col flex-1 justify-between sm:justify-start">
                                <div className="flex-1">
                                  <p className="font-bold text-slate-800 dark:text-slate-200 flex items-center">{app.patientName}{app.source === 'whatsapp' && (<WhatsAppIcon className="w-4 h-4 ml-2 text-green-500" />)}</p>
                                  <p className="text-sm text-slate-500 dark:text-slate-400">{timeFrame === 'today' ? new Date(app.appointmentTime).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true }) : new Date(app.appointmentTime).toLocaleDateString([], { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                                </div>
                                <div className="sm:hidden"><StatusBadge status={app.status}/></div>
                            </div>
                            <div className="flex-1 text-sm text-slate-600 dark:text-slate-300">
                                <p><strong>Doctor:</strong> {getDoctorName(app.doctorId)}</p>
                                <p><strong>Room:</strong> {app.room}</p>
                            </div>
                            <div className="hidden sm:flex items-center gap-4"><StatusBadge status={app.status}/></div>
                            <div className="w-full sm:w-auto flex justify-end items-center gap-2 border-t sm:border-none pt-4 sm:pt-0 mt-4 sm:mt-0 dark:border-slate-700">
                                {getActionForAppointment(app)}
                                {hasPermission('performIntake') && ['waiting-for-doctor', 'in-consultation', 'completed'].includes(app.status) && (
                                    <Tooltip text="Edit Intake & Triage Data">
                                        <button onClick={() => onEditIntake(app)} className="p-2 rounded-full text-slate-500 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-700 transition-colors" aria-label={`Edit intake for ${app.patientName}`}>
                                            <EditIcon className="w-5 h-5"/>
                                        </button>
                                    </Tooltip>
                                )}
                                {hasPermission('manageAppointments') && !['completed', 'in-consultation', 'cancelled'].includes(app.status) && timeFrame === 'today' && (
                                    <Tooltip text="Reschedule Appointment">
                                        <button onClick={() => onEditAppointment(app)} className="p-2 rounded-full text-slate-500 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-700 transition-colors" aria-label={`Edit appointment for ${app.patientName}`}>
                                            <CalendarIcon className="w-5 h-5"/>
                                        </button>
                                    </Tooltip>
                                )}
                                 {hasPermission('manageAppointments') && !['completed', 'cancelled'].includes(app.status) && (
                                    <Tooltip text="Cancel Appointment">
                                        <button onClick={() => onCancelAppointment(app.id)} className="p-2 rounded-full text-red-500 hover:bg-red-100 dark:text-red-400 dark:hover:bg-red-900/50 transition-colors" aria-label={`Cancel appointment for ${app.patientName}`}>
                                            <TrashIcon className="w-5 h-5"/>
                                        </button>
                                    </Tooltip>
                                )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="text-center py-12 flex flex-col items-center justify-center h-full">
                        <CalendarIcon className="w-12 h-12 mx-auto text-slate-400 dark:text-slate-500"/>
                        <h3 className="mt-2 text-lg font-semibold text-slate-700 dark:text-slate-300">{appointments.length === 0 && timeFrame === 'today' ? 'No appointments scheduled' : 'No appointments in this view'}</h3>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">{getEmptyStateMessage()}</p>
                      </div>
                    )}
                  </div>
                   {viewMode === 'list' && totalPages > 1 && (<Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />)}
                </div>
            )}
        </div>
      </div>
    </>
  );
};