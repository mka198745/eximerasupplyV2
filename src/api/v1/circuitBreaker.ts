import { Request, Response, NextFunction } from 'express';

export type ApiModule = 'public' | 'wxm' | 'manufacturer' | 'buyer' | 'partner';

interface CircuitBreakerState {
  status: 'closed' | 'open' | 'half_open';
  errorCount: number;
  lastTripTime?: number;
  totalRequests: number;
}

const moduleStates: Record<ApiModule, CircuitBreakerState> = {
  public: { status: 'closed', errorCount: 0, totalRequests: 0 },
  wxm: { status: 'closed', errorCount: 0, totalRequests: 0 },
  manufacturer: { status: 'closed', errorCount: 0, totalRequests: 0 },
  buyer: { status: 'closed', errorCount: 0, totalRequests: 0 },
  partner: { status: 'closed', errorCount: 0, totalRequests: 0 },
};

/**
 * Layer 4: Micro-segmentation Circuit Breaker Guard
 * Protects module endpoints from cascade failures or targeted attacks by isolating faulty modules.
 */
export function circuitBreakerGuard(moduleName: ApiModule) {
  return (req: Request, res: Response, next: NextFunction) => {
    const state = moduleStates[moduleName];
    state.totalRequests++;

    const now = Date.now();

    // Check if open circuit breaker can be reset (30s cooldown)
    if (state.status === 'open') {
      if (state.lastTripTime && now - state.lastTripTime > 30000) {
        state.status = 'half_open';
        state.errorCount = 0;
      } else {
        return res.status(503).json({
          error: `Circuit Breaker Tripped: Module '${moduleName}' is currently isolated for security & health protection.`,
          code: 'CIRCUIT_BREAKER_OPEN',
          module: moduleName,
          retryAfterSeconds: Math.ceil((30000 - (now - (state.lastTripTime || 0))) / 1000)
        });
      }
    }

    // Intercept response to count 5xx server errors
    const originalSend = res.send;
    res.send = function (body?: any): Response {
      if (res.statusCode >= 500) {
        state.errorCount++;
        if (state.errorCount >= 10) { // Trip breaker if >= 10 consecutive server errors
          state.status = 'open';
          state.lastTripTime = Date.now();
        }
      } else if (res.statusCode < 400 && state.status === 'half_open') {
        state.status = 'closed';
        state.errorCount = 0;
      }
      return originalSend.call(this, body);
    };

    next();
  };
}

export function getCircuitBreakerHealth(): Record<ApiModule, CircuitBreakerState> {
  return moduleStates;
}

export function resetCircuitBreaker(moduleName: ApiModule) {
  if (moduleStates[moduleName]) {
    moduleStates[moduleName] = { status: 'closed', errorCount: 0, totalRequests: 0 };
  }
}
