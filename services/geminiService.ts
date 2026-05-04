
import { GeminiProvider } from './providers/geminiProvider';
import { SelfHostedProvider } from './providers/selfHostedProvider';
import { OtherCloudProvider } from './providers/otherCloudProvider';
import type { AIService } from './aiService';
import type { AIProviderSettings } from '../types';

/**
 * AI Service Factory Function.
 * This is the central entry point for the application to get an AI service instance.
 * It reads the current AI provider settings and returns the appropriate provider class
 * (e.g., GeminiProvider, SelfHostedProvider), ensuring the rest of the application
 * doesn't need to know about the specific implementation details.
 * 
 * @param settings - The current AI provider configuration from the app's state.
 * @returns An instance of a class that implements the AIService interface.
 * @throws An error if the configuration for the selected provider is invalid.
 */
export function getAiService(settings: AIProviderSettings): AIService {
    switch (settings.provider) {
        case 'gemini':
            if (!process.env.API_KEY) {
                // This specific error message is caught by the UI to show the setup guide.
                throw new Error("API_KEY environment variable not set");
            }
            return new GeminiProvider({ apiKey: process.env.API_KEY });
        
        case 'self-hosted':
            // For self-hosted, we need the URLs from the settings.
            if (!settings.streamingUrl || !settings.httpUrl) {
                throw new Error("Self-hosted provider requires both a Streaming (WebSocket) and HTTP URL in the settings.");
            }
            return new SelfHostedProvider({ 
                streamingUrl: settings.streamingUrl, 
                httpUrl: settings.httpUrl 
            });

        case 'other-cloud':
            if (!settings.streamingUrl || !settings.httpUrl || !settings.cloudApiKey) {
                throw new Error("Other Cloud provider requires a Streaming URL, HTTP URL, and an API Key in the settings.");
            }
            return new OtherCloudProvider({
                streamingUrl: settings.streamingUrl,
                httpUrl: settings.httpUrl,
                apiKey: settings.cloudApiKey,
            });
            
        default:
            // This case handles any unexpected provider values.
            throw new Error(`Unknown AI provider specified: '${(settings as any)?.provider}'`);
    }
}

// Re-exporting core types from the service files for easier access in the main app.
// This simplifies imports in App.tsx.
export type { RecordingControls } from './aiService';
export { GeminiProvider } from './providers/geminiProvider';
export { SelfHostedProvider } from './providers/selfHostedProvider';
