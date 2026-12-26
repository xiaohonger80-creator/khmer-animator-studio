import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { inferEmotionFromText, stripEmotionTagsAndExtractProsody } from '../lib/builtin-tts.js';
import { normalizeKhmerForTts } from '../lib/khmer-tts-normalizer.js';
import { computeGeminiCacheKey } from '../lib/gemini-tts.js';
import { compareSemver, formatReleasePayload, handleUpdatesApi, readAppVersion, verifyFileSha256 } from '../lib/updater.js';
import { buildReleaseManifest } from '../scripts/generate-release-manifest.mjs';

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

test('Python LicenseManager signs Ed25519 licenses verified by Node Video App with zero admin routes and hidden dev links', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kas-2app-test-'));
  const tmpDb = path.join(tmpDir, 'video.db');
  const keysDir = path.join(tmpDir, 'admin-keys');
  const privPath = path.join(keysDir, 'ed25519-private.pem');
  const pubPath = path.join(tmpDir, 'license-public.pem');

  const prev = {
    mode: process.env.KAS_RUNTIME_MODE,
    db: process.env.STUDIO_DB_PATH,
    pub: process.env.KAS_LICENSE_PUBLIC_KEY_PATH,
  };
  process.env.STUDIO_DB_PATH = tmpDb;
  process.env.KAS_LICENSE_PUBLIC_KEY_PATH = pubPath;

  try {
    const { closeSharedDb } = await import('../lib/shared-db.js');
    const licensing = await import('../lib/licensing.js');
    const { handleDesktopAuthAndAdmin, shouldRedactDeveloperLinks } = await import('../lib/desktop-auth.js');
    closeSharedDb();

    // Ensure Video App licensing module contains NO signing code
    assert.equal(licensing.generateLicenseToken, undefined);
    assert.equal(licensing.initLicenseKeyPair, undefined);

    const mid = licensing.getMachineId();
    assert.match(mid, /^KAS-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}$/);

    // Generate keypair + all 5 plans using the SEPARATE Python LicenseManager app
    const pyOut = execFileSync(
      'python',
      [
        '-B',
        '-c',
        `import sys, json; sys.path.insert(0, "license-manager"); import app; app.init_keypair(True); out = {p: app.generate_license(${JSON.stringify(mid)}, "Dara Sok", p, persist=False) for p in ["1w","1m","3m","6m","lifetime"]}; print(json.dumps(out))`,
      ],
      {
        encoding: 'utf8',
        env: {
          ...process.env,
          KAS_ADMIN_KEYS_DIR: keysDir,
          KAS_LICENSE_PRIVATE_KEY_PATH: privPath,
          KAS_LICENSE_PUBLIC_KEY_PATH: pubPath,
        },
      }
    );
    const issued = JSON.parse(pyOut);

    const now = Date.now();
    for (const [plan, expectedDays] of [['1w', 7], ['1m', 30], ['3m', 90], ['6m', 180], ['lifetime', null]]) {
      const tok = issued[plan].token;
      const v = licensing.verifyLicenseToken({ token: tok, expectedName: 'dara sok', expectedMachineId: mid, nowMs: now + 1000, checkClock: false });
      assert.equal(v.ok, true, `Plan ${plan} failed verify: ${v.error}`);
      assert.equal(v.license.plan, plan);
      if (expectedDays === null) assert.equal(v.license.expiresAt, null);
    }

    // Tamper, wrong Machine ID, wrong name, expired
    const sample = issued['1w'].token;
    assert.equal(licensing.verifyLicenseToken({ token: sample, expectedName: 'Dara Sok', expectedMachineId: 'KAS-0000-0000-0000-0000', checkClock: false }).ok, false);
    assert.equal(licensing.verifyLicenseToken({ token: sample, expectedName: 'Other User', expectedMachineId: mid, checkClock: false }).ok, false);
    const parts = sample.split('.');
    const badPayload = Buffer.from(JSON.stringify({ v: 1, lid: 'lic_x', name: 'Dara Sok', mid, plan: 'lifetime', iat: now, exp: null })).toString('base64url');
    assert.equal(licensing.verifyLicenseToken({ token: `KAS1.${badPayload}.${parts[2]}`, expectedName: 'Dara Sok', expectedMachineId: mid, checkClock: false }).ok, false);
    assert.equal(licensing.verifyLicenseToken({ token: sample, expectedName: 'Dara Sok', expectedMachineId: mid, nowMs: now + 8 * 86_400_000, checkClock: false }).ok, false);

    // HTTP checks: Web stays open; Desktop enforces license login, has ZERO admin routes, hides GitHub/dev links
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
      process.env.KAS_RUNTIME_MODE = 'web';
      assert.equal((await reqJson('GET', '/api/desktop-auth/status')).body.desktopOnly, false);
      assert.equal((await reqJson('GET', '/api/exports')).status, 200);
      assert.equal((await reqJson('GET', '/api/desktop-admin/licenses')).status, 404);

      process.env.KAS_RUNTIME_MODE = 'python-desktop';
      assert.equal((await reqJson('GET', '/api/exports')).status, 401);
      assert.equal((await reqJson('GET', '/api/desktop-admin/licenses')).status, 404);
      assert.equal((await reqJson('GET', '/api/desktop-admin/overview')).status, 404);

      const login = await reqJson('POST', '/api/desktop-auth/license-login', { name: 'Dara Sok', licenseKey: issued.lifetime.token });
      assert.equal(login.status, 200, JSON.stringify(login.body));
      const ver = await reqJson('GET', '/api/version', null, login.cookie);
      assert.equal(ver.body.hideDeveloperLinks, true);
      assert.equal(ver.raw.includes('github.com'), false);
      assert.equal(ver.raw.includes('xiaohonger80-creator'), false);
      assert.equal((await reqJson('GET', '/api/exports', null, login.cookie)).status, 200);
    } finally {
      srv.close();
      closeSharedDb();
    }
  } finally {
    if (prev.mode === undefined) delete process.env.KAS_RUNTIME_MODE; else process.env.KAS_RUNTIME_MODE = prev.mode;
    if (prev.db === undefined) delete process.env.STUDIO_DB_PATH; else process.env.STUDIO_DB_PATH = prev.db;
    if (prev.pub === undefined) delete process.env.KAS_LICENSE_PUBLIC_KEY_PATH; else process.env.KAS_LICENSE_PUBLIC_KEY_PATH = prev.pub;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
