import { onCLS, onFCP, onINP, onLCP, onTTFB } from 'web-vitals';
import { AUDIT_MESSAGE, type AuditSample, type MetricValues, type ResourceSample } from './model';

/** Runs only inside an explicitly requested same-origin audit frame, never for visitors. */
export function startPerformanceCollector() {
  const token = new URLSearchParams(location.search).get('__wxm_audit');
  if (!token || !/^[a-zA-Z0-9-]{8,100}$/.test(token) || window.parent === window) return;
  try { if (window.parent.location.origin !== location.origin) return; } catch { return; }
  const metrics: MetricValues = {};
  const cleanPath = new URL(location.href);
  cleanPath.searchParams.delete('__wxm_audit');
  let bufferFull = false;
  performance.setResourceTimingBufferSize(3000);
  performance.addEventListener('resourcetimingbufferfull', () => { bufferFull = true; });
  const options = { reportAllChanges: true };
  onLCP(m => { metrics.LCP = m.value; }, options);
  onCLS(m => { metrics.CLS = m.value; }, options);
  onINP(m => { metrics.INP = m.value; }, options);
  onFCP(m => { metrics.FCP = m.value; });
  onTTFB(m => { metrics.TTFB = m.value; });

  function resource(entry: PerformanceResourceTiming): ResourceSample {
    // Missing Timing-Allow-Origin and cache hits must not be reported as a
    // successfully downloaded zero-byte resource. Encoded body size disambiguates cache.
    const bodyKnown = entry.encodedBodySize > 0;
    const url = new URL(entry.name, location.origin);
    return {
      name: url.origin === location.origin ? url.pathname : url.origin + url.pathname,
      kind: entry.entryType === 'navigation' ? 'document' : entry.initiatorType,
      duration: entry.duration,
      transfer: entry.transferSize > 0 ? entry.transferSize : bodyKnown ? 0 : null,
      encoded: bodyKnown ? entry.encodedBodySize : null,
      decoded: bodyKnown ? entry.decodedBodySize : null
    };
  }
  function report() {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    const images = Array.from(document.images);
    const sample: AuditSample = {
      path: cleanPath.pathname + cleanPath.search,
      capturedAt: new Date().toISOString(),
      viewport: { width: window.innerWidth, height: window.innerHeight, dpr: window.devicePixelRatio },
      metrics: { ...metrics },
      supported: typeof PerformanceObserver === 'undefined' ? [] : [...PerformanceObserver.supportedEntryTypes],
      navigation: nav ? {
        duration: nav.loadEventEnd > 0 ? nav.loadEventEnd - nav.startTime : null,
        domContentLoaded: nav.domContentLoadedEventEnd > 0 ? nav.domContentLoadedEventEnd - nav.startTime : null,
        responseStatus: nav.responseStatus > 0 ? nav.responseStatus : null,
        type: nav.type
      } : null,
      resources: [...(nav ? [resource(nav)] : []), ...resources.map(resource)],
      resourceTimingBufferFull: bufferFull,
      document: {
        title: document.title,
        description: document.querySelector<HTMLMetaElement>('meta[name="description"]')?.content || '',
        canonical: document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href || '',
        viewport: document.querySelector<HTMLMetaElement>('meta[name="viewport"]')?.content || '',
        h1Count: document.querySelectorAll('h1').length,
        imageCount: images.length,
        missingAlt: images.filter(img => !img.hasAttribute('alt')).length,
        brokenImages: images.filter(img => img.complete && !!img.currentSrc && img.naturalWidth === 0).length,
        fontStatus: document.fonts?.status || 'unavailable'
      }
    };
    window.parent.postMessage({ type: AUDIT_MESSAGE, token, sample }, location.origin);
  }
  // Keep the sampled document stable and avoid creating real form submissions
  // while a user tests responsiveness inside the audit frame.
  document.addEventListener('submit', event => {
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  document.addEventListener('click', event => {
    const anchor = (event.target as Element | null)?.closest?.('a');
    const href = anchor?.getAttribute('href');
    if (href && !href.startsWith('#')) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  const interval = window.setInterval(report, 1000);
  const stop = () => { window.clearInterval(interval); window.removeEventListener('message', receive); };
  function receive(event: MessageEvent) {
    if (event.source !== window.parent || event.origin !== location.origin || event.data?.token !== token) return;
    if (event.data?.type === 'wxm:performance-stop') { report(); stop(); }
  }
  window.addEventListener('message', receive);
  window.addEventListener('pagehide', stop, { once: true });
  // Safety cutoff if the dashboard disappears or never sends a stop command.
  window.setTimeout(stop, 120_000);
}
