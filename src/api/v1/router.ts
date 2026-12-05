// @ts-nocheck
import { getStore, getStoreAsync } from '../../server/database';
import { Router } from 'express';
import { edgeWafMiddleware, wafStats } from './gateway';
import { extractAuthSessionMiddleware, requireRole, requireMfa, validateAbacContext } from './auth';
import { validateSchema, verifyHmacSignature } from './schema';
import { circuitBreakerGuard, getCircuitBreakerHealth, resetCircuitBreaker } from './circuitBreaker';
import { auditLoggerMiddleware, getAuditLogs, getSecurityAlerts } from './auditLogger';
import { getProducerDbStatus } from '../../panels/producer/database.config';
import { getBuyerDbStatus } from '../../panels/buyer/database.config';
import { getPartnerDbStatus } from '../../panels/partner/database.config';

export const apiV1Router: any = Router();

// -------------------------------------------------------------
// Global Middleware Pipeline (Layers 1, 2, 5)
// -------------------------------------------------------------
apiV1Router.use(edgeWafMiddleware);              // Layer 1: Edge WAF & Rate Limiting
apiV1Router.use((req: any, res: any, next: any) => { void extractAuthSessionMiddleware(req, res, next); });    // Layer 2: HttpOnly Session Authentication
apiV1Router.use(auditLoggerMiddleware);          // Layer 5: Immutable Audit Logger & Anomaly Detection

// -------------------------------------------------------------
// Health & Architecture Check Endpoint
// -------------------------------------------------------------
apiV1Router.get('/health', (req, res) => {
  res.json({
    status: 'online',
    architecture: 'Zero-Trust Layered API Architecture v1.0',
    timestamp: new Date().toISOString(),
    databases: {
      wxm_cms_db: { status: 'connected', engine: 'SQLite', isolated: false },
      'sqlite:producer': getProducerDbStatus(),
      'sqlite:buyer': getBuyerDbStatus(),
      'sqlite:partner': getPartnerDbStatus()
    }
  });
});

// -------------------------------------------------------------
// Authentication Endpoints (/api/v1/auth)
// -------------------------------------------------------------
// Authentication is centralized in /api/storage/login (SQLite sessions).
apiV1Router.post('/auth/login', (_req,res) => res.status(410).json({error:'Use /api/storage/login with a provisioned account.'}));
apiV1Router.post('/auth/logout', (_req,res) => res.status(410).json({error:'Use /api/storage/logout.'}));

// -------------------------------------------------------------
// Public Edge Routes (/api/v1/public/*)
// -------------------------------------------------------------
apiV1Router.get('/public/catalog', circuitBreakerGuard('public'), (req, res) => {
  res.json({
    success: true,
    servedFromCDN: false,
    engine: 'SQLite',
    data: getStore().records('catalog')
  });
});

// -------------------------------------------------------------
// WXM Admin & CMS Isolated API Routes (/api/v1/wxm/*)
// -------------------------------------------------------------
apiV1Router.get(
  '/wxm/settings',
  requireRole(['admin']),
  circuitBreakerGuard('wxm'),
  async (req, res) => {
    const store = await getStoreAsync();
    const rows = await store.rows();
    res.json({
      success: true,
      module: 'WXM CMS Management',
      settings: Object.fromEntries(rows.filter(row=>row.key.startsWith('wxm_')).map(row=>{
        let value:unknown;try{value=JSON.parse(row.value);}catch{value=row.value;}return [row.key,value];
      }))
    });
  }
);

// -------------------------------------------------------------
// Üretici Paneli Isolated API Routes (/api/v1/manufacturer/*)
// -------------------------------------------------------------
apiV1Router.get(
  '/manufacturer/products',
  requireRole(['manufacturer', 'admin']),
  validateAbacContext,
  circuitBreakerGuard('manufacturer'),
  (req, res) => {
    res.json({
      success: true,
      isolatedDatabase: 'sqlite:producer',
      data: getStore().records('producer:products',req.user?.role==='admin'?undefined:req.user?.id)
    });
  }
);

apiV1Router.post(
  '/manufacturer/quotes/respond',
  requireRole(['manufacturer', 'admin']),
  validateAbacContext,
  requireMfa,
  verifyHmacSignature,
  validateSchema({
    rfqId: { type: 'string', required: true },
    offeredPriceUsd: { type: 'number', required: true, min: 1 },
    leadTimeDays: { type: 'number', required: true, min: 1 }
  }),
  circuitBreakerGuard('manufacturer'),
  (req, res) => {
    res.json({
      success: true,
      message: 'Quote response recorded in sqlite:producer with HMAC signature verification.',
      quoteId: getStore().addRecord('producer:quotes',req.body,req.user!.id),
      data: req.body
    });
  }
);

// -------------------------------------------------------------
// Alıcı Paneli Isolated API Routes (/api/v1/buyer/*)
// -------------------------------------------------------------
apiV1Router.get(
  '/buyer/rfqs',
  requireRole(['buyer', 'admin']),
  validateAbacContext,
  circuitBreakerGuard('buyer'),
  (req, res) => {
    res.json({
      success: true,
      isolatedDatabase: 'sqlite:buyer',
      data: getStore().records('buyer:rfqs',req.user?.role==='admin'?undefined:req.user?.id)
    });
  }
);

apiV1Router.post(
  '/buyer/rfqs/create',
  requireRole(['buyer', 'admin']),
  validateAbacContext,
  validateSchema({
    title: { type: 'string', required: true, minLength: 5, maxLength: 100 },
    hsCode: { type: 'string', required: true, minLength: 4 },
    targetQuantity: { type: 'number', required: true, min: 1 }
  }),
  circuitBreakerGuard('buyer'),
  (req, res) => {
    res.json({
      success: true,
      message: 'RFQ created in sqlite:buyer.',
      rfqId: getStore().addRecord('buyer:rfqs',req.body,req.user!.id),
      data: req.body
    });
  }
);

// -------------------------------------------------------------
// Partner Paneli Isolated API Routes (/api/v1/partner/*)
// -------------------------------------------------------------
apiV1Router.get(
  '/partner/services',
  requireRole(['partner', 'admin']),
  validateAbacContext,
  circuitBreakerGuard('partner'),
  (req, res) => {
    res.json({
      success: true,
      isolatedDatabase: 'sqlite:partner',
      data: getStore().records('partner:services',req.user?.role==='admin'?undefined:req.user?.id)
    });
  }
);

// -------------------------------------------------------------
// Security Dashboard & SIEM Monitor (/api/v1/security/*)
// -------------------------------------------------------------
apiV1Router.get('/security/status', requireRole(['admin']), (req, res) => {
  res.json({
    success: true,
    securityFramework: 'EXIMERA Zero-Trust Perimeter & Micro-segmentation API Engine',
    wafStats,
    circuitBreakers: getCircuitBreakerHealth(),
    activeAlerts: getSecurityAlerts(),
    auditLogsSample: getAuditLogs().slice(0, 20)
  });
});

apiV1Router.post('/security/circuit-breaker/reset', requireRole(['admin']), (req, res) => {
  const { moduleName } = req.body;
  if (moduleName) {
    resetCircuitBreaker(moduleName);
    res.json({ success: true, message: `Circuit breaker for module '${moduleName}' has been reset to closed state.` });
  } else {
    res.status(400).json({ error: 'moduleName is required' });
  }
});
