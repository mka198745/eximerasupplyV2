import { getStore, getStoreAsync } from '../../server/database';
import { Request, Response, NextFunction } from 'express';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  clientIp: string;
  userId: string;
  userRole: string;
  method: string;
  path: string;
  statusCode: number;
  responseTimeMs: number;
  anomalyDetected: boolean;
  securityFlags: string[];
}


const userRequestCounts = new Map<string, { count: number; windowStart: number }>();



/**
 * Layer 5: Immutable Audit Logger & Anomaly Detection Engine
 */
export function auditLoggerMiddleware(req: Request, res: Response, next: NextFunction) {
  const startTime = Date.now();
  const requestId = 'req_' + Math.random().toString(36).substring(2, 11);

  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const clientIp = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
    const userId = req.user?.id || 'usr_guest';
    const userRole = req.user?.role || 'public';

    // Anomaly Detection Rule: >25 requests within 10 seconds from same IP/User
    let anomalyDetected = false;
    const securityFlags: string[] = [];

    const now = Date.now();
    const userTracker = userRequestCounts.get(clientIp) || { count: 0, windowStart: now };

    if (now - userTracker.windowStart > 10000) {
      userTracker.count = 1;
      userTracker.windowStart = now;
    } else {
      userTracker.count++;
    }

    userRequestCounts.set(clientIp, userTracker);

    if (userTracker.count > 25) {
      anomalyDetected = true;
      securityFlags.push('HIGH_FREQUENCY_SPIKE_DETECTED');
      
      void (async () => {
        const store = await getStoreAsync();
        store.addRecord('api:security-alert', {
          timestamp: new Date().toISOString(),
          message: `Anomalous API Spike: IP [${clientIp}] sent ${userTracker.count} requests in <10 seconds on ${req.method} ${req.path}`,
          severity: userTracker.count > 40 ? 'critical' : 'high'
        });
      })();
    }

    if (res.statusCode >= 400) {
      securityFlags.push(`HTTP_${res.statusCode}_RESPONSE`);
    }

    const logEntry: AuditLogEntry = {
      id: requestId,
      timestamp: new Date().toISOString(),
      clientIp,
      userId,
      userRole,
      method: req.method,
      path: req.originalUrl || req.path,
      statusCode: res.statusCode,
      responseTimeMs: duration,
      anomalyDetected,
      securityFlags
    };

    try { getStore().addRecord('api:audit',logEntry); } catch(error) {console.error('Audit persistence failed',error);}
  });

  next();
}

export async function getAuditLogs(): Promise<AuditLogEntry[]> {
  const store = await getStoreAsync();
  const logs = await store.records<AuditLogEntry>('api:audit');
  return logs.slice(0,200);
}

export async function getSecurityAlerts() {
  const store = await getStoreAsync();
  const alerts = await store.records('api:security-alert');
  return alerts.slice(0,50);
}
