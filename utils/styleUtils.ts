import type { AppointmentStatus } from '../types';

export const statusDisplayInfo: { 
    [key in AppointmentStatus]: { 
        badgeClasses: string;
        timelineClasses: string;
        text: string; 
    } 
} = {
  booked: {
      badgeClasses: 'bg-blue-100 text-blue-800 dark:bg-blue-900/80 dark:text-blue-200 border border-blue-200 dark:border-blue-700',
      timelineClasses: 'bg-blue-400/70 border-blue-600 text-blue-900 dark:bg-blue-800/50 dark:border-blue-600 dark:text-blue-100',
      text: 'Booked'
  },
  intake: {
      badgeClasses: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/80 dark:text-yellow-200 border border-yellow-200 dark:border-yellow-700',
      timelineClasses: 'bg-yellow-400/70 border-yellow-600 text-yellow-900 dark:bg-yellow-800/50 dark:border-yellow-600 dark:text-yellow-100',
      text: 'Intake'
  },
  'waiting-for-doctor': {
      badgeClasses: 'bg-amber-100 text-amber-800 dark:bg-amber-900/80 dark:text-amber-200 border border-amber-200 dark:border-amber-700',
      timelineClasses: 'bg-amber-400/70 border-amber-600 text-amber-900 dark:bg-amber-800/50 dark:border-amber-600 dark:text-amber-100',
      text: 'Waiting for Doctor'
  },
  'in-consultation': {
      badgeClasses: 'bg-purple-100 text-purple-800 dark:bg-purple-900/80 dark:text-purple-200 border border-purple-200 dark:border-purple-700',
      timelineClasses: 'bg-purple-400/70 border-purple-600 text-purple-900 dark:bg-purple-800/50 dark:border-purple-600 dark:text-purple-100',
      text: 'In Consultation'
  },
  completed: {
      badgeClasses: 'bg-green-100 text-green-800 dark:bg-green-900/80 dark:text-green-200 border border-green-200 dark:border-green-700',
      timelineClasses: 'bg-green-400/70 border-green-600 text-green-900 dark:bg-green-800/50 dark:border-green-600 dark:text-green-100',
      text: 'Completed'
  },
  rescheduled: {
      badgeClasses: 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600',
      timelineClasses: 'bg-slate-400/70 border-slate-600 text-slate-900 dark:bg-slate-600/50 dark:border-slate-500 dark:text-slate-100',
      text: 'Rescheduled'
  },
  cancelled: {
      badgeClasses: 'bg-red-100 text-red-800 dark:bg-red-900/80 dark:text-red-300 border border-red-200 dark:border-red-700',
      timelineClasses: 'bg-red-400/50 border-red-500 text-red-900 dark:bg-red-800/50 dark:border-red-600 dark:text-red-200 line-through opacity-70',
      text: 'Cancelled'
  },
};