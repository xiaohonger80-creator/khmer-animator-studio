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
import { buildHfAuthHeaders, isAllowedHfUrl, parseGradioSse, prepareVoxCpmText, resolveVoxCpmVoiceDesc, sanitizeHfToken, VOXCPM_VOICE_DESCS } from '../lib/voxcpm-tts.js';
import { compareSemver, formatPackageVersionPayload, formatReleasePayload, handleUpdatesApi, parseSha256Sums, readAppVersion, stageExtractedRepoToAppServer, verifyFileSha256 } from '../lib/updater.js';
import { decryptSecret, encryptSecret, isEncryptedSecret, resetSecretKeyCacheForTests } from '../lib/secret-box.js';
import { runWithRequestCtx, scopedKvKey } from '../lib/request-ctx.js';
import { healthPayload } from '../lib/perf-scale.js';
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
  const kVox = computeGeminiCacheKey({ text: 'សួស្តី', voice: 'Aoede', provider: 'voxcpm' });
  const kGem = computeGeminiCacheKey({ text: 'សួស្តី', voice: 'Aoede', provider: 'gemini' });
  assert.notEqual(kVox, k1);
  assert.notEqual(kVox, kGem);
});

test('voxcpm-tts normalizes Khmer numerals/tokens, maps voices, parses SSE, and enforces HF host guard', () => {
  const prep = prepareVoxCpmText('[excited] សាកល្បង ៣០ វិនាទី លឿនៗ .srt 1w 9:16');
  assert.ok(!prep.includes('[excited]'));
  assert.ok(!prep.includes('៣០'));
  assert.ok(!prep.includes('ៗ'));
  assert.ok(prep.includes('សាមសិប'));
  assert.ok(prep.includes('SRT'));
  assert.ok(prep.includes('1 week'));
  assert.ok(prep.includes('ប្រាំបួន ដប់ប្រាំមួយ'));
  assert.equal(prepareVoxCpmText('... ។ !'), '');

  assert.equal(resolveVoxCpmVoiceDesc('Aoede', true), VOXCPM_VOICE_DESCS.adult_f);
  assert.equal(resolveVoxCpmVoiceDesc('Charon', true), VOXCPM_VOICE_DESCS.adult_m);
  assert.equal(resolveVoxCpmVoiceDesc('Leda', false), VOXCPM_VOICE_DESCS.young_f);
  assert.equal(resolveVoxCpmVoiceDesc('Algenib', false), VOXCPM_VOICE_DESCS.elder_m);
  assert.equal(resolveVoxCpmVoiceDesc('Puck', false), VOXCPM_VOICE_DESCS.young_m);

  assert.equal(isAllowedHfUrl('https://muyleanging-voxpocket-tts-demo.hf.space/gradio_api/file=/tmp/a.wav'), true);
  assert.equal(isAllowedHfUrl('https://evil.example.com/a.wav'), false);
  assert.equal(isAllowedHfUrl('http://muyleanging-voxpocket-tts-demo.hf.space/a.wav'), false);

  const okSse = parseGradioSse('event: heartbeat\ndata: null\n\nevent: complete\ndata: [{"url":"https://muyleanging-voxpocket-tts-demo.hf.space/gradio_api/file=/tmp/x.wav"},"Done"]\n\n');
  assert.equal(okSse.ok, true);
  assert.ok(okSse.audioUrl.endsWith('/tmp/x.wav'));
  const errSse = parseGradioSse('event: error\ndata: "ZeroGPU quota exceeded"\n\n');
  assert.equal(errSse.ok, false);
  assert.ok(errSse.error.includes('ZeroGPU'));

  // HF Token hygiene & host-scoped Authorization header guard
  assert.equal(sanitizeHfToken('  hf_1234567890abcdef\r\n '), 'hf_1234567890abcdef');
  assert.equal(sanitizeHfToken('short'), '');
  assert.equal(sanitizeHfToken('hf_bad token with spaces'), '');
  assert.deepEqual(
    buildHfAuthHeaders('hf_1234567890abcdef', 'https://muyleanging-voxpocket-tts-demo.hf.space/gradio_api/call/design'),
    { Authorization: 'Bearer hf_1234567890abcdef' }
  );
  assert.deepEqual(buildHfAuthHeaders('hf_1234567890abcdef', 'https://evil.example.com/steal'), {});
});

test('HF token saves privately via /api/gemini-tts/config, never leaks raw token, and can be cleared', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kas-hf-cfg-'));
  const prevDb = process.env.STUDIO_DB_PATH;
  process.env.STUDIO_DB_PATH = path.join(tmpDir, 'cfg.db');
  try {
    const { closeSharedDb } = await import('../lib/shared-db.js');
    const { handleGeminiTts } = await import('../lib/gemini-tts.js');
    closeSharedDb();

    const srv = http.createServer(async (req, res) => {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (await handleGeminiTts(req, res, url.pathname)) return;
      res.writeHead(404); res.end();
    });
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    const port = srv.address().port;
    const reqJson = (method, p, body = null) => new Promise((resolve, reject) => {
      const payload = body ? JSON.stringify(body) : null;
      const req = http.request({
        hostname: '127.0.0.1', port, path: p, method,
        headers: payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {},
      }, res => {
        let raw = '';
        res.on('data', d => { raw += d; });
        res.on('end', () => resolve({ status: res.statusCode, raw, body: raw ? JSON.parse(raw) : {} }));
      });
      req.on('error', reject);
      if (payload) req.write(payload);
      req.end();
    });

    try {
      const bad = await reqJson('POST', '/api/gemini-tts/config', { hfToken: 'bad tok' });
      assert.equal(bad.status, 400);

      const secret = 'hf_testSecretToken_9876543210';
      const save = await reqJson('POST', '/api/gemini-tts/config', { provider: 'voxcpm', hfToken: secret });
      assert.equal(save.status, 200);
      assert.equal(save.body.config.hasHfToken, true);
      assert.equal(save.body.config.hfTokenSource, 'tts');
      assert.equal(save.raw.includes(secret), false);

      // Verify secret is encrypted at rest inside SQLite kv_store
      const { dbGetKv } = await import('../lib/shared-db.js');
      const storedCfg = dbGetKv('gemini_tts_config');
      assert.equal(isEncryptedSecret(storedCfg.hfToken), true);
      assert.equal(String(storedCfg.hfToken).includes(secret), false);

      const get = await reqJson('GET', '/api/gemini-tts/config');
      assert.equal(get.body.hasHfToken, true);
      assert.equal(get.raw.includes(secret), false);

      const clr = await reqJson('POST', '/api/gemini-tts/config', { hfToken: '__CLEAR__' });
      assert.equal(clr.status, 200);
      assert.equal(clr.body.config.hasHfToken, false);
    } finally {
      srv.close();
      closeSharedDb();
    }
  } finally {
    if (prevDb === undefined) delete process.env.STUDIO_DB_PATH; else process.env.STUDIO_DB_PATH = prevDb;
    resetSecretKeyCacheForTests();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('secret-box encrypts at rest, request-ctx isolates multi-user KV keys, parseSha256Sums & voxcpmGate work', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kas-sec-test-'));
  const prevData = process.env.KAS_DATA_DIR;
  process.env.KAS_DATA_DIR = tmpDir;
  resetSecretKeyCacheForTests();
  try {
    const enc = encryptSecret('AIzaSyTestKey123456789');
    assert.equal(isEncryptedSecret(enc), true);
    assert.notEqual(enc, 'AIzaSyTestKey123456789');
    assert.equal(decryptSecret(enc), 'AIzaSyTestKey123456789');
    assert.equal(decryptSecret('legacy-plain'), 'legacy-plain');

    assert.equal(scopedKvKey('brand_presets_v1'), 'brand_presets_v1');
    runWithRequestCtx({ isolatePerUser: true, userId: 'Alice@Example' }, () => {
      assert.equal(scopedKvKey('brand_presets_v1'), 'brand_presets_v1::u:alice_example');
    });
    runWithRequestCtx({ isolatePerUser: false, userId: 'alice' }, () => {
      assert.equal(scopedKvKey('brand_presets_v1'), 'brand_presets_v1');
    });

    const sums = `${'a'.repeat(64)} *Khmer-Animator-Studio-Python-Setup-1.0.2.exe\n`;
    assert.equal(parseSha256Sums(sums, 'Khmer-Animator-Studio-Python-Setup-1.0.2.exe'), 'a'.repeat(64));
    assert.equal(parseSha256Sums(sums, 'other.exe'), '');

    // Verify in-place updater staging allowlist skips private keys/admin folders and keeps public key
    const fakeRepo = path.join(tmpDir, 'fake-repo');
    const curApp = path.join(tmpDir, 'cur-app');
    const staged = path.join(tmpDir, 'staged');
    fs.mkdirSync(path.join(fakeRepo, 'lib'), { recursive: true });
    fs.mkdirSync(path.join(fakeRepo, 'public'), { recursive: true });
    fs.mkdirSync(path.join(fakeRepo, 'admin-keys'), { recursive: true });
    fs.mkdirSync(path.join(curApp, 'lib', 'keys'), { recursive: true });
    fs.writeFileSync(path.join(fakeRepo, 'package.json'), JSON.stringify({ version: '1.0.9' }));
    fs.writeFileSync(path.join(fakeRepo, 'server.js'), '// srv');
    fs.writeFileSync(path.join(fakeRepo, 'public', 'index.html'), '<h1>ok</h1>');
    fs.writeFileSync(path.join(fakeRepo, 'lib', 'ed25519-private.pem'), 'SECRET');
    fs.writeFileSync(path.join(fakeRepo, 'admin-keys', 'k.pem'), 'SECRET');
    fs.writeFileSync(path.join(curApp, 'lib', 'keys', 'license-public.pem'), 'PUB');
    const ver = stageExtractedRepoToAppServer(fakeRepo, staged, curApp);
    assert.equal(ver, '1.0.9');
    assert.equal(fs.existsSync(path.join(staged, 'server.js')), true);
    assert.equal(fs.existsSync(path.join(staged, 'lib', 'keys', 'license-public.pem')), true);
    assert.equal(fs.existsSync(path.join(staged, 'lib', 'ed25519-private.pem')), false);
    assert.equal(fs.existsSync(path.join(staged, 'admin-keys')), false);

    const hp = healthPayload();
    assert.equal(typeof hp.queues.voxcpm.limit, 'number');
  } finally {
    resetSecretKeyCacheForTests();
    if (prevData === undefined) delete process.env.KAS_DATA_DIR; else process.env.KAS_DATA_DIR = prevData;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('brand presets exclude Admin compost/twenty4 defaults while preserving Save Preset and disabling custom Admin genres', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kas-presets-test-'));
  const tmpDb = path.join(tmpDir, 'presets.db');
  const prevDb = process.env.STUDIO_DB_PATH;
  process.env.STUDIO_DB_PATH = tmpDb;
  try {
    const { closeSharedDb, dbSetKv } = await import('../lib/shared-db.js');
    const { handleStudioProApi } = await import('../lib/studio-pro-api.js');
    const { handleCustomGenres } = await import('../lib/custom-genres.js');
    closeSharedDb();

    // Seed legacy Admin built-in presets plus a custom user preset
    dbSetKv('brand_presets_v1', [
      { id: 'compost', name: 'ជីកំប៉ុសភ្នំមាស', builtin: true },
      { id: 'twenty4', name: 'Page Twenty4', builtin: true },
      { id: 'myshop', name: 'My Shop', builtin: false },
    ]);

    const srv = http.createServer(async (req, res) => {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (await handleStudioProApi(req, res, url.pathname, url)) return;
      if (await handleCustomGenres(req, res, url.pathname)) return;
      res.writeHead(404); res.end();
    });
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    const port = srv.address().port;
    const reqJson = (method, p, body = null) => new Promise((resolve, reject) => {
      const payload = body ? JSON.stringify(body) : null;
      const req = http.request({
        hostname: '127.0.0.1', port, path: p, method,
        headers: payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {},
      }, res => {
        let raw = '';
        res.on('data', d => { raw += d; });
        res.on('end', () => resolve({ status: res.statusCode, raw, body: raw ? JSON.parse(raw) : {} }));
      });
      req.on('error', reject);
      if (payload) req.write(payload);
      req.end();
    });

    try {
      const list = await reqJson('GET', '/api/brand-presets');
      assert.equal(list.status, 200);
      const ids = list.body.presets.map(p => p.id);
      assert.ok(ids.includes('default'));
      assert.ok(ids.includes('myshop'));
      assert.equal(ids.includes('compost'), false);
      assert.equal(ids.includes('twenty4'), false);

      const save = await reqJson('POST', '/api/brand-presets/save', { id: 'tiktok_kh', name: 'TikTok KH', ratio: '9:16' });
      assert.equal(save.status, 200);
      assert.ok(save.body.presets.some(p => p.id === 'tiktok_kh'));

      const postKit = await reqJson('POST', '/api/post-kit/generate', { titleKm: 'រឿងសាកល្បង', platform: 'FB' });
      assert.equal(postKit.status, 200);
      assert.equal(/Twenty4|ភ្នំមាស|ភ្នំទ្រព្យ/i.test(postKit.raw), false);

      const gState = await reqJson('GET', '/api/genres/state');
      assert.equal(gState.status, 200);
      assert.equal(gState.body.disabled, true);
      assert.equal((await reqJson('POST', '/api/genres/generate', { genre: 'compost' })).status, 410);
    } finally {
      srv.close();
      closeSharedDb();
    }
  } finally {
    if (prevDb === undefined) delete process.env.STUDIO_DB_PATH; else process.env.STUDIO_DB_PATH = prevDb;
    resetSecretKeyCacheForTests();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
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

  const fromMain = formatPackageVersionPayload({ version: '1.0.5' }, '1.0.0');
  assert.equal(fromMain.ok, true);
  assert.equal(fromMain.source, 'github-main');
  assert.equal(fromMain.updateAvailable, true);
  assert.equal(fromMain.latestVersion, '1.0.5');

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
