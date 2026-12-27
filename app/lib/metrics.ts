// Lightweight in-memory Prometheus metrics for SunoGov API routes.
// Good enough for the course observability lab (W13). For production use a
// shared store (Redis) so metrics are correct across replicas.

type LabelMap = Record<string, string>;

interface Counter {
  name: string;
  help: string;
  values: Map<string, number>;
}

const counters = new Map<string, Counter>();

const DURATION_BUCKETS_MS = [100, 250, 500, 1000, 2000, 3000, 5000, 10000];
const durationState = new Map<string, { sum: number; count: number; buckets: number[] }>();

function labelKey(labels: LabelMap): string {
  const entries = Object.entries(labels).sort(([a], [b]) => a.localeCompare(b));
  return entries.map(([k, v]) => `${k}="${String(v).replace(/"/g, '\\"')}"`).join(',');
}

export function incCounter(name: string, help: string, labels: LabelMap = {}, by = 1): void {
  let counter = counters.get(name);
  if (!counter) {
    counter = { name, help, values: new Map() };
    counters.set(name, counter);
  }
  const key = labelKey(labels);
  counter.values.set(key, (counter.values.get(key) || 0) + by);
}

export function observeRequest(route: string, status: number, durationMs: number): void {
  incCounter('sunogov_http_requests_total', 'Total HTTP requests', {
    route,
    status: String(status),
  });

  const key = labelKey({ route });
  let state = durationState.get(key);
  if (!state) {
    state = { sum: 0, count: 0, buckets: DURATION_BUCKETS_MS.map(() => 0) };
    durationState.set(key, state);
  }
  state.sum += durationMs;
  state.count += 1;
  DURATION_BUCKETS_MS.forEach((le, i) => {
    if (durationMs <= le) state!.buckets[i] += 1;
  });
}

export function renderMetrics(): string {
  const lines: string[] = [];
  for (const counter of counters.values()) {
    lines.push(`# HELP ${counter.name} ${counter.help}`);
    lines.push(`# TYPE ${counter.name} counter`);
    for (const [key, value] of counter.values) {
      lines.push(`${counter.name}{${key}} ${value}`);
    }
  }

  lines.push('# HELP sunogov_http_request_duration_ms Request duration in milliseconds (histogram)');
  lines.push('# TYPE sunogov_http_request_duration_ms histogram');
  for (const [key, state] of durationState) {
    DURATION_BUCKETS_MS.forEach((le, i) => {
      lines.push(`sunogov_http_request_duration_ms_bucket{${key},le="${le}"} ${state.buckets[i]}`);
    });
    lines.push(`sunogov_http_request_duration_ms_bucket{${key},le="+Inf"} ${state.count}`);
    lines.push(`sunogov_http_request_duration_ms_sum{${key}} ${state.sum}`);
    lines.push(`sunogov_http_request_duration_ms_count{${key}} ${state.count}`);
  }

  return lines.join('\n') + '\n';
}
