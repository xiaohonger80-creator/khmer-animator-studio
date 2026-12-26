import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { inferEmotionFromText, stripEmotionTagsAndExtractProsody } from '../lib/builtin-tts.js';
import { normalizeKhmerForTts } from '../lib/khmer-tts-normalizer.js';
import { computeGeminiCacheKey } from '../lib/gemini-tts.js';
import { compareSemver, formatReleasePayload, readAppVersion, verifyFileSha256 } from '../lib/updater.js';
import { buildReleaseManifest } from '../scripts/generate-release-manifest.mjs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';

test('inferEmotionFromText detects Khmer context & punctuation emotions', () => {
  assert.equal(inferEmotionFromText('ជួយផង មានខ្មោច!'), 'scared');
  assert.equal(inferEmotionFromText('អូហូ ស្អាតណាស់!'), 'surprised');
  assert.equal(inferEmotionFromText('តើអ្នកទៅណា?'), 'curious');
  assert.equal(inferEmotionFromText('ឈប់ភ្លាម!'), 'angry');
  assert.equal(inferEmotionFromText('ខ្ញុំហត់ណាស់...'), 'dizzy');
  assert.equal(inferEmotionFromText('សួស្តី។'), '');
});

test('stripEmotionTagsAndExtractProsody applies native Edge prosody & manual offsets', () => {
  const scared = stripEmotionTagsAndExtractProsody('ជួយផង មានខ្មោច!', '', 'Aoede', null, false);
  assert.equal(scared.voice, 'km-KH-SreymomNeural');
  assert.equal(scared.emotion, 'scared');
  assert.match(scared.pitchStr, /^\+\d+Hz$/);
  assert.match(scared.rateStr, /^\+\d+%$/);

  const narrator = stripEmotionTagsAndExtractProsody('តើអ្នកដឹងទេ?', '', 'Charon', null, true);
  assert.equal(narrator.voice, 'km-KH-PisethNeural');
  assert.equal(narrator.pitchStr, '+5Hz');

  const tuned = stripEmotionTagsAndExtractProsody('សួស្តី។', '', 'Charon', null, false, { rateOffset: 10, pitchOffset: -5 });
  assert.equal(tuned.rateStr, '+10%');
  assert.equal(tuned.pitchStr, '-5Hz');
});

test('normalizeKhmerForTts expands Lek Too, abbreviations, and currency cleanly', () => {
  const out = normalizeKhmerForTts('តម្លៃ $50 និង ។ល។');
  assert.ok(out.includes('ដុល្លារ'));
  assert.ok(out.includes('ផ្សេង'));

  const rep = normalizeKhmerForTts('លឿនៗ');
  assert.ok(!rep.includes('ៗ'));
});

test('computeGeminiCacheKey is deterministic and isolates rate/pitch offsets', () => {
  const k1 = computeGeminiCacheKey({ text: 'សួស្តី', voice: 'Aoede', provider: 'unlimited' });
  const k2 = computeGeminiCacheKey({ text: 'សួស្តី', voice: 'Aoede', provider: 'unlimited' });
  const k3 = computeGeminiCacheKey({ text: 'សួស្តី', voice: 'Aoede', provider: 'unlimited', rateOffset: 8 });
  assert.equal(k1, k2);
  assert.notEqual(k1, k3);
});

test('package.json is valid and includes start, python, and test scripts without electron', () => {
  const pkg = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(typeof pkg.scripts.start, 'string');
  assert.equal(typeof pkg.scripts.python, 'string');
  assert.equal(typeof pkg.scripts.test, 'string');
  assert.equal(pkg.scripts.desktop, undefined);
  assert.equal(pkg.devDependencies?.electron, undefined);
});

test('updater semver comparison, release formatting, and SHA-256 verification work', () => {
  assert.equal(compareSemver('1.2.0', '1.1.9'), 1);
  assert.equal(compareSemver('v1.0.0', '1.0.0'), 0);
  assert.equal(compareSemver('0.9.9', '1.0.0'), -1);

  const cur = readAppVersion();
  const newer = formatReleasePayload({ tag_name: 'v9.9.9', html_url: 'https://github.com/test/rel', body: 'notes' }, cur);
  assert.equal(newer.updateAvailable, true);
  assert.equal(newer.latestVersion, '9.9.9');

  const tmpFile = path.join(os.tmpdir(), `kas-sha-test-${process.pid}.bin`);
  const data = Buffer.from('khmer-animator-studio-verify');
  fs.writeFileSync(tmpFile, data);
  try {
    const good = createHash('sha256').update(data).digest('hex');
    assert.equal(verifyFileSha256(tmpFile, good), true);
    assert.equal(verifyFileSha256(tmpFile, '0'.repeat(64)), false);

    const { manifest, checksums } = buildReleaseManifest({
      version: '1.0.0',
      repo: 'xiaohonger80-creator/khmer-animator-studio',
      webArchive: tmpFile,
    });
    assert.equal(manifest.version, '1.0.0');
    assert.equal(manifest.web.sha256, good);
    assert.equal(checksums.length, 1);
  } finally {
    fs.rmSync(tmpFile, { force: true });
  }
});

test('desktop-only login and admin dashboard API enforce isolation, RBAC, and scrypt hashing', async () => {
  const tmpDb = path.join(os.tmpdir(), `kas-desk-auth-${process.pid}.db`);
  const prevMode = process.env.KAS_RUNTIME_MODE;
  const prevDb = process.env.STUDIO_DB_PATH;
  process.env.STUDIO_DB_PATH = tmpDb;

  try {
    const http = await import('node:http');
    const { closeSharedDb } = await import('../lib/shared-db.js');
    const { handleDesktopAuthAndAdmin } = await import('../lib/desktop-auth.js');
    closeSharedDb();

    const makeServer = () => http.createServer(async (req, res) => {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (await handleDesktopAuthAndAdmin(req, res, url.pathname)) return;
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, passedThrough: true }));
    });

    const reqJson = (port, method, p, body = null, cookie = '') => new Promise((resolve, reject) => {
      const payload = body ? JSON.stringify(body) : null;
      const req = http.request({
        hostname: '127.0.0.1',
        port,
        path: p,
        method,
        headers: {
          ...(payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...(cookie ? { Cookie: cookie } : {}),
        },
      }, res => {
        let raw = '';
        res.on('data', d => { raw += d; });
        res.on('end', () => resolve({
          status: res.statusCode,
          body: raw ? JSON.parse(raw) : {},
          cookie: (res.headers['set-cookie']?.[0] || '').split(';')[0],
        }));
      });
      req.on('error', reject);
      if (payload) req.write(payload);
      req.end();
    });

    const srv = makeServer();
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    const port = srv.address().port;

    try {
      // 1. Web mode: desktop auth/admin completely disabled, API passes through
      process.env.KAS_RUNTIME_MODE = 'web';
      const wStatus = await reqJson(port, 'GET', '/api/desktop-auth/status');
      assert.equal(wStatus.body.desktopOnly, false);
      assert.equal((await reqJson(port, 'GET', '/api/desktop-admin/overview')).status, 404);
      assert.equal((await reqJson(port, 'GET', '/api/exports')).body.passedThrough, true);

      // 2. Desktop mode: gates APIs, allows first-run admin setup only once (with admin key/flag)
      process.env.KAS_RUNTIME_MODE = 'python-desktop';
      process.env.KAS_ALLOW_ADMIN_SETUP = '1';
      const dInit = await reqJson(port, 'GET', '/api/desktop-auth/status');
      assert.equal(dInit.body.desktopOnly, true);
      assert.equal(dInit.body.authenticated, false);
      assert.ok(dInit.body.machineId.startsWith('KAS-'));
      assert.equal((await reqJson(port, 'GET', '/api/exports')).status, 401);

      const setup = await reqJson(port, 'POST', '/api/desktop-auth/setup', {
        username: 'owner', displayName: 'Studio Owner', password: 'StrongPassword123',
      });
      assert.equal(setup.status, 201);
      assert.equal(setup.body.user.role, 'admin');
      const adminCookie = setup.cookie;
      assert.ok(adminCookie.startsWith('kas_desk_session='));
      assert.equal((await reqJson(port, 'POST', '/api/desktop-auth/setup', { username: 'x', password: 'StrongPassword123' })).status, 409);

      // Admin can access protected API & overview
      assert.equal((await reqJson(port, 'GET', '/api/exports', null, adminCookie)).status, 200);
      const ov = await reqJson(port, 'GET', '/api/desktop-admin/overview', null, adminCookie);
      assert.equal(ov.status, 200);
      assert.equal(ov.body.users.total, 1);

      // Cannot delete or disable self (last active admin)
      assert.equal((await reqJson(port, 'DELETE', `/api/desktop-admin/users/${setup.body.user.id}`, null, adminCookie)).status, 400);
      assert.equal((await reqJson(port, 'PATCH', `/api/desktop-admin/users/${setup.body.user.id}`, { active: false }, adminCookie)).status, 400);

      // Admin creates normal user; RBAC blocks admin endpoints for user
      const created = await reqJson(port, 'POST', '/api/desktop-admin/users', {
        username: 'editor1', displayName: 'Editor One', role: 'user', password: 'UserPass123',
      }, adminCookie);
      assert.equal(created.status, 201);
      assert.equal(created.body.user.pass_hash, undefined);

      const userLogin = await reqJson(port, 'POST', '/api/desktop-auth/login', {
        username: 'editor1', password: 'UserPass123',
      });
      assert.equal(userLogin.status, 200);
      const userCookie = userLogin.cookie;
      assert.equal((await reqJson(port, 'GET', '/api/exports', null, userCookie)).status, 200);
      assert.equal((await reqJson(port, 'GET', '/api/desktop-admin/overview', null, userCookie)).status, 403);

      // Disabling user immediately revokes their session
      assert.equal((await reqJson(port, 'PATCH', `/api/desktop-admin/users/${created.body.user.id}`, { active: false }, adminCookie)).status, 200);
      assert.equal((await reqJson(port, 'GET', '/api/exports', null, userCookie)).status, 401);

      const audit = await reqJson(port, 'GET', '/api/desktop-admin/audit', null, adminCookie);
      assert.equal(audit.status, 200);
      assert.ok(audit.body.events.length >= 4);
    } finally {
      srv.close();
      closeSharedDb();
    }
  } finally {
    delete process.env.KAS_ALLOW_ADMIN_SETUP;
    if (prevMode === undefined) delete process.env.KAS_RUNTIME_MODE; else process.env.KAS_RUNTIME_MODE = prevMode;
    if (prevDb === undefined) delete process.env.STUDIO_DB_PATH; else process.env.STUDIO_DB_PATH = prevDb;
    for (const suf of ['', '-wal', '-shm']) fs.rmSync(tmpDb + suf, { force: true });
  }
});

test('Ed25519 machine-locked licensing supports 1w/1m/3m/6m/lifetime, tamper/expiry/rollback checks, and dev-link redaction', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kas-lic-test-'));
  const tmpDb = path.join(tmpDir, 'db.sqlite');
  const prevDb = process.env.STUDIO_DB_PATH;
  const prevPriv = process.env.KAS_LICENSE_PRIVATE_KEY_PATH;
  const prevPub = process.env.KAS_LICENSE_PUBLIC_KEY_PATH;
  const prevMode = process.env.KAS_RUNTIME_MODE;
  process.env.STUDIO_DB_PATH = tmpDb;
  process.env.KAS_LICENSE_PRIVATE_KEY_PATH = path.join(tmpDir, 'ed25519-private.pem');
  process.env.KAS_LICENSE_PUBLIC_KEY_PATH = path.join(tmpDir, 'license-public.pem');

  try {
    const http = await import('node:http');
    const { closeSharedDb } = await import('../lib/shared-db.js');
    const {
      generateLicenseToken,
      getMachineId,
      initLicenseKeyPair,
      revokeLicense,
      verifyLicenseToken,
    } = await import('../lib/licensing.js');
    const { handleUpdatesApi } = await import('../lib/updater.js');
    const { handleDesktopAuthAndAdmin, shouldRedactDeveloperLinks } = await import('../lib/desktop-auth.js');
    closeSharedDb();

    const mid = getMachineId();
    assert.match(mid, /^KAS-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}$/);
    const initRes = initLicenseKeyPair({ force: true });
    assert.equal(initRes.created, true);

    const now = Date.now();
    for (const [plan, expectedDays] of [['1w', 7], ['1m', 30], ['3m', 90], ['6m', 180], ['lifetime', null]]) {
      const gen = generateLicenseToken({ machineId: mid, name: 'Dara Sok', plan, issuedAt: now });
      if (expectedDays === null) {
        assert.equal(gen.expiresAt, null);
      } else {
        assert.equal(gen.expiresAt, now + expectedDays * 86_400_000);
      }
      const v = verifyLicenseToken({ token: gen.token, expectedName: 'dara sok', expectedMachineId: mid, nowMs: now + 1000 });
      assert.equal(v.ok, true);
      assert.equal(v.license.plan, plan);
    }

    // Wrong Machine ID, wrong name, tampered token, expired, clock rollback, revoked
    const sample = generateLicenseToken({ machineId: mid, name: 'Sokha', plan: '1w', issuedAt: now });
    assert.equal(verifyLicenseToken({ token: sample.token, expectedName: 'Sokha', expectedMachineId: 'KAS-0000-0000-0000-0000', checkClock: false }).ok, false);
    assert.equal(verifyLicenseToken({ token: sample.token, expectedName: 'Other User', expectedMachineId: mid, checkClock: false }).ok, false);
    const parts = sample.token.split('.');
    const badPayload = Buffer.from(JSON.stringify({ v: 1, lid: sample.lid, name: 'Sokha', mid, plan: 'lifetime', iat: now, exp: null })).toString('base64url');
    assert.equal(verifyLicenseToken({ token: `KAS1.${badPayload}.${parts[2]}`, expectedName: 'Sokha', expectedMachineId: mid, checkClock: false }).ok, false);
    assert.equal(verifyLicenseToken({ token: sample.token, expectedName: 'Sokha', expectedMachineId: mid, nowMs: now + 8 * 86_400_000, checkClock: false }).ok, false);
    assert.equal(verifyLicenseToken({ token: sample.token, expectedName: 'Sokha', expectedMachineId: mid, nowMs: now - 3600_000, checkClock: true }).ok, false);

    // Revoke kills active licensed session immediately + dev links are redacted for non-admin desktop users
    process.env.KAS_RUNTIME_MODE = 'python-desktop';
    const srv = http.createServer(async (req, res) => {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (await handleUpdatesApi(req, res, url.pathname, url, { redactDevLinks: shouldRedactDeveloperLinks(req) })) return;
      if (await handleDesktopAuthAndAdmin(req, res, url.pathname)) return;
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
    });
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    const port = srv.address().port;
    const reqJson = (method, p, body = null, cookie = '') => new Promise((resolve, reject) => {
      const payload = body ? JSON.stringify(body) : null;
      const req = http.request({
        hostname: '127.0.0.1', port, path: p, method,
        headers: {
          ...(payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...(cookie ? { Cookie: cookie } : {}),
        },
      }, res => {
        let raw = '';
        res.on('data', d => { raw += d; });
        res.on('end', () => resolve({ status: res.statusCode, raw, body: raw ? JSON.parse(raw) : {}, cookie: (res.headers['set-cookie']?.[0] || '').split(';')[0] }));
      });
      req.on('error', reject);
      if (payload) req.write(payload);
      req.end();
    });

    try {
      const login = await reqJson('POST', '/api/desktop-auth/license-login', { name: 'Sokha', licenseKey: sample.token });
      assert.equal(login.status, 200, JSON.stringify(login.body));
      assert.equal(login.body.user.role, 'user');
      const cookie = login.cookie;

      // Licensed user can use app, cannot access admin, and NEVER sees GitHub/repo URLs
      assert.equal((await reqJson('GET', '/api/exports', null, cookie)).status, 200);
      assert.equal((await reqJson('GET', '/api/desktop-admin/licenses', null, cookie)).status, 403);
      const ver = await reqJson('GET', '/api/version', null, cookie);
      assert.equal(ver.body.hideDeveloperLinks, true);
      assert.equal(ver.raw.includes('github.com'), false);
      assert.equal(ver.raw.includes('xiaohonger80-creator'), false);
      assert.equal(ver.raw.includes('khmer-animator-studio'), false);

      // Revoking invalidates active session immediately
      revokeLicense(sample.lid, 'test revoke');
      assert.equal((await reqJson('GET', '/api/exports', null, cookie)).status, 401);
    } finally {
      srv.close();
      closeSharedDb();
    }
  } finally {
    delete process.env.KAS_ALLOW_ADMIN_SETUP;
    if (prevMode === undefined) delete process.env.KAS_RUNTIME_MODE; else process.env.KAS_RUNTIME_MODE = prevMode;
    if (prevDb === undefined) delete process.env.STUDIO_DB_PATH; else process.env.STUDIO_DB_PATH = prevDb;
    if (prevPriv === undefined) delete process.env.KAS_LICENSE_PRIVATE_KEY_PATH; else process.env.KAS_LICENSE_PRIVATE_KEY_PATH = prevPriv;
    if (prevPub === undefined) delete process.env.KAS_LICENSE_PUBLIC_KEY_PATH; else process.env.KAS_LICENSE_PUBLIC_KEY_PATH = prevPub;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
