import React from 'react';
import type { Appointment } from '../types';
import { Tooltip } from './Tooltip';
import { statusDisplayInfo } from '../utils/styleUtils';

interface AppointmentCardProps {
    appointment: Appointment;
    top: number;
    height: number;
    onEdit: (appointment: Appointment) => void;
}

export const AppointmentCard: React.FC<AppointmentCardProps> = ({ appointment, top, height, onEdit }) => {
    const statusInfo = statusDisplayInfo[appointment.status];
    const time = new Date(appointment.appointmentTime).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });

    const canEdit = appointment.status !== 'completed' && appointment.status !== 'in-consultation';

    const tooltipContent = `${appointment.patientName} at ${time} - ${statusInfo.text}. Reason: ${appointment.reasonForVisit || 'N/A'}`;

    return (
        <Tooltip text={tooltipContent} position="top">
            <div
                className={`absolute w-[95%] left-1/2 -translate-x-1/2 p-2 rounded-md border-l-4 cursor-pointer hover:shadow-lg transition-shadow text-xs font-semibold overflow-hidden ${statusInfo.timelineClasses}`}
                style={{ top: `${top}px`, height: `${height}px`, minHeight: '20px' }}
                onClick={() => canEdit && onEdit(appointment)}
            >
                <p className="truncate font-bold">{appointment.patientName}</p>
                <p className="truncate">{time}</p>
            </div>
        </Tooltip>
    );
};