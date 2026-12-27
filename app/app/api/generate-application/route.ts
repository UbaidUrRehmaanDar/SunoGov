import { NextRequest, NextResponse } from 'next/server';
import { resolve, getDepartment } from '@/lib/kb';
import { generateFormalLetter } from '@/lib/formal-letter';
import { generateApplicationSchema } from '@/lib/validation';
import { rateLimit } from '@/lib/rate-limit';

export async function POST(request: NextRequest) {
  // Rate limiting
  const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'anonymous';
  const rateLimitResult = rateLimit(ip, { windowMs: 60000, maxRequests: 20 });
  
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
    const validationResult = generateApplicationSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: validationResult.error.flatten() },
        { status: 400 }
      );
    }
    
    const {
      issue_id,
      city,
      user_name,
      user_address,
      user_phone,
      user_description,
      language = 'english',
      cnic,
      landmark,
      previous_complaint_id,
      supporting_info,
    } = validationResult.data;

    // Look up issue in KB
    const issueData = resolve(city, issue_id);
    if (!issueData) {
      return NextResponse.json(
        { error: `Issue '${issue_id}' not found for city '${city}'` },
        { status: 404 }
      );
    }

    // Get department info
    const deptId = issueData.department_id;
    if (!deptId) {
      return NextResponse.json(
        { error: 'Issue data missing department_id' },
        { status: 500 }
      );
    }

    const deptData = getDepartment(deptId);
    if (!deptData) {
      return NextResponse.json(
        { error: `Department '${deptId}' not found in knowledge base` },
        { status: 500 }
      );
    }

    // Extract required fields
    const issueDisplay = issueData.display_name || issue_id;
    const departmentName = deptData.department_name || '';
    const officerTitle = deptData.officer_title || `The Head of Department, ${departmentName}`;
    const officeAddress = deptData.office_address || '';

    // Build additional context
    const additionalContext: Record<string, string> = {};
    if (cnic) additionalContext.cnic = cnic;
    if (landmark) additionalContext.landmark = landmark;
    if (previous_complaint_id) additionalContext.previousComplaintId = previous_complaint_id;
    if (supporting_info) additionalContext.supportingInfo = supporting_info;

    // Generate letter using Qwen
    try {
      const result = await generateFormalLetter({
        issueDisplay,
        city,
        departmentName,
        officerTitle,
        officeAddress,
        userName: user_name,
        userAddress: user_address,
        userPhone: user_phone,
        userDescription: user_description,
        language,
        additionalContext: Object.keys(additionalContext).length > 0 ? additionalContext : undefined,
      });

      return NextResponse.json({
        letter: result.letter,
        metadata: result.metadata,
      });
    } catch (error: unknown) {
      if ((error as { status?: number })?.status === 429) {
        return NextResponse.json(
          { error: 'The AI service rate limit was reached. Please try again later.' },
          { status: 429 }
        );
      }
      const message = error instanceof Error ? error.message : 'Unknown error';
      console.error('Letter generation error:', message);
      return NextResponse.json(
        { error: `Failed to generate application letter: ${message}` },
        { status: 500 }
      );
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('Generate application error:', message);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
