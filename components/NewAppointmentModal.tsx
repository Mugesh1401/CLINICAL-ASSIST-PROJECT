import React, { useState, useEffect, useMemo } from 'react';
import type { Appointment, Doctor, PatientInfo } from '../types';
import { findOrCreatePatient } from '../utils/patientUtils';
import { CloseIcon } from '../constants/icons';

interface NewAppointmentModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (appointment: Appointment) => void;
    doctors: Doctor[];
    patients: PatientInfo[];
    onPatientsChange: (patients: PatientInfo[]) => void;
}

const getLocalDateString = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

export const NewAppointmentModal: React.FC<NewAppointmentModalProps> = ({ isOpen, onClose, onSave, doctors, patients, onPatientsChange }) => {
    const [patientName, setPatientName] = useState('');
    const [patientPhone, setPatientPhone] = useState('');
    const [patientAge, setPatientAge] = useState('');
    const [patientGender, setPatientGender] = useState('');
    const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
    const [suggestions, setSuggestions] = useState<PatientInfo[]>([]);
    
    const [appointmentDate, setAppointmentDate] = useState(getLocalDateString(new Date()));
    const [appointmentHour, setAppointmentHour] = useState('09');
    const [appointmentMinute, setAppointmentMinute] = useState('00');
    const [appointmentPeriod, setAppointmentPeriod] = useState('AM');
    const [doctorId, setDoctorId] = useState(doctors.length > 0 ? doctors[0].id : '');
    const [room, setRoom] = useState('Room 1');
    const [reasonForVisit, setReasonForVisit] = useState('');

    useEffect(() => {
        if (patientName.length > 1 && !selectedPatientId) {
            setSuggestions(patients.filter(p => p.name.toLowerCase().includes(patientName.toLowerCase())));
        } else {
            setSuggestions([]);
        }
    }, [patientName, patients, selectedPatientId]);

    const handlePatientSelect = (patient: PatientInfo) => {
        setSelectedPatientId(patient.patientId || null);
        setPatientName(patient.name);
        setPatientPhone(patient.phone);
        setPatientAge(patient.age);
        setPatientGender(patient.gender);
        setSuggestions([]);
    };

    const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setPatientName(e.target.value);
        setSelectedPatientId(null); // Clear selection if name is changed manually
    };
    
    const resetForm = () => {
        setPatientName('');
        setPatientPhone('');
        setPatientAge('');
        setPatientGender('');
        setSelectedPatientId(null);
        setAppointmentDate(getLocalDateString(new Date()));
        setAppointmentHour('09');
        setAppointmentMinute('00');
        setAppointmentPeriod('AM');
        setDoctorId(doctors.length > 0 ? doctors[0].id : '');
        setRoom('Room 1');
        setReasonForVisit('');
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        const patientRequestInfo = { name: patientName, phone: patientPhone, age: patientAge, gender: patientGender };
        const { finalPatientInfo, updatedPatientList } = findOrCreatePatient(patientRequestInfo, patients);

        if (updatedPatientList) {
            onPatientsChange(updatedPatientList);
        }

        let hour12 = parseInt(appointmentHour, 10);
        let hour24 = hour12;
        if (appointmentPeriod === 'PM' && hour12 < 12) hour24 += 12;
        if (appointmentPeriod === 'AM' && hour12 === 12) hour24 = 0;
        
        const minute = parseInt(appointmentMinute, 10);
        const [year, month, day] = appointmentDate.split('-').map(Number);
        const newDateTime = new Date(year, month - 1, day, hour24, minute);
        
        const newAppointment: Appointment = {
            id: `appt-${Date.now()}`,
            patientName: finalPatientInfo.name,
            patientInfo: finalPatientInfo,
            appointmentTime: newDateTime.toISOString(),
            doctorId,
            room,
            reasonForVisit,
            status: 'booked',
            source: 'patient-portal',
        };

        onSave(newAppointment);
        resetForm();
    };
    
    if (!isOpen) return null;

    const inputClasses = "mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm placeholder-slate-400 dark:placeholder-slate-500 text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-blue-500 focus:border-blue-500";
    const hourOptions = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
    const minuteOptions = ['00', '15', '30', '45'];

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 dark:bg-opacity-70" aria-modal="true" role="dialog">
            <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-800 rounded-lg shadow-xl w-full max-w-3xl m-4 max-h-[90vh] flex flex-col">
                <header className="flex justify-between items-center p-4 border-b dark:border-slate-700 flex-shrink-0">
                    <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200">New Appointment</h2>
                    <button type="button" onClick={onClose} className="p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700" aria-label="Close">
                        <CloseIcon className="w-6 h-6 text-slate-600 dark:text-slate-400" />
                    </button>
                </header>
                <div className="p-6 space-y-4 overflow-y-auto">
                    <h3 className="text-md font-semibold text-slate-700 dark:text-slate-300 border-b pb-2 dark:border-slate-600">Patient Details</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="relative">
                            <label htmlFor="patientName" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Patient Name*</label>
                            <input type="text" id="patientName" value={patientName} onChange={handleNameChange} className={inputClasses} required />
                            {suggestions.length > 0 && (
                                <ul className="absolute z-10 w-full bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md mt-1 shadow-lg max-h-40 overflow-y-auto">
                                    {suggestions.map(p => (
                                        <li key={p.patientId} onClick={() => handlePatientSelect(p)} className="px-3 py-2 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-600">
                                            {p.name} ({p.phone})
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                        <div>
                            <label htmlFor="patientPhone" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Phone*</label>
                            <input type="tel" id="patientPhone" value={patientPhone} onChange={e => setPatientPhone(e.target.value)} className={inputClasses} required />
                        </div>
                        <div>
                            <label htmlFor="patientAge" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Age</label>
                            <input type="text" id="patientAge" value={patientAge} onChange={e => setPatientAge(e.target.value)} className={inputClasses} />
                        </div>
                        <div>
                            <label htmlFor="patientGender" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Gender</label>
                            <input type="text" id="patientGender" value={patientGender} onChange={e => setPatientGender(e.target.value)} className={inputClasses} />
                        </div>
                    </div>
                    <h3 className="text-md font-semibold text-slate-700 dark:text-slate-300 border-b pt-4 pb-2 dark:border-slate-600">Appointment Details</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="appointmentDate" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Date*</label>
                            <input type="date" id="appointmentDate" value={appointmentDate} onChange={e => setAppointmentDate(e.target.value)} className={inputClasses} required />
                        </div>
                        <div>
                            <label htmlFor="appointmentHour" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Time*</label>
                            <div className="mt-1 flex gap-2">
                                <select id="appointmentHour" value={appointmentHour} onChange={e => setAppointmentHour(e.target.value)} className={`${inputClasses} mt-0`}>
                                    {hourOptions.map(h => <option key={h} value={h}>{h}</option>)}
                                </select>
                                <select value={appointmentMinute} onChange={e => setAppointmentMinute(e.target.value)} className={`${inputClasses} mt-0`}>
                                    {minuteOptions.map(m => <option key={m} value={m}>{m}</option>)}
                                </select>
                                <select value={appointmentPeriod} onChange={e => setAppointmentPeriod(e.target.value)} className={`${inputClasses} mt-0`}>
                                    <option value="AM">AM</option>
                                    <option value="PM">PM</option>
                                </select>
                            </div>
                        </div>
                        <div>
                            <label htmlFor="doctorId" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Doctor*</label>
                            <select id="doctorId" value={doctorId} onChange={e => setDoctorId(e.target.value)} className={inputClasses} required>
                                {doctors.filter(d => d.isAvailable).map(doc => <option key={doc.id} value={doc.id}>{doc.name} - {doc.specialty}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="room" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Room</label>
                            <input type="text" id="room" value={room} onChange={e => setRoom(e.target.value)} className={inputClasses} />
                        </div>
                         <div className="md:col-span-2">
                            <label htmlFor="reasonForVisit" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Reason for Visit</label>
                            <textarea id="reasonForVisit" value={reasonForVisit} onChange={e => setReasonForVisit(e.target.value)} rows={3} className={inputClasses} />
                        </div>
                    </div>
                </div>
                 <footer className="flex justify-end items-center p-4 bg-slate-50 dark:bg-slate-900/50 border-t dark:border-slate-700 rounded-b-lg flex-shrink-0">
                    <button type="button" onClick={onClose} className="bg-slate-200 text-slate-700 font-bold py-2 px-4 rounded-lg hover:bg-slate-300 dark:bg-slate-600 dark:text-slate-200 dark:hover:bg-slate-500 transition-colors">
                        Cancel
                    </button>
                    <button type="submit" className="ml-3 bg-blue-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-blue-700 transition-colors shadow-md">
                        Create Appointment
                    </button>
                </footer>
            </form>
        </div>
    );
};
