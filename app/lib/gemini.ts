import { GoogleGenerativeAI, type Part } from '@google/generative-ai';
import { getGeminiConfig } from '@/lib/env';

interface ImageAnalysisResult {
  description: string;
  is_civic_issue: boolean;
}

function parseAnalysis(text: string): ImageAnalysisResult {
  const cleaned = text.trim().replace(/^```json\s*/, '').replace(/\s*```$/, '');
  try {
    const parsed = JSON.parse(cleaned);
    return {
      description: parsed.description || '',
      is_civic_issue: parsed.is_civic_issue !== false,
    };
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        const parsed = JSON.parse(match[0]);
        return {
          description: parsed.description || '',
          is_civic_issue: parsed.is_civic_issue !== false,
        };
      } catch {
        return { description: cleaned, is_civic_issue: true };
      }
    }
    return { description: cleaned, is_civic_issue: true };
  }
}

export async function analyzeImage(
  imageBase64: string,
  userText: string
): Promise<ImageAnalysisResult> {
  const { apiKey, model: modelName } = getGeminiConfig();
  if (!apiKey) {
    throw new Error('GOOGLE_API_KEY not set in environment');
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: modelName });

  const prompt = `You are an image analyzer for a civic complaint system in Pakistan.

Analyze the uploaded image and return ONLY this JSON (no markdown, no explanation):
{
  "description": "<detailed description of what you see, focusing on any civic issues>",
  "is_civic_issue": <true if the image shows a civic issue like potholes, garbage, broken infrastructure, water issues, etc. false otherwise>
}

RULES:
1. If the image shows a civic issue (pothole, garbage, broken road, sewer overflow, damaged infrastructure, etc.), describe it in detail and set is_civic_issue to true.
2. If the image does NOT show a civic issue (selfie, pet, landscape, meme, random object, etc.), set is_civic_issue to false and provide a brief description.
3. If the user provided text along with the image, consider that context in your analysis.
4. Return ONLY valid JSON. No markdown fences.`;

  const parts: Part[] = [{ text: prompt }];
  if (userText) {
    parts.push({ text: `User's additional context: ${userText}` });
  }
  parts.push({
    inlineData: {
      data: imageBase64,
      mimeType: 'image/jpeg',
    },
  });

  try {
    const result = await model.generateContent({ contents: [{ role: 'user', parts }] });
    return parseAnalysis(result.response.text());
  } catch (error: unknown) {
    console.error('Gemini image analysis error:', error);
    throw error instanceof Error ? error : new Error('Image analysis failed');
  }
}
