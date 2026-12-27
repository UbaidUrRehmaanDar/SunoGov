import type { ChatCompletionCreateParamsNonStreaming } from 'openai/resources/chat/completions';
import { getTextClient, getTextModel } from '@/lib/text-ai';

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

// `openrouter/free` is a router: it may pick a reasoning model that spends the
// whole token budget thinking and returns empty content (finish_reason=length).
// Asking for no reasoning keeps the answer fast and leaves the budget for text;
// the retry loop covers a router picking a model that ignores that hint.
const MAX_ATTEMPTS = 3;
const MAX_TOKENS = 3000;
const REQUEST_TIMEOUT_MS = 45000;

function todayLong(): string {
  return new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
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
  const today = todayLong();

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

function buildUrduPrompt(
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
  const today = todayLong();

  return `ایک پاکستانی سرکاری محکمے کے نام ایک باقاعدہ شکایتی درخواست لکھیں۔

RECIPIENT (بخدمت):
${officerTitle}
${officeAddress}

FROM (از):
${userName}
${userAddress}
فون: ${userPhone}

ISSUE DETAILS (مسئلہ):
- مسئلے کی قسم: ${issueDisplay}
- شہر: ${city}
- محکمہ: ${departmentName}

USER'S ORIGINAL COMPLAINT (شہری کی اصل شکایت):
${userDescription}

${contextStr ? `ADDITIONAL CONTEXT:\n${contextStr}\n` : ''}

ہدایات:
1. پورا خط صرف اردو رسم الخط میں لکھیں۔ انگریزی جملے یا انگریزی الفاظ استعمال نہ کریں (سوائے نام، نمبر اور تاریخ کے)۔
2. درج ذیل باقاعدہ درخواست کا فارمیٹ استعمال کریں:
   - از: (نام اور مکمل پتہ، اوپر دائیں طرف)
   - تاریخ: ${today}
   - بخدمت: (افسر کا عہدہ اور محکمے کا پتہ)
   - عنوان: مسئلہ ${issueDisplay} کے حوالے سے درخواست
   - محترم جناب / محترمہ،
   - 3 سے 4 پیراگراف پر مشتمل رسمی اور مہذب متن
   - اختتام: آپ کا مخلص / نیازمند
   - دستخط کے ساتھ نام، پتہ اور فون نمبر
3. درخواست جمع کرانے کے قابل ہو — کوئی خالی جگہ یا [نام] جیسی جگہیں نہ چھوڑیں۔
4. مسئلے کی تفصیل، اس سے ہونے والی تکلیف اور فوری کارروائی کی درخواست واضح طور پر لکھیں۔
5. درجہ بندی سے متعلق معلومات (confidence، issue_id وغیرہ)، محکمے کے رابطے (ہیلپ لائن، پورٹل) یا مطلوبہ دستاویزات کی فہرست شامل نہ کریں۔

صرف خط کا متن لکھیں، اس کے علاوہ کچھ نہیں۔`;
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
  const openai = getTextClient();
  const language = params.language === 'urdu' ? 'urdu' : 'english';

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

  const prompt =
    language === 'urdu'
      ? buildUrduPrompt(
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
        )
      : buildEnglishPrompt(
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

  const systemPrompt =
    language === 'urdu'
      ? 'You are a professional government complaint letter writer for Pakistan. Write the letter entirely in Urdu script.'
      : 'You are a professional government complaint letter writer for Pakistan.';
  let lastError: Error | null = null;
  let lastStatus: number | undefined;
  let tokensUsed = 0;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const response = await openai.chat.completions.create(
        {
          model: getTextModel(),
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt },
          ],
          temperature: 0.7,
          max_tokens: MAX_TOKENS,
          // OpenRouter extension: keep model-side reasoning out of the budget so
          // the tokens are spent on the letter instead of on thinking.
          reasoning: { effort: 'none' },
        } as unknown as ChatCompletionCreateParamsNonStreaming,
        { timeout: REQUEST_TIMEOUT_MS }
      );

      tokensUsed = response.usage?.total_tokens || 0;
      const choice = response.choices[0];
      const letterText = (choice?.message?.content || '').trim();

      if (letterText) {
        return {
          letter: letterText,
          metadata: {
            language,
            issue: params.issueDisplay,
            city: params.city,
            department: params.departmentName,
            tokens_used: tokensUsed,
          },
        };
      }

      lastError = new Error(
        choice?.finish_reason === 'length'
          ? 'the AI model ran out of tokens before writing the letter'
          : 'the AI model returned an empty letter'
      );
      console.warn(
        `Formal letter attempt ${attempt}/${MAX_ATTEMPTS} produced no text (model=${response.model}, finish=${choice?.finish_reason})`
      );
    } catch (error: unknown) {
      lastError = error instanceof Error ? error : new Error('Unknown error');
      lastStatus = (error as { status?: number })?.status;
      console.error(`Formal letter attempt ${attempt}/${MAX_ATTEMPTS} failed:`, lastError.message);
      // A rate limit will not clear by retrying.
      if (lastStatus === 429) break;
    }
  }

  const failure = new Error(
    `Could not generate the letter: ${lastError?.message || 'unknown error'}`
  ) as Error & { status?: number };
  if (lastStatus) failure.status = lastStatus;
  throw failure;
}
