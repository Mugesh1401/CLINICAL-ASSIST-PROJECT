import { GoogleGenAI, LiveSession, Modality, Blob, LiveServerMessage, GenerateContentResponse } from '@google/genai';
import { createBlob } from '../../utils/audioUtils';
import { retryWithBackoff } from '../../utils/apiUtils';
import type { AIService, LiveSessionCallbacks, RecordingControls, ProcessTranscriptPrompts, CorrectionParams, AppointmentRequest, UserIntent } from '../aiService';
import type { Turn, PrescriptionDetails, Vitals, PatientInfo, Doctor } from '../../types';

/**
 * This class is the implementation of the AIService interface for the Google Gemini API.
 * It handles all Gemini-specific logic, from real-time audio streaming to text generation.
 */
export class GeminiProvider implements AIService {
    private ai: GoogleGenAI;

    constructor(config: { apiKey: string }) {
        if (!config.apiKey) {
            throw new Error("GeminiProvider requires an API key.");
        }
        this.ai = new GoogleGenAI({ apiKey: config.apiKey });
    }

    private getSpeakerLabel(tag: number): string {
      if (tag <= 0 || tag > 26) return `Speaker ${tag}`;
      return `Speaker ${String.fromCharCode(64 + tag)}`;
    }

    private formatDuration(duration: { seconds?: number | null, nanos?: number | null }): string {
        if (!duration || typeof duration.seconds !== 'number') {
            return '00:00:00';
        }
        const totalSeconds = duration.seconds;
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;
    
        return [hours, minutes, seconds]
            .map(v => String(v).padStart(2, '0'))
            .join(':');
    }

    async startLiveSession(callbacks: LiveSessionCallbacks, systemInstruction: string): Promise<RecordingControls> {
        let lastSpeakerTag: number | null = null;
        let currentUtteranceForSpeaker = '';
        let lastProcessedTimestamp = '00:00:00';
        
        const idealConstraints: MediaStreamConstraints = {
            audio: { sampleRate: 16000, channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true }
        };

        let stream: MediaStream;
        try {
            stream = await navigator.mediaDevices.getUserMedia(idealConstraints);
        } catch (error) {
            console.warn(`Could not get audio stream with ideal constraints. Falling back to default. Error:`, error);
            stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        }

        callbacks.onStreamCreated?.(stream);

        const inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
        const source = inputAudioContext.createMediaStreamSource(stream);
        const scriptProcessor = inputAudioContext.createScriptProcessor(4096, 1, 1);
        
        const sessionPromise = this.ai.live.connect({
            model: 'gemini-2.5-flash-native-audio-preview-09-2025',
            callbacks: {
                onopen: () => {
                    scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
                        const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                        const pcmBlob: Blob = createBlob(inputData);
                        sessionPromise.then((session) => {
                            session.sendRealtimeInput({ media: pcmBlob });
                        }).catch(e => console.error("Error sending audio data:", e));
                    };
                    source.connect(scriptProcessor);
                    scriptProcessor.connect(inputAudioContext.destination);
                },
                onmessage: (message: LiveServerMessage) => {
                    const transcriptionResult = message.serverContent?.inputTranscription;
                    if (transcriptionResult) {
                        const { text, speakerTag, resultEndTimeOffset } = transcriptionResult;
                        const currentTimestamp = this.formatDuration(resultEndTimeOffset);

                        if (lastSpeakerTag !== null && speakerTag !== lastSpeakerTag && currentUtteranceForSpeaker.trim()) {
                            callbacks.onTurnComplete({
                                speaker: this.getSpeakerLabel(lastSpeakerTag),
                                text: currentUtteranceForSpeaker.trim(),
                                timestamp: lastProcessedTimestamp,
                            });
                            currentUtteranceForSpeaker = '';
                        }
                        lastSpeakerTag = speakerTag;
                        currentUtteranceForSpeaker += text;
                        lastProcessedTimestamp = currentTimestamp;
                        callbacks.onTranscriptionUpdate(currentUtteranceForSpeaker);
                    }
                    if (message.serverContent?.turnComplete) {
                        if (lastSpeakerTag !== null && currentUtteranceForSpeaker.trim()) {
                            callbacks.onTurnComplete({
                                speaker: this.getSpeakerLabel(lastSpeakerTag),
                                text: currentUtteranceForSpeaker.trim(),
                                timestamp: this.formatDuration(message.serverContent.inputTranscription?.resultEndTimeOffset),
                            });
                        }
                        lastSpeakerTag = null;
                        currentUtteranceForSpeaker = '';
                        callbacks.onTranscriptionUpdate('');
                    }
                },
                onerror: (e: ErrorEvent) => {
                    console.error('Live session error:', e);
                    callbacks.onError('A connection error occurred during recording.');
                },
                onclose: (e: CloseEvent) => {
                    console.log(`Live session closed. Code: ${e.code}, Reason: ${e.reason}, WasClean: ${e.wasClean}`);
                    scriptProcessor.disconnect();
                    source.disconnect();
                    inputAudioContext.close();
                    stream.getTracks().forEach(track => track.stop());
                },
            },
            config: {
                responseModalities: [Modality.AUDIO],
                inputAudioTranscription: {},
                inputAudioSpeakerDiarization: { config: { minSpeakerCount: 1, maxSpeakerCount: 5 } },
                systemInstruction: systemInstruction,
            },
        });

        const session = await sessionPromise;
        return {
            pause: () => scriptProcessor.disconnect(),
            resume: () => scriptProcessor.connect(inputAudioContext.destination),
            stop: () => session.close(),
        };
    }

    async processTranscript(transcript: string, prompts: ProcessTranscriptPrompts): Promise<{ englishTranscript: string, summary: string, prescription: PrescriptionDetails, detectedLanguages: string }> {
        try {
            // Step 1: Polish the transcript and detect languages from the raw transcript. These can run in parallel.
            const englishTranscriptPrompt = prompts.englishTranscriptPromptTemplate.replace(/\$\{transcript\}/g, transcript);
            const languageDetectionPrompt = `Analyze the following diarized medical consultation transcript and identify all the languages spoken. List the detected languages as a comma-separated string. For example: "English, Spanish". If only one language is detected, just state the language name.\n\nTranscript:\n"""\n${transcript}\n"""`;

            const [transcriptResponse, languageResponse] = await Promise.all([
                retryWithBackoff(() => this.ai.models.generateContent({ model: 'gemini-2.5-pro', contents: englishTranscriptPrompt, config: { maxOutputTokens: 8192 } })),
                retryWithBackoff(() => this.ai.models.generateContent({ model: 'gemini-2.5-flash', contents: languageDetectionPrompt }))
            ]);

            const getResponseText = (response: GenerateContentResponse | unknown) => (response as GenerateContentResponse).text;
            
            const englishTranscript = getResponseText(transcriptResponse);
            const detectedLanguages = getResponseText(languageResponse);

            if (!englishTranscript) throw new Error("Failed to generate the English transcript. The model returned an empty response.");
            
            // Step 2: Use the polished transcript to generate the summary and prescription. These can run in parallel.
            const summaryPrompt = prompts.summaryPromptTemplate.replace(/\$\{transcript\}/g, englishTranscript);
            const prescriptionPrompt = prompts.prescriptionPromptTemplate.replace(/\$\{transcript\}/g, englishTranscript);

            const [summaryResponse, prescriptionResponse] = await Promise.all([
                retryWithBackoff(() => this.ai.models.generateContent({ model: 'gemini-2.5-flash', contents: summaryPrompt })),
                retryWithBackoff(() => this.ai.models.generateContent({
                    model: 'gemini-2.5-pro',
                    contents: prescriptionPrompt,
                    config: { maxOutputTokens: 4096, responseMimeType: 'application/json' }
                }))
            ]);
            
            const summary = getResponseText(summaryResponse);
            
            let prescription: PrescriptionDetails;
            try {
                const prescriptionJsonString = getResponseText(prescriptionResponse);
                if (!prescriptionJsonString) throw new Error("The model returned an empty prescription response.");
                prescription = JSON.parse(prescriptionJsonString);
            } catch (jsonError) {
                console.error("Failed to parse prescription JSON from model:", jsonError);
                throw new Error("The AI model returned an invalid format for the prescription details.");
            }

            if (!summary) throw new Error("Failed to generate the summary. The model returned an empty response.");

            return { englishTranscript, summary, prescription, detectedLanguages };
        } catch (error) {
            console.error("Error processing transcript with Gemini:", error);
            const originalMessage = error instanceof Error ? error.message : String(error);
            throw new Error(`Gemini Provider Error: Failed to process transcript. Details: ${originalMessage}`);
        }
    }

    async getCorrectedPrescription(params: CorrectionParams): Promise<{ correctedContent: string }> {
        try {
            const { transcript, originalContent, sectionTitle, correctionText, promptTemplate } = params;
            const prompt = promptTemplate
                .replace(/\$\{transcript\}/g, transcript)
                .replace(/\$\{originalContent\}/g, originalContent)
                .replace(/\$\{sectionTitle\}/g, sectionTitle)
                .replace(/\$\{correctionText\}/g, correctionText);

            const response = await retryWithBackoff(() => this.ai.models.generateContent({
                model: 'gemini-2.5-pro',
                contents: prompt,
            }));
            
            const correctedContent = (response as GenerateContentResponse).text;
            if (!correctedContent) {
                throw new Error("Failed to generate the corrected content. The model returned an empty response.");
            }
            return { correctedContent };
        } catch (error) {
            console.error("Error in getCorrectedPrescription with Gemini:", error);
            const originalMessage = error instanceof Error ? error.message : String(error);
            throw new Error(`Gemini Provider Error: Failed to get corrected prescription. Details: ${originalMessage}`);
        }
    }

    async generateTriageReport(vitals: Vitals, notes: string, promptTemplate: string): Promise<{ triageReport: string }> {
        try {
            const vitalsText = [
                vitals.bp && `- Blood Pressure: ${vitals.bp} mmHg`,
                vitals.pulse && `- Pulse: ${vitals.pulse} bpm`,
                vitals.spo2 && `- SpO2: ${vitals.spo2}%`,
                vitals.temp && `- Temperature: ${vitals.temp}°F`,
                vitals.weight && `- Weight: ${vitals.weight} Kgs`,
                vitals.glucose && `- Random Glucose: ${vitals.glucose} mg/dL`
            ].filter(Boolean).join('\n');

            const prompt = promptTemplate
                .replace(/\$\{vitals\}/g, vitalsText || 'Not provided.')
                .replace(/\$\{notes\}/g, notes || 'Not provided.');

            const response = await retryWithBackoff(() => this.ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt,
            }));
            
            const triageReport = (response as GenerateContentResponse).text;
            if (!triageReport) {
                throw new Error("Failed to generate triage report. The model returned an empty response.");
            }
            return { triageReport };
        } catch (error) {
            console.error("Error generating triage report with Gemini:", error);
            const originalMessage = error instanceof Error ? error.message : String(error);
            throw new Error(`Gemini Provider Error: Failed to generate triage report. Details: ${originalMessage}`);
        }
    }

    async extractIntakeData(transcript: string, promptTemplate: string): Promise<{ patientInfo: PatientInfo; vitals: Vitals; preliminaryNotes: string; }> {
        try {
            const prompt = promptTemplate.replace(/\$\{transcript\}/g, transcript);

            const response = await retryWithBackoff(() => this.ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt,
                config: { responseMimeType: 'application/json' }
            }));

            const jsonString = (response as GenerateContentResponse).text;
            if (!jsonString) {
                throw new Error("Failed to extract intake data. The model returned an empty response.");
            }

            try {
                const parsedData = JSON.parse(jsonString);
                // Basic validation
                if (!parsedData.patientInfo || !parsedData.vitals || typeof parsedData.preliminaryNotes === 'undefined') {
                    throw new Error("Extracted data is missing required fields.");
                }
                return {
                    patientInfo: parsedData.patientInfo,
                    vitals: parsedData.vitals,
                    preliminaryNotes: parsedData.preliminaryNotes,
                };
            } catch (e) {
                console.error("Failed to parse JSON from intake data extraction:", jsonString, e);
                throw new Error("The AI model returned an invalid format for the intake data.");
            }
        } catch (error) {
            console.error("Error extracting intake data with Gemini:", error);
            const originalMessage = error instanceof Error ? error.message : String(error);
            throw new Error(`Gemini Provider Error: Failed to extract intake data. Details: ${originalMessage}`);
        }
    }

    async extractAppointmentDetails(transcript: string, promptTemplate: string): Promise<AppointmentRequest> {
        try {
            const currentDate = new Date().toISOString().split('T')[0];
            const prompt = promptTemplate
                .replace(/\$\{transcript\}/g, transcript)
                .replace(/\$\{currentDate\}/g, currentDate);

            const response = await retryWithBackoff(() => this.ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt,
                config: { responseMimeType: 'application/json' }
            }));

            const jsonString = (response as GenerateContentResponse).text;
            if (!jsonString) {
                throw new Error("Failed to extract appointment details. The model returned an empty response.");
            }
            try {
                const parsedData = JSON.parse(jsonString);
                if (!parsedData.patientName || typeof parsedData.requestedDate === 'undefined' || typeof parsedData.requestedTime === 'undefined' || typeof parsedData.reasonForVisit === 'undefined') {
                    throw new Error("Extracted appointment data is missing required fields.");
                }
                return parsedData;
            } catch (e) {
                console.error("Failed to parse JSON from appointment extraction:", jsonString, e);
                throw new Error("The AI model returned an invalid format for the appointment data.");
            }
        } catch (error) {
            console.error("Error extracting appointment details with Gemini:", error);
            const originalMessage = error instanceof Error ? error.message : String(error);
            throw new Error(`Gemini Provider Error: Failed to extract appointment details. Details: ${originalMessage}`);
        }
    }

    async determineUserIntent(transcript: string, promptTemplate: string): Promise<{ intent: UserIntent; }> {
        try {
            const prompt = promptTemplate.replace(/\$\{transcript\}/g, transcript);

            const response = await retryWithBackoff(() => this.ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt,
                config: { responseMimeType: 'application/json' }
            }));

            const jsonString = (response as GenerateContentResponse).text;
            if (!jsonString) {
                throw new Error("Failed to determine intent. The model returned an empty response.");
            }
            try {
                const parsedData = JSON.parse(jsonString);
                if (!parsedData.intent || !['booking', 'query', 'unknown'].includes(parsedData.intent)) {
                    return { intent: 'unknown' };
                }
                return { intent: parsedData.intent };
            } catch (e) {
                console.error("Failed to parse JSON from intent determination:", jsonString, e);
                return { intent: 'unknown' };
            }
        } catch (error) {
            console.error("Error determining user intent with Gemini:", error);
            const originalMessage = error instanceof Error ? error.message : String(error);
            throw new Error(`Gemini Provider Error: Failed to determine user intent. Details: ${originalMessage}`);
        }
    }

    async answerGeneralQuery(transcript: string, doctors: Doctor[], promptTemplate: string): Promise<{ answer: string; }> {
        try {
            const doctorsContext = doctors.map(doc => `- ${doc.name} (${doc.specialty})`).join('\n');

            const prompt = promptTemplate
                .replace(/\$\{doctorsContext\}/g, doctorsContext)
                .replace(/\$\{transcript\}/g, transcript);
            
            const response = await retryWithBackoff(() => this.ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt,
            }));
            
            const answer = (response as GenerateContentResponse).text;
            if (!answer) {
                throw new Error("Failed to generate answer. The model returned an empty response.");
            }
            return { answer };
        } catch (error) {
            console.error("Error answering general query with Gemini:", error);
            const originalMessage = error instanceof Error ? error.message : String(error);
            throw new Error(`Gemini Provider Error: Failed to answer general query. Details: ${originalMessage}`);
        }
    }

    async generateSpeech(text: string): Promise<string | undefined> {
        try {
            const response = await retryWithBackoff(() => this.ai.models.generateContent({
                model: "gemini-2.5-flash-preview-tts",
                contents: [{ parts: [{ text: `Read the following text clearly and naturally: ${text}` }] }],
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: {
                        voiceConfig: {
                            prebuiltVoiceConfig: { voiceName: 'Kore' }, // A standard, clear voice
                        },
                    },
                },
            }));

            const base64Audio = (response as GenerateContentResponse).candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
            return base64Audio;
        } catch (error) {
            console.error("Error generating speech with Gemini:", error);
            // Don't re-throw, just return undefined so the UI can handle it gracefully.
            return undefined;
        }
    }
}