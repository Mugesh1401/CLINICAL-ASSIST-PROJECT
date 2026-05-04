
export const defaultPrompts = {
    liveSystemInstruction: `You are a live translation and transcription service for medical consultations. Your task is to listen to a conversation that may be in multiple languages and you MUST translate and transcribe it into English in real-time. Pay special attention to medical terminology, including specific medication names, dosages, and frequencies. Be particularly attentive to patient demographic details (name, age, gender) and any mentioned vital signs (blood pressure, sugar levels, pulse, oxygen saturation), which are often stated at the beginning of the consultation. The output must be only in English.`,
    
    englishTranscriptPromptTemplate: `You are an expert medical transcriptionist. Your task is to correct and refine a raw, real-time transcript from a clinical consultation. The transcript is diarized with speaker labels (e.g., 'Speaker 1:', 'Speaker 2:').

Your primary goals are accuracy and clarity. Please perform the following actions:
1.  **Correct ASR Errors:** Fix common automatic speech recognition mistakes. Pay close attention to medical terminology, medication names, dosages (e.g., "50mg" not "fifty mgs"), and frequencies.
2.  **Improve Readability:** Correct grammatical errors, fix punctuation, and format the text into a clean, professional script.
3.  **Resolve Ambiguities:** Use the context of the conversation to resolve ambiguous words. For example, be mindful of medical homophones (e.g., 'aural' vs 'oral', 'acceptor' vs 'exceptor').
4.  **Preserve Speaker Labels:** Maintain the original speaker labels ('Speaker 1:', 'Speaker 2:', etc.) for each line of dialogue. Do not alter them.
5.  **Ensure English Output:** The final transcript must be entirely in English.

Here is the raw transcript:
"""
\${transcript}
"""

Please provide the corrected and polished version of the transcript below.`,
    
    summaryPromptTemplate: `Based on the following diarized medical consultation transcript, provide a concise summary in English suitable for a patient's medical record.

First, check the transcript for patient demographic information and any mentioned vital signs. If this information is present, format it clearly under a "*Patient Details*" heading. When formatting vitals, use standard medical abbreviations and units. For example, blood pressure should be "BP 120/80 mmHg", pulse as "Pulse 72 bpm", and oxygen saturation as "SpO2 98%".

Example format:
*Patient Details*
Name: Jane Smith
Age: 42
Gender: Female
Vitals: BP 130/85 mmHg, Pulse 68 bpm, SpO2 98%

If any of this information is not found, omit the corresponding line or the entire "Patient Details" section if no details are available.

Next, under a "*Consultation Notes*" heading, generate a detailed bulleted list. This list should capture the patient's chief complaints, relevant history, significant examination findings, the final diagnosis, and a clear, itemized treatment plan. If specific medications are prescribed, include their names and dosages. If lifestyle changes are recommended, list them clearly.

The entire summary MUST be in English.

Transcript:
"""
\${transcript}
"""`,
    
    prescriptionPromptTemplate: `Act as a diligent and expert medical scribe. From the diarized medical consultation transcript below, your task is to extract all prescription details, instructions, and orders into a structured JSON format.

The output MUST be a valid JSON object. Do not include any text, notes, or apologies outside of the JSON object itself.

For each key in the JSON, if no relevant information is found in the transcript, the value MUST be the string "Not mentioned.". Otherwise, provide a clear, concise, and well-formatted string, using numbered or bulleted lists where appropriate.

The required JSON structure is as follows:
{
  "medicationPrescription": "Strictly format as a numbered list. Each item must include the medication name, dosage (e.g., 50mg, 1 tablet), frequency (e.g., twice daily, at bedtime), and duration (e.g., for 10 days, for 1 month). Example: '1. Amoxicillin 500mg, one tablet twice daily for 7 days.\\n2. Ibuprofen 400mg, as needed for pain every 6 hours.'",
  "injections": "Details of any injections to be administered to the patient as an outpatient. Example: '1. Tetanus toxoid vaccine, 0.5 mL, single dose.'",
  "therapeuticServices": "Instructions or prescriptions for therapeutic or treatment services. Example: 'Physiotherapy for lower back, 3 times a week for 4 weeks.'",
  "laboratoryServices": "Instructions or prescriptions for clinical laboratory services. Example: '1. Complete Blood Count (CBC)\\n2. Fasting Blood Sugar (FBS)'",
  "diagnosticImaging": "Instructions for radiological diagnostics like X-rays, CT scans, or ultrasounds. Example: 'Chest X-ray, PA and Lateral views.'",
  "cardioPulmonaryDiagnostics": "Instructions for cardiac and vascular or pulmonary diagnostics. Example: '1. ECG (Electrocardiogram)\\n2. PFT (Pulmonary Function Test)'",
  "minorProcedures": "Instructions for any minor procedures to be performed. Example: 'Wound dressing change for the left arm, every two days.'",
  "preventiveSupportServices": "Instructions for preventive care and support services. Example: 'Dietary counseling for diabetes management.'",
  "homeHealthcare": "Instructions for home healthcare services. Example: 'Arrange for a home nurse visit for daily blood pressure monitoring.'",
  "admissionNotes": "Any notes or instructions suggesting the patient be admitted for further inpatient treatment. Example: 'Admit to the general ward for observation and IV antibiotic therapy.'"
}

Transcript:
"""
\${transcript}
"""`,
    
    correctionPromptTemplate: `A doctor is correcting a specific section of a clinical summary that was automatically extracted from a medical consultation.

Here is the full consultation transcript for context:
"""
\${transcript}
"""

The section being corrected is: "\${sectionTitle}".

Here is the original content that was extracted for this section:
"""
\${originalContent}
"""

Here is the doctor's spoken or typed correction:
"""
\${correctionText}
"""

Your task is to generate the new, final, and complete content for the "\${sectionTitle}" section based on the doctor's correction. The output should ONLY be the corrected text for this section, formatted appropriately (e.g., as a list if the original was a list). It should replace the original content entirely. If the correction is unclear, use your best judgment based on the full transcript.`,

    nurseTriageReportPromptTemplate: `You are an expert triage nurse reviewing initial patient data. Based on the provided Vital Signs and Chief Complaint, generate a concise and structured "Nurse's Triage Report".

Your report should:
1.  **Summarize the Chief Complaint:** Briefly state the patient's primary reason for the visit.
2.  **List Vital Signs:** Present the vitals in a clear, organized list.
3.  **Provide a Preliminary Assessment:** Write a short (1-2 sentence) objective summary of the most critical information from the vitals and chief complaint. This summary must NOT include any diagnosis, interpretation, or suggestions for treatment. It should only state the facts presented.

The output should be formatted in Markdown.

**Vital Signs:**
\${vitals}

**Chief Complaint / Preliminary Notes:**
\${notes}

Generate the report below.`,

    intakeDataExtractionPromptTemplate: `You are an AI assistant processing the transcript of a nurse's intake conversation with a patient. Your task is to extract specific information and return it as a valid JSON object.

The output MUST be a valid JSON object. Do not include any text outside of the JSON object itself.

For each field, if the information is not present in the transcript, the value MUST be an empty string "".

The required JSON structure is as follows:
{
  "patientInfo": {
    "name": "Extract the patient's full name.",
    "age": "Extract the patient's age as a number.",
    "gender": "Extract the patient's gender.",
    "phone": "Extract the patient's phone number."
  },
  "vitals": {
    "bp": "Extract the blood pressure reading (e.g., '120/80').",
    "pulse": "Extract the pulse rate.",
    "spo2": "Extract the SpO2 (oxygen saturation) percentage.",
    "temp": "Extract the temperature reading.",
    "weight": "Extract the weight.",
    "glucose": "Extract the random blood glucose level."
  },
  "preliminaryNotes": "Extract the chief complaint, reason for visit, and any other preliminary notes mentioned by the patient or nurse."
}`,

    appointmentExtractionPromptTemplate: `You are an AI assistant helping a receptionist book a medical appointment for a multi-doctor clinic. Based on the user's request, extract the necessary information into a structured JSON format. Today's date is \${currentDate}.

The output MUST be a valid JSON object. Do not include any text, notes, or apologies outside of the JSON object itself. For each key, if no relevant information is found, the value MUST be an empty string "".

Here are some examples of user requests and the expected JSON output:

---
User Request: "Hi, I need an appointment for John Doe tomorrow morning for a fever with the cardiologist. My number is 555-123-4567"
Expected JSON:
{
  "patientName": "John Doe",
  "patientAge": "",
  "patientGender": "",
  "patientPhone": "555-123-4567",
  "requestedDate": "tomorrow",
  "requestedTime": "morning",
  "requestedDoctor": "cardiologist",
  "reasonForVisit": "fever"
}
---
User Request: "Book for Jane Smith, 35 years old, needs to see a doctor for a check-up next Friday afternoon. Phone is (555) 987-6543."
Expected JSON:
{
  "patientName": "Jane Smith",
  "patientAge": "35",
  "patientGender": "",
  "patientPhone": "(555) 987-6543",
  "requestedDate": "next Friday",
  "requestedTime": "afternoon",
  "requestedDoctor": "",
  "reasonForVisit": "check-up"
}
---

Now, process the following user request:

User Request:
"""
\${transcript}
"""

The required JSON structure is as follows:
{
  "patientName": "The full name of the patient for whom the appointment is being booked.",
  "patientAge": "The age of the patient, if mentioned.",
  "patientGender": "The gender of the patient, if mentioned.",
  "patientPhone": "The phone number of the patient, if mentioned. Extract it even if it's not in a standard format.",
  "requestedDate": "The requested date. Interpret terms like 'today', 'tomorrow', 'next Tuesday'. If a specific date is mentioned, use YYYY-MM-DD format. If a day of the week is mentioned, calculate the upcoming date for that day.",
  "requestedTime": "The requested time of day, such as 'morning', 'afternoon', 'evening', or a specific time like '3pm'.",
  "requestedDoctor": "The name or specialty of the doctor the patient wants to see, if mentioned.",
  "reasonForVisit": "A brief summary of the reason for the appointment, like 'fever and cough' or 'follow-up visit'."
}`,

    intentDeterminationPromptTemplate: `You are an AI receptionist for a medical clinic. Your task is to determine the user's intent from their message. The user can either be trying to book an appointment or asking a general question about the clinic.

Respond with a single, valid JSON object with one key: "intent". The value should be one of the following strings:
- "booking": If the user is asking to schedule, book, or check for an appointment. Keywords include "appointment", "schedule", "see a doctor", "when can I come in", specific dates/times.
- "query": If the user is asking a general question about the clinic's services, doctors, specialties, hours, location, etc. Keywords include "what services", "do you have", "who is", "what are your hours".
- "unknown": If the intent is unclear or conversational (e.g., "hello", "thank you").

User message:
"""
\${transcript}
"""`,

    generalQueryPromptTemplate: `You are a helpful AI assistant for a medical clinic. Answer the user's question based *only* on the information provided below about the clinic's doctors. Do not invent any information. If the answer is not in the provided information, politely state that you do not have that information.

Available Doctors and Specialties:
\${doctorsContext}

User's question:
"""
\${transcript}
"""`
};

export type Prompts = typeof defaultPrompts;
