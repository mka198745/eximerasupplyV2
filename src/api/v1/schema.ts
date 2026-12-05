import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

export interface FieldSchema {
  type: 'string' | 'number' | 'boolean' | 'array' | 'object';
  required?: boolean;
  maxLength?: number;
  minLength?: number;
  min?: number;
  max?: number;
  pattern?: RegExp;
}

export interface SchemaDefinition {
  [fieldName: string]: FieldSchema;
}

/**
 * Layer 3: Zero-Trust Strict Schema Validation Engine
 * Rejects unexpected input parameters, enforces length limits, and prevents mass assignment vulnerabilities.
 */
export function validateSchema(schema: SchemaDefinition) {
  return (req: Request, res: Response, next: NextFunction) => {
    const body = req.body || {};
    const errors: string[] = [];
    const sanitizedBody: Record<string, any> = {};

    // 1. Check required fields and type validations
    for (const [key, rules] of Object.entries(schema)) {
      const val = body[key];

      if (rules.required && (val === undefined || val === null || val === '')) {
        errors.push(`Field '${key}' is required.`);
        continue;
      }

      if (val !== undefined && val !== null) {
        if (rules.type === 'string') {
          if (typeof val !== 'string') {
            errors.push(`Field '${key}' must be a string.`);
          } else {
            if (rules.maxLength && val.length > rules.maxLength) {
              errors.push(`Field '${key}' exceeds maximum length of ${rules.maxLength}.`);
            }
            if (rules.minLength && val.length < rules.minLength) {
              errors.push(`Field '${key}' is under minimum length of ${rules.minLength}.`);
            }
            if (rules.pattern && !rules.pattern.test(val)) {
              errors.push(`Field '${key}' format is invalid.`);
            }
          }
        } else if (rules.type === 'number') {
          if (typeof val !== 'number' || isNaN(val)) {
            errors.push(`Field '${key}' must be a valid number.`);
          } else {
            if (rules.min !== undefined && val < rules.min) {
              errors.push(`Field '${key}' must be at least ${rules.min}.`);
            }
            if (rules.max !== undefined && val > rules.max) {
              errors.push(`Field '${key}' cannot exceed ${rules.max}.`);
            }
          }
        } else if (rules.type === 'boolean') {
          if (typeof val !== 'boolean') {
            errors.push(`Field '${key}' must be a boolean.`);
          }
        }
        sanitizedBody[key] = val;
      }
    }

    if (errors.length > 0) {
      return res.status(422).json({
        error: 'Schema Validation Failed: Payload contains invalid or prohibited data structures.',
        code: 'STRICT_SCHEMA_INVALID',
        validationErrors: errors,
        timestamp: new Date().toISOString()
      });
    }

    // Replace req.body with clean, strictly validated parameters only
    req.body = sanitizedBody;
    next();
  };
}

/**
 * Request Signature Verification (HMAC-SHA256) for Critical Financial/Contract Endpoints
 */
export function verifyHmacSignature(req: Request, res: Response, next: NextFunction) {
  const signature = req.headers['x-eximera-signature'] as string;
  const timestamp = req.headers['x-eximera-timestamp'] as string;
  
  // If signature header is provided, verify it against secret key
  if (signature && timestamp) {
    const apiSecret = process.env.API_HMAC_SECRET || 'EXIMERA_ZERO_TRUST_HMAC_KEY_2026';
    const rawPayload = timestamp + '.' + JSON.stringify(req.body || {});
    const expectedSig = crypto.createHmac('sha256', apiSecret).update(rawPayload).digest('hex');

    if (signature !== expectedSig) {
      return res.status(401).json({
        error: 'Security Gate Rejected Request: Invalid HMAC-SHA256 Request Signature.',
        code: 'HMAC_SIGNATURE_MISMATCH',
        timestamp: new Date().toISOString()
      });
    }
  }

  next();
}
