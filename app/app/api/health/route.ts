import { NextResponse } from 'next/server';
import { getEnvSummary } from '@/lib/env';

// Health must reflect the live process, never a build-time snapshot.
export const dynamic = 'force-dynamic';

const startedAt = Date.now();

// Liveness + readiness probe for Kubernetes. Also used by Docker HEALTHCHECK.
export async function GET() {
  const deps = getEnvSummary();
  return NextResponse.json({
    status: 'ok',
    service: 'sunogov',
    version: process.env.npm_package_version || '1.0.0',
    uptime_seconds: Math.round((Date.now() - startedAt) / 1000),
    timestamp: new Date().toISOString(),
    dependencies: deps,
  });
}
