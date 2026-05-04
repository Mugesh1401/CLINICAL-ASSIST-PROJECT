/**
 * A utility function to retry a promise-based function with exponential backoff.
 * This is crucial for handling transient errors from APIs, such as rate limits or temporary unavailability.
 * 
 * @param fn The asynchronous function to execute.
 * @param retries The maximum number of times to retry.
 * @param initialDelay The initial delay in milliseconds.
 * @param backoffFactor The factor by which the delay increases after each retry.
 * @returns A promise that resolves with the result of the function if successful.
 */
export const retryWithBackoff = async <T>(
  fn: () => Promise<T>,
  retries = 3,
  initialDelay = 1000, // 1 second
  backoffFactor = 2
): Promise<T> => {
  let lastError: Error | unknown;

  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      const errorMessage = error instanceof Error ? error.message : JSON.stringify(error);

      // Define a list of substrings that indicate a temporary, retryable issue.
      const retryableErrorSubstrings = ["503", "UNAVAILABLE", "overloaded", "rate limit"];

      // Check if the error message contains any of the retryable substrings.
      if (retryableErrorSubstrings.some(sub => errorMessage.includes(sub))) {
        // If this was the last attempt, break the loop and throw the error below.
        if (i === retries - 1) {
            break;
        }

        // Calculate delay with exponential backoff and add random jitter to prevent a "thundering herd" problem.
        const delay = initialDelay * Math.pow(backoffFactor, i) + Math.random() * 1000;
        
        // Log the specific error and the retry attempt using console.warn.
        console.warn(
          `API call failed with retryable error: "${errorMessage}". Retrying in ${Math.round(delay / 1000)}s... (Attempt ${i + 1}/${retries})`
        );
        await new Promise(resolve => setTimeout(resolve, delay));
        
      } else {
        // This is not a known retryable error, so we fail immediately for faster feedback.
        console.error("API call failed with a non-retryable error. Failing immediately.", error);
        throw lastError;
      }
    }
  }

  // This part is reached only if all retries fail for a retryable error.
  console.error(`API call failed after all retries. Last error:`, lastError);
  throw lastError; // Rethrow the last captured error.
};


/**
 * Parses a caught error and returns a user-friendly message.
 * This helps abstract away technical error details from the user.
 * 
 * @param error - The error object caught in a try-catch block.
 * @param action - A description of the action that failed (e.g., "generating results").
 * @returns A string containing a user-friendly error message.
 */
export const getFriendlyErrorMessage = (error: unknown, action = 'perform this action'): string => {
    const errorMessage = error instanceof Error ? error.message : String(error);
    const lowerErrorMessage = errorMessage.toLowerCase();

    // Prioritize specific, common API errors
    if (lowerErrorMessage.includes('api key') || lowerErrorMessage.includes('permission denied') || lowerErrorMessage.includes('401') || lowerErrorMessage.includes('403')) {
        return "AI service authentication failed. Please check the configured API key and permissions.";
    }
    if (lowerErrorMessage.includes('quota') || lowerErrorMessage.includes('rate limit') || lowerErrorMessage.includes('overloaded') || lowerErrorMessage.includes('503') || lowerErrorMessage.includes('429')) {
        return "The AI service is currently busy or has reached its usage limit. Please try again in a few moments.";
    }
    if (lowerErrorMessage.includes('network') || lowerErrorMessage.includes('failed to fetch') || lowerErrorMessage.includes('timeout')) {
        return "A network error occurred. Please check your internet connection and try again.";
    }
    if (lowerErrorMessage.includes('invalid format') || lowerErrorMessage.includes('parse json')) {
        return `The AI model returned an unexpected format. Could not ${action}. Please try again.`;
    }
    if (lowerErrorMessage.includes('not found') || lowerErrorMessage.includes('404')) {
        return `The requested AI model or endpoint was not found. Please check the service configuration.`;
    }

    // Default, more technical message for other errors, but still user-friendly
    return `An unexpected error occurred while trying to ${action}. Please try again.`;
};
