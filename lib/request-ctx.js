// AsyncLocalStorage request context for safe per-user isolation in multi-user Web mode.
// Local single-user & Desktop App modes keep plain base keys (100% backwards-compatible).
import { AsyncLocalStorage } from 'node:async_hooks';

const als = new AsyncLocalStorage();

export function runWithRequestCtx(ctx, fn) {
  return als.run(ctx || {}, fn);
}

export function getRequestCtx() {
  return als.getStore() || {};
}

export function sanitizeUserScopeId(raw) {
  return String(raw || '').toLowerCase().replace(/[^a-z0-9_-]/g, '_').slice(0, 48);
}

export function scopedKvKey(baseKey) {
  const ctx = getRequestCtx();
  if (!ctx.isolatePerUser || !ctx.userId) return baseKey;
  const uid = sanitizeUserScopeId(ctx.userId);
  if (!uid || uid === 'local' || uid === 'api-key') return baseKey;
  return `${baseKey}::u:${uid}`;
}
