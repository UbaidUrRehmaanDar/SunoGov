import { NextRequest, NextResponse } from 'next/server';
import { renderMetrics } from '@/lib/metrics';

// Metrics must be rendered per scrape; a cached build-time snapshot would be empty.
export const dynamic = 'force-dynamic';

// Prometheus scrape endpoint (see monitoring/prometheus.yml).
export async function GET(request: NextRequest) {
  const token = process.env.METRICS_TOKEN;
  if (token) {
    const auth = request.headers.get('authorization');
    if (auth !== `Bearer ${token}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  return new NextResponse(renderMetrics(), {
    status: 200,
    headers: { 'Content-Type': 'text/plain; version=0.0.4; charset=utf-8' },
  });
}
