import React from 'react';
import type { AppMode } from '../App';
import type { User } from '../types';
import { APP_NAME } from '../constants/appConfig';
import { SettingsIcon, StethoscopeIcon, UserCircleIcon } from '../constants/icons';

interface HeaderProps {
    onSettingsClick: () => void;
    appMode: AppMode;
    onModeChange: (mode: AppMode) => void;
    currentUser: User | null;
    onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onSettingsClick, appMode, onModeChange, currentUser, onLogout }) => {
  return (
    <header className="bg-white shadow-sm dark:bg-slate-800 dark:border-b dark:border-slate-700">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 sm:h-16 sm:py-0">
          <div className="flex items-center">
            <StethoscopeIcon className="h-8 w-8 text-blue-600 dark:text-blue-500 flex-shrink-0"/>
            <h1 className="text-lg sm:text-xl font-bold text-slate-800 dark:text-slate-200 ml-3">
              {APP_NAME}
            </h1>
          </div>
          <div className="flex items-center space-x-2 sm:space-x-4 flex-shrink-0">
            {appMode === 'clinic-admin' && currentUser && (
                 <div className="flex items-center gap-2">
                    <UserCircleIcon className="w-6 h-6 text-slate-500 dark:text-slate-400" />
                    <span className="font-semibold text-slate-700 dark:text-slate-300 hidden sm:inline">{currentUser.name}</span>
                    <button onClick={onLogout} className="text-sm text-blue-600 dark:text-blue-400 hover:underline">
                        (Logout)
                    </button>
                </div>
            )}
            <div className="bg-slate-200 dark:bg-slate-700 p-1 rounded-lg flex items-center">
              <button
                onClick={() => onModeChange('patient-booking')}
                className={`px-2 sm:px-3 py-1 text-sm font-semibold rounded-md transition-colors ${appMode === 'patient-booking' ? 'bg-white dark:bg-slate-800 text-blue-600 shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
              >
                Patient<span className="hidden sm:inline"> View</span>
              </button>
              <button
                onClick={() => onModeChange('clinic-admin')}
                className={`px-2 sm:px-3 py-1 text-sm font-semibold rounded-md transition-colors ${appMode === 'clinic-admin' ? 'bg-white dark:bg-slate-800 text-blue-600 shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
              >
                Clinic<span className="hidden sm:inline"> View</span>
              </button>
            </div>
            <button
                onClick={onSettingsClick}
                className="p-2 rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-200 transition-colors"
                aria-label="Open settings"
            >
                <SettingsIcon className="h-6 w-6" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};