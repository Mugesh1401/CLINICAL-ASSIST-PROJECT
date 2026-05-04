import React from 'react';

// From App.tsx, components/ErrorBanner.tsx, components/ClinicConfigScreen.tsx
export const AlertIcon: React.FC<{className?: string}> = ({className}) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { fillRule: "evenodd", d: "M9.401 3.003c1.155-2 4.043-2 5.197 0l7.5 13c1.155 2-.772 4.5-3.099 4.5h-15c-2.326 0-4.253-2.5-3.098-4.5l7.5-13zM12 14a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm-1-3a1 1 0 0 1 1-1h0a1 1 0 0 1 1 1v1a1 1 0 0 1-2 0v-1z", clipRule: "evenodd" })
    )
);

// From components/RecordButton.tsx
export const MicrophoneIcon: React.FC<{ className?: string }> = ({ className }) => (
  React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
    React.createElement("path", { d: "M12 2a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM10 5a2 2 0 0 1 4 0v8a2 2 0 0 1-4 0V5z" }),
    React.createElement("path", { d: "M19 10v1a7 7 0 0 1-14 0v-1h2v1a5 5 0 0 0 10 0v-1h2z" }),
    React.createElement("path", { d: "M5 19h14a1 1 0 0 1 0 2H5a1 1 0 0 1 0-2z" })
  )
);

// From components/RecordButton.tsx
export const PauseIcon: React.FC<{ className?: string }> = ({ className }) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { d: "M6 19h4V5H6v14zm8-14v14h4V5h-4z" })
    )
);

// From components/RecordButton.tsx
export const PlayIcon: React.FC<{ className?: string }> = ({ className }) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { d: "M8 5v14l11-7z" })
    )
);

// From components/ResultsDisplay.tsx
export const DocumentTextIcon: React.FC<{ className?: string }> = ({ className }) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { fillRule: "evenodd", d: "M5 2a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H5zm4 6a1 1 0 0 1 1-1h6a1 1 0 1 1 0 2H10a1 1 0 0 1-1-1zm0 4a1 1 0 0 1 1-1h6a1 1 0 1 1 0 2H10a1 1 0 0 1-1-1zm-1 3a1 1 0 1 0 0 2h6a1 1 0 1 0 0-2H8z", clipRule: "evenodd" })
    )
);

// From components/ResultsDisplay.tsx
export const ClipboardListIcon: React.FC<{ className?: string }> = ({ className }) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { d: "M9 4h6a2 2 0 0 1 2 2v2h2a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1h2V6a2 2 0 0 1 2-2zm2 2v2h2V6h-2zM7 9v10h10V9H7zm2 2h6v2H9v-2zm0 4h6v2H9v-2z" })
    )
);

// From components/ResultsDisplay.tsx
export const PillIcon: React.FC<{ className?: string }> = ({ className }) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { d: "M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm-5 8.5a1.5 1.5 0 1 1 1.5 1.5A1.5 1.5 0 0 1 7 10.5zm4.5 4.5a1.5 1.5 0 1 1 1.5-1.5 1.5 1.5 0 0 1-1.5 1.5zm2.5-6.5a1.5 1.5 0 1 1 1.5 1.5A1.5 1.5 0 0 1 14 8.5zm2.5 4.5a1.5 1.5 0 1 1 1.5-1.5 1.5 1.5 0 0 1-1.5 1.5z" })
    )
);

// From components/ResultsDisplay.tsx
export const ThumbsUpIcon: React.FC<{ className?: string }> = ({ className }) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { d: "M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z" })
    )
);

// From components/ResultsDisplay.tsx
export const ThumbsDownIcon: React.FC<{ className?: string }> = ({ className }) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { d: "M15 3H6c-.83 0-1.54.5-1.84 1.22l-3.02 7.05c-.09.23-.14.47-.14.73v2c0 1.1.9 2 2 2h6.31l-.95 4.57-.03.32c0 .41.17-.79-.44-1.06L9.83 23l6.59-6.59c.36-.36.58-.86.58-1.41V5c0-1.1-.9-2-2-2zm4 0v12h4V3h-4z" })
    )
);

// From components/ResultsDisplay.tsx
export const DownloadIcon: React.FC<{ className?: string }> = ({ className }) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { d: "M5 20h14v-2H5v2zM19 9h-4V3H9v6H5l7 7 7-7z" })
    )
);

// From components/ResultsDisplay.tsx
export const UserIcon: React.FC<{ className?: string }> = ({ className }) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { d: "M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4-4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" })
    )
);

// From components/ResultsDisplay.tsx
export const HospitalIcon: React.FC<{ className?: string }> = ({ className }) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
      React.createElement("path", { d: "M18 16v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zM2 20h12v-2H4V6h10V4H4a2 2 0 00-2 2v14a2 2 0 002 2z" })
    )
);

// From components/ResultsDisplay.tsx
export const SyringeIcon: React.FC<{ className?: string }> = ({ className }) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { d: "M14.5 3.5a1 1 0 0 1 1.414 1.414l-8.5 8.5a1 1 0 0 1-1.414 0l-1.5-1.5a1 1 0 0 1 0-1.414l8.5-8.5zm5.914 2.5a1 1 0 0 1 0 1.414l-3.5 3.5a1 1 0 0 1-1.414 0L14 9.5a1 1 0 0 1 0-1.414l3.5-3.5a1 1 0 0 1 1.414 0zM4 14.5a1 1 0 0 1 1.414 1.414L3 18.328V20h1.672l2.414-2.414a1 1 0 1 1 1.414 1.414L6.086 21.414A2 2 0 0 1 4.672 22H3a1 1 0 0 1-1-1v-1.672a2 2 0 0 1 .586-1.414L4 16.5a1 1 0 0 1 0-1.414z" })
    )
);

// From components/ResultsDisplay.tsx
export const BeakerIcon: React.FC<{ className?: string }> = ({ className }) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { d: "M4 3h16v2H4V3zm2 3h12v12.213a1 1 0 0 1-1.603.793L13.5 16.273l-2.603 2.733a1 1 0 0 1-1.303-.004L6.2 15.333a.5.5 0 0 0-.8.4V21H4V6h2zm2 2v7.333l1.8-.4L12.5 18l3.1-3.267.6-.266V8H8z" })
    )
);

// From components/ResultsDisplay.tsx
export const HeartPulseIcon: React.FC<{ className?: string }> = ({ className }) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { d: "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35zM7.5 5C5.52 5 4 6.52 4 8.5c0 2.72 2.65 5.2 6.8 8.68L12 18.36l1.2-1.18C17.35 13.7 20 11.22 20 8.5c0-1.98-1.52-3.5-3.5-3.5-1.49 0-2.84.88-3.5 2.23h-2C9.34 5.88 8 5 6.5 5z" }),
        React.createElement("path", { d: "M2 12h3v2H2zm17 0h3v2h-3z" })
    )
);

// From components/ResultsDisplay.tsx
export const SpeakerIcon: React.FC<{ className?: string }> = ({ className }) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { d: "M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" })
    )
);

// From components/ResultsDisplay.tsx
export const StopIcon: React.FC<{ className?: string }> = ({ className }) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { d: "M6 6h12v12H6z" })
    )
);

// From components/ResultsDisplay.tsx
export const LanguageIcon: React.FC<{className?: string}> = ({className}) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { d: "M12.87 15.07l-2.54-2.51.03-.03c1.74-1.94 2.98-4.17 3.71-6.53H17V4h-7V2H8v2H1v1.99h11.17C11.5 7.92 10.44 9.75 9 11.35 8.07 10.32 7.3 9.19 6.69 8h-2c.73 1.63 1.73 3.17 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11.76-2.04zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12zm-2.62 7l1.62-4.33L19.12 17h-3.24z" })
    )
);

// From components/Header.tsx
export const StethoscopeIcon: React.FC<{ className?: string }> = ({ className }) => (
    React.createElement("svg", { "aria-hidden": "true", className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" },
        React.createElement("path", { d: "M4 4v5.333A6.667 6.667 0 0 0 10.667 16h2.666A6.667 6.667 0 0 0 20 9.333V4" }),
        React.createElement("path", { d: "M12 16v6" }),
        React.createElement("circle", { cx: "12", cy: "22", r: "2" }),
        React.createElement("path", { d: "M6 4h-2a2 2 0 0 0-2 2v0a2 2 0 0 0 2 2h2" }),
        React.createElement("path", { d: "M18 4h2a2 2 0 0 1 2 2v0a2 2 0 0 1-2 2h-2" })
    )
);

// From components/Header.tsx
export const SettingsIcon: React.FC<{ className?: string }> = ({ className }) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { d: "M19.43 12.98c.04-.32.07-.64.07-.98s-.03-.66-.07-.98l2.11-1.65c.19-.15.24-.42.12-.64l-2-3.46c-.12-.22-.39-.3-.61-.22l-2.49 1c-.52-.4-1.08-.73-1.69-.98l-.38-2.65C14.46 2.18 14.25 2 14 2h-4c-.25 0-.46.18-.49.42l-.38 2.65c-.61.25-1.17.59-1.69-.98l-2.49-1c-.23-.09-.49 0-.61.22l-2 3.46c-.13.22-.07.49.12.64l2.11 1.65c-.04.32-.07.65-.07.98s.03.66.07.98l-2.11 1.65c-.19.15-.24.42-.12.64l2 3.46c.12.22.39.3.61.22l2.49-1c.52.4 1.08.73 1.69.98l-.38 2.65c.03.24.24.42.49.42h4c.25 0 .46-.18.49.42l.38-2.65c.61-.25 1.17-.59 1.69-.98l2.49 1c.23.09.49 0 .61-.22l2-3.46c.12-.22.07.49-.12-.64l-2.11-1.65zM12 15.5c-1.93 0-3.5-1.57-3.5-3.5s1.57-3.5 3.5-3.5 3.5 1.57 3.5 3.5-1.57 3.5-3.5 3.5z" })
    )
);

// From components/Header.tsx & components/UserSwitcherModal.tsx
export const UserCircleIcon: React.FC<{ className?: string }> = ({ className }) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { d: "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 4c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z" })
    )
);

// From components/ErrorBanner.tsx, components/ShareModal.tsx, etc.
export const CloseIcon: React.FC<{className?: string}> = ({className}) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { d: "M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41z" })
    )
);

// From components/ClinicConfigScreen.tsx, components/RBACScreen.tsx
export const PlusIcon: React.FC<{ className?: string }> = ({ className }) => React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" }, React.createElement("path", { d: "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" }));
export const TrashIcon: React.FC<{ className?: string }> = ({ className }) => React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" }, React.createElement("path", { d: "M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" }));
export const RightArrowIcon: React.FC<{ className?: string }> = ({ className }) => React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" }, React.createElement("path", { d: "M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z" }));
export const LockIcon: React.FC<{ className?: string }> = ({ className }) => (React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" }, React.createElement("path", { d: "M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z" })));
export const CopyIcon: React.FC<{ className?: string }> = ({ className }) => React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" }, React.createElement("path", { d: "M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z" }));
export const CalendarPlusIcon: React.FC<{ className?: string }> = ({ className }) => React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" }, React.createElement("path", { d: "M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM11 10H9v3H6v2h3v3h2v-3h3v-2h-3z" }));


// From components/AppointmentsDashboard.tsx
export const CalendarIcon: React.FC<{className?: string}> = ({className}) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { d: "M17 12h-5v5h5v-5zM16 1v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-1V1h-2zm3 18H5V8h14v11z" })
    )
);
export const UserGroupIcon: React.FC<{className?: string}> = ({className}) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { d: "M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" })
    )
);
export const WhatsAppIcon: React.FC<{className?: string}> = ({className}) => (
    React.createElement("svg", { className: className, viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { d: "M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zM12.04 20.13c-1.53 0-3.03-.4-4.36-1.15l-.31-.18-3.24.85.87-3.15-.2-.33c-.83-1.38-1.27-2.98-1.27-4.64 0-4.54 3.69-8.23 8.24-8.23 4.54 0 8.23 3.69 8.23 8.23 0 4.54-3.69 8.23-8.23 8.23zm4.52-6.14c-.25-.12-1.47-.73-1.7-.82-.22-.09-.38-.12-.54.12-.16.25-.64.82-.79.98-.14.16-.29.18-.54.06s-1.05-.39-2-1.23c-.74-.66-1.23-1.47-1.38-1.72s-.02-.38.11-.51c.11-.11.25-.29.38-.43s.16-.25.25-.42.04-.33-.02-.61c-.06-.29-.54-1.3-.74-1.78-.2-.48-.4-.42-.55-.42h-.53c-.16 0-.42.06-.64.31-.22.25-.86.85-.86 2.07s.88 2.4 1 2.56.86 1.39 2.09 2.02c.3.15.54.25.72.32.4.18.77.15 1.06.09.33-.06.97-.64 1.22-1.22.25-.58.25-1.08.18-1.22z" })
    )
);
export const EditIcon: React.FC<{className?: string}> = ({className}) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { d: "M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34a.9959.9959 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" })
    )
);
export const SearchIcon: React.FC<{className?: string}> = ({className}) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { d: "M15.5 14h-.79l-.28-.27A6.471 6.471 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" })
    )
);
export const ShieldIcon: React.FC<{className?: string}> = ({className}) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { d: "M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zM11 7h2v6h-2V7zm0 8h2v2h-2v-2z" })
    )
);

// From components/WhatsAppSimulatorModal.tsx
export const MicIcon: React.FC<{ className?: string }> = ({ className }) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { d: "M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z" })
    )
);
export const CheckCircleIcon: React.FC<{className?: string}> = ({className}) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { d: "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 12.17l7.59-7.59L19 6l-9 9z" })
    )
);

// From components/LoginScreen.tsx
export const MailIcon: React.FC<{ className?: string }> = ({ className }) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { d: "M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 14H4V8l8 5 8-5v10zm-8-7L4 6h16l-8 5z" })
    )
);

// From components/Pagination.tsx
export const ArrowLeftIcon: React.FC<{className?: string}> = ({className}) => React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" }, React.createElement("path", { d: "M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z" }));
export const ArrowRightIcon: React.FC<{className?: string}> = ({className}) => React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" }, React.createElement("path", { d: "M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" }));

// From components/CustomPrompts.tsx
export const ChevronDownIcon: React.FC<{ className?: string }> = ({ className }) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { fillRule: "evenodd", d: "M12 15.707l-6.854-6.854a.5.5 0 0 1 .708-.708L12 14.293l6.146-6.146a.5.5 0 0 1 .708.708L12 15.707z", clipRule: "evenodd" })
    )
);

export const ChevronUpIcon: React.FC<{ className?: string }> = ({ className }) => (
    React.createElement("svg", { className: className, xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "currentColor" },
        React.createElement("path", { fillRule: "evenodd", d: "M12 8.293l6.854 6.854a.5.5 0 0 1-.708.708L12 9.707l-6.146 6.146a.5.5 0 0 1-.708-.708L12 8.293z", clipRule: "evenodd" })
    )
);