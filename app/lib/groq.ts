import OpenAI from 'openai';
import type { ChatCompletionContentPart } from 'openai/resources/chat/completions';
import { getGroqKeys, getGroqConfig } from '@/lib/env';

interface ImageAnalysisResult {
  description: string;
  is_civic_issue: boolean;
}

function stripMarkdownFences(text: string): string {
  let cleaned = text.trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/, '');
  cleaned = cleaned.replace(/\s*```$/, '');
  return cleaned.trim();
}

function parseAnalysis(content: string): ImageAnalysisResult {
  const cleaned = stripMarkdownFences(content);
  try {
    const result = JSON.parse(cleaned);
    return {
      description: result.description || '',
      is_civic_issue: result.is_civic_issue !== false,
    };
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        const result = JSON.parse(match[0]);
        return {
          description: result.description || '',
          is_civic_issue: result.is_civic_issue !== false,
        };
      } catch {
        return { description: cleaned, is_civic_issue: true };
      }
    }
    return { description: cleaned, is_civic_issue: true };
  }
}

const SYSTEM_PROMPT = `You are an image analyzer for a civic complaint system in Pakistan.

Analyze the uploaded image and return ONLY this JSON:
{
  "description": "<detailed description of what you see, focusing on any civic issues>",
  "is_civic_issue": <true if the image shows a civic issue like potholes, garbage, broken infrastructure, water issues, etc. false otherwise>
}

RULES:
1. If the image shows a civic issue (pothole, garbage, broken road, sewer overflow, damaged infrastructure, etc.), describe it in detail and set is_civic_issue to true.
2. If the image does NOT show a civic issue (selfie, pet, landscape, meme, random object, etc.), set is_civic_issue to false and provide a brief description.
3. If the user provided text along with the image, consider that context in your analysis.
4. Return ONLY valid JSON. No explanation, no markdown.`;

export async function analyzeImage(
  imageBase64: string,
  userText: string
): Promise<ImageAnalysisResult> {
  const keys = getGroqKeys();
  if (keys.length === 0) {
    throw new Error('GROQ_API_KEY_1 not set in environment');
  }

  const { baseUrl, visionModel, timeoutMs } = getGroqConfig();

  const dataUrl = `data:image/jpeg;base64,${imageBase64}`;
  const userContent: ChatCompletionContentPart[] = [
    { type: 'image_url', image_url: { url: dataUrl } },
  ];
  if (userText) {
    userContent.unshift({ type: 'text', text: `User's additional context: ${userText}` });
  }

  let lastError: unknown = null;

  // Try each configured key in order so one limited key does not break the feature.
  for (const apiKey of keys) {
    const client = new OpenAI({ apiKey, baseURL: baseUrl });
    try {
      const response = await client.chat.completions.create(
        {
          model: visionModel,
          // Keep the request under the free-tier output tokens per minute limit.
          max_tokens: 600,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: userContent },
          ],
        },
        { timeout: timeoutMs }
      );

      const content = response.choices[0]?.message?.content || '';
      return parseAnalysis(content);
    } catch (error: unknown) {
      lastError = error;
      const err = error as { code?: string; message?: string };
      console.error('Groq image analysis attempt failed:', err.message || error);
    }
  }

  const err = lastError as { code?: string; message?: string } | null;
  if (err?.code === 'timeout') {
    throw new Error('Image analysis timed out');
  }
  throw new Error(`Groq API error: ${err?.message || 'Unknown error during image analysis'}`);
}
