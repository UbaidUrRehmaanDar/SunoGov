import { NextResponse } from 'next/server';
import { getIssuesForCity } from '@/lib/kb';

export async function GET(
  request: Request,
  { params }: { params: { city: string } }
) {
  const city = decodeURIComponent(params.city);
  const issues = getIssuesForCity(city);

  if (!issues || issues.length === 0) {
    return NextResponse.json(
      { error: `No issues found for city '${city}'` },
      { status: 404 }
    );
  }

  const result = issues.map((issue) => ({
    issue_id: issue.issue_id,
    display_name: issue.display_name,
    department_id: issue.department_id,
  }));

  return NextResponse.json(result);
}
