export const AUDIT_MESSAGE = 'wxm:performance-sample:v1';
export const HISTORY_KEY = 'wxm_performance_history_v1';
export type MetricName = 'LCP' | 'CLS' | 'INP' | 'FCP' | 'TTFB';
export type MetricValues = Partial<Record<MetricName, number>>;
export interface ResourceSample {
  name: string;
  kind: string;
  duration: number;
  transfer: number | null;
  encoded: number | null;
  decoded: number | null;
}
export interface AuditSample {
  path: string;
  capturedAt: string;
  viewport: { width: number; height: number; dpr: number };
  metrics: MetricValues;
  supported: string[];
  navigation: { duration: number | null; domContentLoaded: number | null; responseStatus: number | null; type: string } | null;
  resources: ResourceSample[];
  resourceTimingBufferFull: boolean;
  document: { title: string; description: string; canonical: string; viewport: string; h1Count: number; imageCount: number; missingAlt: number; brokenImages: number; fontStatus: string };
}
export interface AuditRecord {
  id: string;
  profile: 'desktop' | 'mobile';
  startedAt: string;
  sample: AuditSample;
}

/** Only public same-origin paths. No arbitrary external URLs or admin/API calls. */
export function publicAuditPath(value: string, origin: string): string | null {
  try {
    if (!value.startsWith('/') || value.startsWith('//') || /[\\\u0000-\u0020]/.test(value)) return null;
    const url = new URL(value, origin);
    const pathname = decodeURIComponent(url.pathname);
    if (url.origin !== origin || /\.(?:php|json|xml|zip|pdf)$/i.test(pathname) || /^\/(?:wxm|admin|login|api|php)(?:\/|$)/i.test(pathname)) return null;
    url.searchParams.delete('__wxm_audit');
    return url.pathname + url.search;
  } catch { return null; }
}

export function metricRating(name: MetricName, value: number | undefined): 'good' | 'needs-improvement' | 'poor' | 'unavailable' {
  if (value === undefined || !Number.isFinite(value) || value < 0) return 'unavailable';
  const thresholds: Record<MetricName, [number, number]> = {
    LCP: [2500, 4000], CLS: [0.1, 0.25], INP: [200, 500], FCP: [1800, 3000], TTFB: [800, 1800]
  };
  const [good, poor] = thresholds[name];
  return value <= good ? 'good' : value <= poor ? 'needs-improvement' : 'poor';
}
export function resourceTotals(resources: ResourceSample[]) {
  return resources.reduce((sum, resource) => ({
    transfer: sum.transfer + (resource.transfer ?? 0),
    encoded: sum.encoded + (resource.encoded ?? 0),
    decoded: sum.decoded + (resource.decoded ?? 0),
    unknown: sum.unknown + (resource.encoded === null ? 1 : 0)
  }), { transfer: 0, encoded: 0, decoded: 0, unknown: 0 });
}
export function readHistory(raw: string | null): AuditRecord[] {
  try {
    const records: unknown = JSON.parse(raw || '[]');
    return Array.isArray(records) ? records.filter((r): r is AuditRecord =>
      !!r && typeof r.id === 'string' && ['desktop', 'mobile'].includes(r.profile) &&
      typeof r.startedAt === 'string' && isAuditSample(r.sample)
    ).slice(0, 20) : [];
  } catch { return []; }
}
export function isAuditSample(value: unknown): value is AuditSample {
  if (!value || typeof value !== 'object') return false;
  const s = value as AuditSample;
  const number = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
  const nullable = (v: unknown) => v === null || number(v);
  return typeof s.path === 'string' && typeof s.capturedAt === 'string' &&
    !!s.viewport && number(s.viewport.width) && number(s.viewport.height) && number(s.viewport.dpr) &&
    !!s.metrics && typeof s.metrics === 'object' && Object.entries(s.metrics).every(([k, v]) => ['LCP', 'CLS', 'INP', 'FCP', 'TTFB'].includes(k) && number(v)) &&
    Array.isArray(s.supported) && s.supported.every(v => typeof v === 'string') &&
    (s.navigation === null || (!!s.navigation && nullable(s.navigation.duration) && nullable(s.navigation.domContentLoaded) && nullable(s.navigation.responseStatus) && typeof s.navigation.type === 'string')) &&
    typeof s.resourceTimingBufferFull === 'boolean' && Array.isArray(s.resources) && s.resources.every(r =>
      r && typeof r.name === 'string' && typeof r.kind === 'string' && number(r.duration) && nullable(r.transfer) && nullable(r.encoded) && nullable(r.decoded)
    ) && !!s.document && ['title', 'description', 'canonical', 'viewport', 'fontStatus'].every(k => typeof s.document[k as keyof typeof s.document] === 'string') &&
    ['h1Count', 'imageCount', 'missingAlt', 'brokenImages'].every(k => number(s.document[k as keyof typeof s.document]));
}
