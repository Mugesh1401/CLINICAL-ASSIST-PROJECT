import type { PatientInfo } from '../types';

/**
 * Finds an existing patient based on name and phone number, or creates a new one.
 * It merges new information (like age or gender) into an existing record if needed.
 * 
 * @param newInfo - A partial PatientInfo object containing at least a name and phone.
 * @param allPatients - The complete list of existing patients.
 * @returns An object containing the final patient record and the updated list of all patients if a change was made.
 */
export const findOrCreatePatient = (
    newInfo: Partial<PatientInfo> & { name: string; phone: string },
    allPatients: PatientInfo[]
): { finalPatientInfo: PatientInfo; updatedPatientList: PatientInfo[] | null } => {
    
    const { name, phone } = newInfo;

    const existingPatient = allPatients.find(p =>
        p.phone === phone && p.name.toLowerCase() === name.toLowerCase()
    );

    if (existingPatient) {
        // Merge new info into existing record, but prioritize existing data for key fields.
        const mergedInfo: PatientInfo = {
            ...newInfo,
            ...existingPatient,
            name: existingPatient.name, // Keep original casing
            phone: existingPatient.phone,
            // Update age/gender only if the existing one is empty
            age: existingPatient.age || newInfo.age || '',
            gender: existingPatient.gender || newInfo.gender || '',
        };
        
        // Check if any data was actually updated
        if (JSON.stringify(mergedInfo) !== JSON.stringify(existingPatient)) {
            const updatedPatientList = allPatients.map(p => p.patientId === mergedInfo.patientId ? mergedInfo : p);
            return { finalPatientInfo: mergedInfo, updatedPatientList };
        }
        // No changes, return existing data
        return { finalPatientInfo: existingPatient, updatedPatientList: null };
    }

    // Create a new patient record
    const newPatient: PatientInfo = {
        patientId: `PID-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        name: newInfo.name,
        age: newInfo.age || '',
        gender: newInfo.gender || '',
        phone: newInfo.phone,
    };
    
    const updatedPatientList = [...allPatients, newPatient];
    return { finalPatientInfo: newPatient, updatedPatientList };
};
