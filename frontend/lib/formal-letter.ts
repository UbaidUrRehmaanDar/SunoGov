import OpenAI from 'openai';

const MODEL_NAME = process.env.AI_LETTER_MODEL || process.env.ZEN_LETTER_MODEL || 'deepseek-v4-flash-free';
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

interface GenerateLetterParams {
  issueDisplay: string;
  city: string;
  departmentName: string;
  officerTitle: string;
  officeAddress: string;
  userName: string;
  userAddress: string;
  userPhone: string;
  userDescription: string;
  language?: string;
  additionalContext?: {
    cnic?: string;
    landmark?: string;
    previousComplaintId?: string;
    supportingInfo?: string;
  };
}

function buildEnglishPrompt(
  issueDisplay: string,
  city: string,
  departmentName: string,
  officerTitle: string,
  officeAddress: string,
  userName: string,
  userAddress: string,
  userPhone: string,
  userDescription: string,
  contextStr: string
): string {
  const today = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return `Write a formal complaint letter to a government department in Pakistan.

RECIPIENT:
${officerTitle}
${officeAddress}

FROM:
${userName}
${userAddress}
Phone: ${userPhone}

ISSUE DETAILS:
- Issue Type: ${issueDisplay}
- City: ${city}
- Department: ${departmentName}

USER'S ORIGINAL COMPLAINT:
${userDescription}

${contextStr ? `ADDITIONAL CONTEXT:\n${contextStr}\n` : ''}

INSTRUCTIONS:
1. Use formal government letter format with:
   - From address block (top left)
   - Date (today: ${today})
   - To address block (officer title and department address)
   - Subject line starting with "Subject: Complaint Regarding..."
   - Salutation: "Respected Sir/Madam,"
   - Professional body (3-4 paragraphs)
   - Closing: "Yours faithfully,"
   - Signature block with name, address, phone

2. The letter must be:
   - Submission-ready (no placeholders, no "[Your Name]")
   - Professional and respectful tone
   - Specific and detailed based on the user's complaint
   - Requesting immediate action
   - Mentioning any inconvenience caused

3. Do NOT include:
   - Classification metadata (confidence, issue_id, etc.)
   - Department contact info (helpline, portal, etc.)
   - Required documents list
   - Any headers or titles like "Formal Complaint"

Write ONLY the letter text, nothing else. Make it ready to print and submit to the government office.`;
}

interface LetterMetadata {
  language: string;
  issue: string;
  city: string;
  department: string;
  tokens_used: number;
}

export async function generateFormalLetter(
  params: GenerateLetterParams
): Promise<{ letter: string; metadata: LetterMetadata }> {
  const openai = getClient();

  // Build context from additional info
  const contextParts: string[] = [];
  if (params.additionalContext) {
    if (params.additionalContext.cnic) {
      contextParts.push(`CNIC: ${params.additionalContext.cnic}`);
    }
    if (params.additionalContext.landmark) {
      contextParts.push(`Landmark: ${params.additionalContext.landmark}`);
    }
    if (params.additionalContext.previousComplaintId) {
      contextParts.push(`Previous Complaint ID: ${params.additionalContext.previousComplaintId}`);
    }
    if (params.additionalContext.supportingInfo) {
      contextParts.push(`Additional Information: ${params.additionalContext.supportingInfo}`);
    }
  }

  const contextStr = contextParts.join('\n');

  const prompt = buildEnglishPrompt(
    params.issueDisplay,
    params.city,
    params.departmentName,
    params.officerTitle,
    params.officeAddress,
    params.userName,
    params.userAddress,
    params.userPhone,
    params.userDescription,
    contextStr
  );

  const response = await openai.chat.completions.create({
    model: MODEL_NAME,
    messages: [
      { role: 'system', content: 'You are a professional government complaint letter writer for Pakistan.' },
      { role: 'user', content: prompt },
    ],
    temperature: 0.7,
    max_tokens: 1000,
  });

  const letterText = response.choices[0]?.message?.content?.trim() || '';

  return {
    letter: letterText,
    metadata: {
      language: 'english',
      issue: params.issueDisplay,
      city: params.city,
      department: params.departmentName,
      tokens_used: response.usage?.total_tokens || 0,
    },
  };
}
