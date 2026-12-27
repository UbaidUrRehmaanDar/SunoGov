import { NextRequest, NextResponse } from 'next/server';
import {
  resolve,
  resolveWithAlias,
  getDepartment,
  getAllIssueIds,
  getAllCities,
} from '@/lib/kb';
import { classifyText } from '@/lib/qwen';
import { analyzeImage as analyzeImageGemini } from '@/lib/gemini';
import { analyzeImage as analyzeImageGroq } from '@/lib/groq';
import { generateComplaint } from '@/lib/complaint';
import { classifyRequestSchema } from '@/lib/validation';
import { rateLimit } from '@/lib/rate-limit';
import { getImageAnalyzerPrimary } from '@/lib/env';
import { observeRequest, incCounter } from '@/lib/metrics';

export async function POST(request: NextRequest) {
  const startedAt = Date.now();
  const response = await handleClassify(request);
  observeRequest('/api/classify', response.status, Date.now() - startedAt);
  return response;
}

async function handleClassify(request: NextRequest): Promise<NextResponse> {
  // Rate limiting
  const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'anonymous';
  const rateLimitResult = rateLimit(ip, { windowMs: 60000, maxRequests: 30 });
  
  if (!rateLimitResult.success) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      { 
        status: 429,
        headers: {
          'Retry-After': Math.ceil((rateLimitResult.resetTime - Date.now()) / 1000).toString(),
        }
      }
    );
  }

  try {
    const body = await request.json();
    
    // Validate input with Zod
    const validationResult = classifyRequestSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: validationResult.error.flatten() },
        { status: 400 }
      );
    }
    
    const { text, image_base64, city_hint } = validationResult.data;

    if (!text && !image_base64) {
      return NextResponse.json(
        { error: 'Provide at least text or an image to classify.' },
        { status: 422 }
      );
    }

    const issueIds = getAllIssueIds();
    const cities = getAllCities();

    let extraction;
    let textForClassification = text || '';

    try {
      if (image_base64) {
        // Step 1: Analyze the image. Groq is primary by default (IMAGE_ANALYZER_PRIMARY),
        // and the other provider is used as a fallback.
        let imageAnalysis;
        const primary = getImageAnalyzerPrimary();
        if (primary === 'groq') {
          try {
            imageAnalysis = await analyzeImageGroq(image_base64, text || '');
            incCounter('sunogov_image_analysis_total', 'Image analyses by provider', { provider: 'groq', result: 'success' });
          } catch (groqError) {
            console.error('Groq failed, trying Gemini:', groqError);
            incCounter('sunogov_image_analysis_total', 'Image analyses by provider', { provider: 'groq', result: 'error' });
            imageAnalysis = await analyzeImageGemini(image_base64, text || '');
          }
        } else {
          try {
            imageAnalysis = await analyzeImageGemini(image_base64, text || '');
            incCounter('sunogov_image_analysis_total', 'Image analyses by provider', { provider: 'gemini', result: 'success' });
          } catch (geminiError) {
            console.error('Gemini failed, trying Groq:', geminiError);
            incCounter('sunogov_image_analysis_total', 'Image analyses by provider', { provider: 'gemini', result: 'error' });
            imageAnalysis = await analyzeImageGroq(image_base64, text || '');
          }
        }

        if (!imageAnalysis.is_civic_issue) {
          return NextResponse.json(
            { error: 'This image does not appear to show a civic issue. Please upload a photo of a civic problem (e.g., pothole, broken road, garbage, water issue, etc.).' },
            { status: 422 }
          );
        }

        // Step 2: Combine image description with user text for text classification
        textForClassification = imageAnalysis.description;
        if (text) {
          textForClassification = `${text}\n\n[Image analysis: ${imageAnalysis.description}]`;
        }

        // Step 3: Text AI classifies the text (OpenRouter free route)
        extraction = await classifyText(textForClassification, issueIds, cities);
      } else {
        // Text-only: Text AI classifies directly (OpenRouter free route)
        extraction = await classifyText(textForClassification, issueIds, cities);
      }
    } catch (error: unknown) {
      console.error('Classification error:', error);
      if (error instanceof Error && error.message?.includes('timed out')) {
        return NextResponse.json(
          { error: 'AI classification timed out. Please try again.' },
          { status: 504 }
        );
      }
      if ((error as { status?: number })?.status === 429) {
        return NextResponse.json(
          { error: 'The AI service rate limit was reached. Please try again later.' },
          { status: 429 }
        );
      }
      const message = error instanceof Error ? error.message : 'Unknown error';
      return NextResponse.json(
        { error: `AI classification failed: ${message}` },
        { status: 500 }
      );
    }

    const issueId = extraction.issue_id || '';
    const qwenCity = extraction.city;
    // The city the user picked explicitly always wins over the model's guess.
    let city = city_hint || qwenCity || '';
    const language = extraction.language || 'english';
    const confidence = extraction.confidence || 0;
    const userProvidedCity = !!city_hint;

    if (!issueId) {
      const detail = image_base64
        ? 'This image does not appear to show a civic issue. Please upload a photo of a civic problem (e.g., pothole, broken road, garbage, water issue, etc.).'
        : 'Could not identify a civic issue from your description. Please describe a specific civic problem (e.g., broken road, water supply, garbage collection, etc.).';
      return NextResponse.json({ error: detail }, { status: 422 });
    }

    if (!city) {
      return NextResponse.json(
        { error: 'City could not be determined. Please provide a city_hint in the request.' },
        { status: 422 }
      );
    }

    let issue = resolve(city, issueId);

    if (!issue && confidence < 0.7) {
      issue = resolveWithAlias(city, issueId);
    }

    if (!issue && !userProvidedCity) {
      for (const otherCity of cities) {
        if (otherCity.toLowerCase() !== city.toLowerCase()) {
          issue = resolve(otherCity, issueId);
          if (issue) {
            city = otherCity;
            break;
          }
        }
      }
    }

    if (!issue && !userProvidedCity) {
      for (const otherCity of cities) {
        issue = resolveWithAlias(otherCity, issueId);
        if (issue) {
          city = otherCity;
          break;
        }
      }
    }

    if (!issue) {
      return NextResponse.json(
        {
          error: `Issue '${issueId}' not found for city '${city}'. Please verify the city or describe the issue differently.`,
        },
        { status: 404 }
      );
    }

    const deptData = getDepartment(issue.department_id);
    if (!deptData) {
      return NextResponse.json(
        { error: `Department '${issue.department_id}' not found in knowledge base` },
        { status: 500 }
      );
    }

    const department = {
      name: deptData.department_name,
      reason: issue.why_responsible || '',
      portal: deptData.portal_url,
      helpline: deptData.helpline,
      emergency_helpline: deptData.emergency_helpline,
      app: deptData.mobile_app,
      email: deptData.email,
      office: deptData.office_address,
      hours: deptData.working_hours,
      whatsapp: deptData.whatsapp,
      maps_link: deptData.maps_link,
      official_website: deptData.official_website,
      verification_status: deptData.verification_status,
    };

    const complaint = generateComplaint(
      issue.display_name,
      city,
      deptData.department_name,
      textForClassification
    );

    return NextResponse.json({
      issue_id: issue.issue_id,
      issue_display: issue.display_name,
      city,
      language,
      confidence,
      department,
      requirements: issue.required_info || [],
      priority: issue.emergency_priority || 'Medium',
      tracking: issue.tracking_available || false,
      escalation: issue.escalation,
      complaint,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('Classify error:', message);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
