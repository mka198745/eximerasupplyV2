import { getStore, getStoreAsync } from '../../server/database';
import { cookie } from '../../server/storageRouter';
import { Request, Response, NextFunction } from 'express';

export type UserRole = 'public' | 'buyer' | 'manufacturer' | 'partner' | 'editor' | 'admin';

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  tenantId?: string;
  mfaVerified: boolean;
  ipAddress: string;
}

// Extend Express Request object
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

/**
 * Layer 2: HttpOnly Session Token Cookie Extractor
 */
export async function extractAuthSessionMiddleware(req: Request, res: Response, next: NextFunction) {
  const store=await getStoreAsync();
  const sessionUser=await store.session(cookie(req,'wxm_session'));
  const user=sessionUser;
  req.user=user ? {id:user.id,email:user.username,role:user.role as UserRole,mfaVerified:false,ipAddress:req.ip||''} : {id:'guest',email:'',role:'public',mfaVerified:false,ipAddress:req.ip||''};

  next();
}

/**
 * Role-Based Access Control (RBAC) Guard
 */
export function requireRole(allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const userRole = req.user?.role || 'public';
    
    if (allowedRoles.includes('public') || allowedRoles.includes(userRole) || userRole === 'admin') {
      return next();
    }

    return res.status(403).json({
      error: `Access Denied (RBAC): Required role [${allowedRoles.join(', ')}], current role is [${userRole}].`,
      code: 'INSUFFICIENT_ROLE_PERMISSIONS',
      timestamp: new Date().toISOString()
    });
  };
}

/**
 * Attribute-Based Access Control (ABAC) Context Guard
 */
export function validateAbacContext(req: Request, res: Response, next: NextFunction) {
  const user = req.user;
  
  if (!user) {
    return res.status(401).json({ error: 'Unauthenticated Request', code: 'AUTH_REQUIRED' });
  }

  // Example ABAC Rule: Multi-Tenant Data Binding
  const targetTenant = (req.query.tenantId as string) || (req.body?.tenantId as string);
  if (targetTenant && user.role !== 'admin' && user.tenantId && targetTenant !== user.tenantId) {
    return res.status(403).json({
      error: 'Security Gate Rejected Request (ABAC): Cross-tenant data access attempt blocked.',
      code: 'ABAC_TENANT_MISMATCH',
      timestamp: new Date().toISOString()
    });
  }

  next();
}

/**
 * MFA / 2FA Enforcement Guard for Sensitive Actions
 */
export function requireMfa(req: Request, res: Response, next: NextFunction) {
  if (req.user?.role === 'admin' || req.user?.mfaVerified) {
    return next();
  }

  return res.status(403).json({
    error: 'Multi-Factor Authentication (MFA) Required for this High-Security Operation.',
    code: 'MFA_VERIFICATION_REQUIRED',
    timestamp: new Date().toISOString()
  });
}
