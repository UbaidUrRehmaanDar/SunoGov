import OpenAI from 'openai';
import type { ChatCompletionContentPart } from 'openai/resources/chat/completions';

const GROQ_MODEL = 'qwen/qwen3.6-27b';
const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';

let client: OpenAI | null = null;

function getClient(): OpenAI {
  if (!client) {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      throw new Error('GROQ_API_KEY not set in environment');
    }
    client = new OpenAI({
      apiKey,
      baseURL: GROQ_BASE_URL,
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

interface ImageAnalysisResult {
  description: string;
  is_civic_issue: boolean;
}

export async function analyzeImage(
  imageBase64: string,
  userText: string
): Promise<ImageAnalysisResult> {
  const openai = getClient();

  const systemPrompt = `You are an image analyzer for a civic complaint system in Pakistan.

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

  const dataUrl = `data:image/jpeg;base64,${imageBase64}`;
  const userContent: ChatCompletionContentPart[] = [
    { type: 'image_url', image_url: { url: dataUrl } },
  ];

  if (userText) {
    userContent.unshift({ type: 'text', text: `User's additional context: ${userText}` });
  }

  try {
    const response = await openai.chat.completions.create(
      {
        model: GROQ_MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userContent },
        ],
      },
      { timeout: 30000 }
    );

    const content = response.choices[0]?.message?.content || '';
    const cleaned = stripMarkdownFences(content);

    try {
      const result = JSON.parse(cleaned);
      return {
        description: result.description || '',
        is_civic_issue: result.is_civic_issue !== false,
      };
    } catch {
      const match = cleaned.match(/\{[^{}]*\}/);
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
  } catch (error: unknown) {
    console.error('Groq image analysis error:', error);
    const err = error as { code?: string; message?: string };
    if (err.code === 'timeout') {
      throw new Error('Image analysis timed out');
    }
    const message = err.message || 'Unknown error during image analysis';
    throw new Error(`Groq API error: ${message}`);
  }
}
