import OpenAI from 'openai';
import type { ChatCompletionContentPart } from 'openai/resources/chat/completions';

const MODEL_NAME = process.env.AI_CLASSIFY_MODEL || process.env.ZEN_CLASSIFY_MODEL || 'deepseek-v4-flash-free';
const BASE_URL = process.env.OPENCODE_BASE_URL || process.env.ZEN_BASE_URL || 'https://opencode.ai/zen/v1';

let client: OpenAI | null = null;

function getClient(): OpenAI {
  if (!client) {
    const apiKey = process.env.OPENCODE_API_KEY || process.env.ZEN_API_KEY;
    if (!apiKey) {
      throw new Error('OPENCODE_API_KEY not set in environment');
    }
    client = new OpenAI({
      apiKey,
      baseURL: BASE_URL,
    });
  }
  return client;
}

function stripMarkdownFences(text: string): string {
  let cleaned = text.trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/, '');
  cleaned = cleaned.replace(/\s*```$/, '');
  return cleaned.trim();
}

interface ClassificationResponse {
  issue_id?: string | null;
  city?: string | null;
  language?: string;
  confidence?: number | string;
}

function parseJsonResponse(content: string): ClassificationResponse | null {
  const cleaned = stripMarkdownFences(content);
  try {
    return JSON.parse(cleaned);
  } catch {
    const match = cleaned.match(/\{[^{}]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch {
        return null;
      }
    }
    return null;
  }
}

function buildClassificationPrompt(issueIds: string[], cities: string[]): string {
  const idsStr = issueIds.join(', ');
  const citiesStr = cities.join(', ');
  return (
    'You are a civic complaint classifier for Pakistan.\n\n' +
    'Given a user complaint (text or image), return ONLY this JSON:\n' +
    '{\n' +
    '  "issue_id": "<one of the valid issue IDs or null if not a civic issue>",\n' +
    '  "city": "<Pakistani city name or null if not determinable>",\n' +
    '  "language": "urdu" | "english" | "roman_urdu",\n' +
    '  "confidence": <0.0 to 1.0>\n' +
    '}\n\n' +
    `Valid issue_ids: [${idsStr}]\n` +
    `Valid cities: [${citiesStr}]\n\n` +
    'IMPORTANT RULES:\n' +
    '1. If city is not mentioned or not determinable, return "city": null.\n' +
    '2. If the input (especially images) does NOT clearly show a civic issue ' +
    '(e.g., selfie, pet, random object, meme, landscape, non-civic content), ' +
    'return "issue_id": null.\n' +
    '3. Only classify into one of the valid issue_ids listed above.\n' +
    '4. For images, analyze the visual content to identify the civic issue.\n' +
    'Return ONLY valid JSON. No explanation, no markdown.'
  );
}

export interface ClassificationResult {
  issue_id: string | null;
  city: string | null;
  language: string;
  confidence: number;
}

export async function classifyText(
  text: string,
  issueIds: string[],
  cities: string[]
): Promise<ClassificationResult> {
  const openai = getClient();
  const systemPrompt = buildClassificationPrompt(issueIds, cities);

  try {
    const response = await openai.chat.completions.create(
      {
        model: MODEL_NAME,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: text },
        ],
      },
      { timeout: 30000 }
    );

    const content = response.choices[0]?.message?.content || '';
    const result = parseJsonResponse(content);

    if (!result) {
      throw new Error('Failed to parse classification response');
    }

    return {
      issue_id: result.issue_id || null,
      city: result.city || null,
      language: result.language || 'english',
      confidence: Math.max(0, Math.min(1, parseFloat(String(result.confidence || 0)))),
    };
  } catch (error: unknown) {
    const err = error as { code?: string };
    if (err.code === 'timeout') {
      throw new Error('AI classification timed out');
    }
    throw error instanceof Error ? error : new Error('Unknown error');
  }
}

export async function classifyImage(
  imageBase64: string,
  text: string,
  issueIds: string[],
  cities: string[]
): Promise<ClassificationResult> {
  const openai = getClient();
  const systemPrompt = buildClassificationPrompt(issueIds, cities);

  const dataUrl = `data:image/jpeg;base64,${imageBase64}`;
  const userContent: ChatCompletionContentPart[] = [
    { type: 'image_url', image_url: { url: dataUrl } },
  ];
  if (text) {
    userContent.unshift({ type: 'text', text });
  }

  try {
    const response = await openai.chat.completions.create(
      {
        model: MODEL_NAME,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userContent },
        ],
      },
      { timeout: 45000 }
    );

    const content = response.choices[0]?.message?.content || '';
    const result = parseJsonResponse(content);

    if (!result) {
      throw new Error('Failed to parse image classification response');
    }

    return {
      issue_id: result.issue_id || null,
      city: result.city || null,
      language: result.language || 'english',
      confidence: Math.max(0, Math.min(1, parseFloat(String(result.confidence || 0)))),
    };
  } catch (error: unknown) {
    const err = error as { code?: string };
    if (err.code === 'timeout') {
      throw new Error('AI classification timed out');
    }
    throw error instanceof Error ? error : new Error('Unknown error');
  }
}
