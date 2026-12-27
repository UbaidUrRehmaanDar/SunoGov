// Centralized environment access for SunoGov.
// All secrets stay server-side. Never expose these values to the client.

// Groq fallback keys, tried in order: 1 -> 2 -> 3.
export function getGroqKeys(): string[] {
  return [
    process.env.GROQ_API_KEY_1,
    process.env.GROQ_API_KEY_2,
    process.env.GROQ_API_KEY_3,
  ]
    .map((k) => (k || '').trim())
    .filter(Boolean);
}

export function getGroqConfig() {
  return {
    baseUrl: process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1',
    visionModel: process.env.GROQ_VISION_MODEL || 'qwen/qwen3.8-27b',
    timeoutMs: Number(process.env.GROQ_TIMEOUT_MS || 30000),
  };
}

export function getImageAnalyzerPrimary(): 'groq' | 'gemini' {
  return process.env.IMAGE_ANALYZER_PRIMARY === 'gemini' ? 'gemini' : 'groq';
}

export function getTextAiConfig() {
  return {
    apiKey: process.env.OPENROUTER_API_KEY || '',
    baseUrl: process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1',
    model: process.env.OPENROUTER_MODEL || 'openrouter/free',
  };
}

export function getGeminiConfig() {
  return {
    apiKey: process.env.GOOGLE_API_KEY || '',
    model: process.env.GOOGLE_MODEL || 'gemini-2.0-flash',
  };
}

// Names only, never values. Used by /api/health for readiness checks.
export function getEnvSummary() {
  return {
    text_ai: Boolean(getTextAiConfig().apiKey),
    text_ai_provider: 'openrouter',
    groq_vision: getGroqKeys().length > 0,
    groq_keys_count: getGroqKeys().length,
    gemini_vision: Boolean(getGeminiConfig().apiKey),
    image_analyzer_primary: getImageAnalyzerPrimary(),
  };
}
