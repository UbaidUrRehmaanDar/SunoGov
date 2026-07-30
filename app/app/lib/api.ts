import type { ClassifyRequest, ClassifyResponse, ApplicationRequest, ApplicationResponse } from "./types";

export async function classifyIssue(req: ClassifyRequest): Promise<ClassifyResponse> {
  const response = await fetch(`/api/classify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const detail = body?.error || body?.detail || `Request failed (${response.status})`;
    throw new Error(detail);
  }

  return response.json();
}

export async function generateApplication(req: ApplicationRequest): Promise<ApplicationResponse> {
  const response = await fetch(`/api/generate-application`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const detail = body?.error || body?.detail || `Request failed (${response.status})`;
    throw new Error(detail);
  }

  return response.json();
}
