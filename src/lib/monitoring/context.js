import { AsyncLocalStorage } from 'node:async_hooks';

const correlationStorage = new AsyncLocalStorage();

export function runWithCorrelation(ctx, fn) {
  return correlationStorage.run(ctx, fn);
}

export function getCorrelationContext() {
  return correlationStorage.getStore() || {};
}

export function getCorrelationId() {
  return correlationStorage.getStore()?.correlationId || null;
}
