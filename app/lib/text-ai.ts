import OpenAI from 'openai';
import { getTextAiConfig } from '@/lib/env';

// Shared OpenAI-compatible client for all text AI calls (OpenRouter).
// Used by qwen.ts (classification) and formal-letter.ts (letters).

let client: OpenAI | null = null;

export function getTextClient(): OpenAI {
  const { apiKey, baseUrl } = getTextAiConfig();
  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY not set in environment');
  }
  if (!client) {
    client = new OpenAI({ apiKey, baseURL: baseUrl });
  }
  return client;
}

export function getTextModel(): string {
  return getTextAiConfig().model;
}
