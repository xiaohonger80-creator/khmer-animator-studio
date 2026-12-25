// Optional Zero-Dependency Redis Adapter (supports REDIS_URL RESP TCP/TLS or Upstash REDIS_REST_URL).
// Falls back cleanly to null/no-op when unconfigured or unreachable so single-node local mode needs zero setup.
import net from 'node:net';
import tls from 'node:tls';

const CMD_TIMEOUT_MS = 1800;

function encodeResp(args) {
  const parts = [Buffer.from(`*${args.length}\r\n`)];
  for (const a of args) {
    const b = Buffer.isBuffer(a) ? a : Buffer.from(String(a), 'utf8');
    parts.push(Buffer.from(`$${b.length}\r\n`), b, Buffer.from('\r\n'));
  }
  return Buffer.concat(parts);
}

function tryParseResp(buf) {
  if (!buf.length) return null;
  const prefix = buf[0];
  const crlf = buf.indexOf('\r\n');
  if (crlf < 0) return null;

  const line = buf.subarray(1, crlf).toString('utf8');
  if (prefix === 43) return { value: line, rest: buf.subarray(crlf + 2) }; // +simple
  if (prefix === 58) return { value: Number(line), rest: buf.subarray(crlf + 2) }; // :int
  if (prefix === 45) return { error: new Error(line), rest: buf.subarray(crlf + 2) }; // -err
  if (prefix === 36) { // $bulk
    const len = Number(line);
    if (len < 0) return { value: null, rest: buf.subarray(crlf + 2) };
    const end = crlf + 2 + len;
    if (buf.length < end + 2) return null;
    return { value: buf.subarray(crlf + 2, end), rest: buf.subarray(end + 2) };
  }
  return { error: new Error('Unsupported RESP reply: ' + line), rest: buf.subarray(crlf + 2) };
}

function readConfig() {
  const restUrl = (process.env.REDIS_REST_URL || '').trim().replace(/\/$/, '');
  const restToken = (process.env.REDIS_REST_TOKEN || '').trim();
  if (restUrl && restToken) return { mode: 'rest', restUrl, restToken };
  const rawUrl = (process.env.REDIS_URL || '').trim();
  if (rawUrl) {
    try {
      const u = new URL(rawUrl);
      if (u.protocol === 'redis:' || u.protocol === 'rediss:') {
        return {
          mode: 'resp',
          host: u.hostname,
          port: Number(u.port) || 6379,
          tls: u.protocol === 'rediss:',
          username: u.username ? decodeURIComponent(u.username) : '',
          password: u.password ? decodeURIComponent(u.password) : '',
          db: u.pathname && u.pathname.length > 1 ? Number(u.pathname.slice(1)) || 0 : 0,
        };
      }
    } catch { /* ignore malformed URL */ }
  }
  return null;
}

let lastFailAt = 0;
async function respCommand(cfg, args) {
  if (Date.now() - lastFailAt < 5000) return null;
  const setup = [];
  if (cfg.password) {
    setup.push(cfg.username ? ['AUTH', cfg.username, cfg.password] : ['AUTH', cfg.password]);
  }
  if (cfg.db > 0) setup.push(['SELECT', String(cfg.db)]);
  const queue = [...setup, args];

  return await new Promise((resolve) => {
    let settled = false;
    let buf = Buffer.alloc(0);
    let idx = 0;
    const finish = (val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { sock.destroy(); } catch { /* ignore */ }
      resolve(val);
    };
    const sock = cfg.tls
      ? tls.connect({ host: cfg.host, port: cfg.port, servername: cfg.host })
      : net.connect({ host: cfg.host, port: cfg.port });
    const timer = setTimeout(() => { lastFailAt = Date.now(); finish(null); }, CMD_TIMEOUT_MS);

    sock.on('error', () => { lastFailAt = Date.now(); finish(null); });
    sock.on('connect', () => {
      for (const cmd of queue) sock.write(encodeResp(cmd));
    });
    sock.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      while (idx < queue.length) {
        const parsed = tryParseResp(buf);
        if (!parsed) return;
        buf = parsed.rest;
        if (parsed.error) { lastFailAt = Date.now(); return finish(null); }
        idx++;
        if (idx === queue.length) return finish(parsed.value);
      }
    });
  });
}

async function restCommand(cfg, args) {
  if (Date.now() - lastFailAt < 5000) return null;
  try {
    const r = await fetch(cfg.restUrl, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.restToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args.map(a => Buffer.isBuffer(a) ? a.toString('base64') : String(a))),
      signal: AbortSignal.timeout(CMD_TIMEOUT_MS),
    });
    if (!r.ok) { lastFailAt = Date.now(); return null; }
    const j = await r.json();
    return j?.result ?? null;
  } catch {
    lastFailAt = Date.now();
    return null;
  }
}

export function isRedisConfigured() {
  return Boolean(readConfig());
}

export function redisHealth() {
  const cfg = readConfig();
  if (!cfg) return { configured: false, mode: 'disabled (using sqlite-wal + memory LRU)' };
  return { configured: true, mode: cfg.mode, degraded: Date.now() - lastFailAt < 5000 };
}

export async function redisGetText(key) {
  const cfg = readConfig();
  if (!cfg) return null;
  const val = cfg.mode === 'rest'
    ? await restCommand(cfg, ['GET', key])
    : await respCommand(cfg, ['GET', key]);
  if (val === null || val === undefined) return null;
  return Buffer.isBuffer(val) ? val.toString('utf8') : String(val);
}

export async function redisSetText(key, value, ttlSec = 3600) {
  const cfg = readConfig();
  if (!cfg) return false;
  const args = ttlSec > 0 ? ['SET', key, String(value), 'EX', String(Math.round(ttlSec))] : ['SET', key, String(value)];
  const val = cfg.mode === 'rest' ? await restCommand(cfg, args) : await respCommand(cfg, args);
  return val === 'OK' || val === true;
}

export async function redisDel(key) {
  const cfg = readConfig();
  if (!cfg) return false;
  const val = cfg.mode === 'rest' ? await restCommand(cfg, ['DEL', key]) : await respCommand(cfg, ['DEL', key]);
  return Number(val) >= 0;
}

export async function redisPing() {
  const cfg = readConfig();
  if (!cfg) return false;
  const val = cfg.mode === 'rest' ? await restCommand(cfg, ['PING']) : await respCommand(cfg, ['PING']);
  return String(val || '').toUpperCase() === 'PONG';
}
