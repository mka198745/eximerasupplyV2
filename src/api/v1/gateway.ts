import { Request, Response, NextFunction } from 'express';

// Rate Limiter Memory Store
interface RateLimitRecord {
  count: number;
  resetTime: number;
  blockedUntil?: number;
}

const rateLimitStore = new Map<string, RateLimitRecord>();

// WAF Attack Signatures
const SQLI_PATTERNS = [
  /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE|EXEC|UNION)\b)/i,
  /('|"|;|\/\*|\*\/|--)/,
  /\bOR\b\s+\d+=\d+/i,
  /\bAND\b\s+\d+=\d+/i
];

const XSS_PATTERNS = [
  /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
  /javascript:/gi,
  /onerror\s*=/gi,
  /onload\s*=/gi,
  /<iframe/gi
];

const BAD_BOT_USER_AGENTS = [
  'sqlmap', 'nikto', 'dirbuster', 'nmap', 'masscan', 'zgrab', 'gobuster'
];

export interface WafStats {
  totalScanned: number;
  blockedSqli: number;
  blockedXss: number;
  blockedRateLimit: number;
  blockedBadBots: number;
}

export const wafStats: WafStats = {
  totalScanned: 0,
  blockedSqli: 0,
  blockedXss: 0,
  blockedRateLimit: 0,
  blockedBadBots: 0,
};

/**
 * Layer 1: Edge & Perimeter Defense (WAF + Rate Limiting + Security Headers)
 */
export function edgeWafMiddleware(req: Request, res: Response, next: NextFunction) {
  wafStats.totalScanned++;

  // 1. Security Headers (OWASP Recommended)
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('Content-Security-Policy', "default-src 'self' 'unsafe-inline' 'unsafe-eval' https: data:;");
  res.setHeader('X-Zero-Trust-Gateway', 'EXIMERA-WAF-v1');

  const clientIp = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
  const userAgent = req.headers['user-agent'] || '';

  // 2. Bad Bot Detection
  if (BAD_BOT_USER_AGENTS.some((bot) => userAgent.toLowerCase().includes(bot))) {
    wafStats.blockedBadBots++;
    return res.status(403).json({
      error: 'Access Denied by WAF: Suspicious Automated User Agent',
      code: 'WAF_BOT_BLOCKED',
      timestamp: new Date().toISOString()
    });
  }

  // 3. Rate Limiting (60 requests per minute per IP)
  const now = Date.now();
  let record = rateLimitStore.get(clientIp);

  if (!record || now > record.resetTime) {
    record = { count: 1, resetTime: now + 60000 };
    rateLimitStore.set(clientIp, record);
  } else {
    record.count++;
  }

  if (record.blockedUntil && now < record.blockedUntil) {
    wafStats.blockedRateLimit++;
    return res.status(429).json({
      error: 'Rate Limit Exceeded: IP temporarily quarantined for DDoS prevention.',
      code: 'RATE_LIMIT_EXCEEDED',
      retryAfterSeconds: Math.ceil((record.blockedUntil - now) / 1000)
    });
  }

  if (record.count > 120) { // Hard limit
    record.blockedUntil = now + 180000; // 3 minutes ban
    wafStats.blockedRateLimit++;
    return res.status(429).json({
      error: 'Rate Limit Exceeded: Too many requests. Account/IP temporarily throttled.',
      code: 'RATE_LIMIT_EXCEEDED',
      retryAfterSeconds: 180
    });
  }

  // 4. WAF Input Payload Inspection (SQLi & XSS)
  const payloadString = JSON.stringify(req.body || {}) + ' ' + JSON.stringify(req.query || {});
  
  for (const pattern of SQLI_PATTERNS) {
    if (pattern.test(payloadString)) {
      wafStats.blockedSqli++;
      return res.status(400).json({
        error: 'Security Gate Rejected Input: Potential SQL Injection Detected',
        code: 'WAF_SQLI_TRIGGERED',
        timestamp: new Date().toISOString()
      });
    }
  }

  for (const pattern of XSS_PATTERNS) {
    if (pattern.test(payloadString)) {
      wafStats.blockedXss++;
      return res.status(400).json({
        error: 'Security Gate Rejected Input: Malicious Script Injection (XSS) Detected',
        code: 'WAF_XSS_TRIGGERED',
        timestamp: new Date().toISOString()
      });
    }
  }

  next();
}
