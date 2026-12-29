import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { inferEmotionFromText, storyEmotionToTuneId, TUNE_PRESETS } from '../lib/voxcpm-tunes.js';
import { normalizeKhmer, parseTunedScriptLines, stripTuneTags } from '../lib/khmer-normalizer.js';
import { computeVoxCpmCacheKey, savePoolConfig, publicPoolConfig } from '../lib/voxcpm-tts.js';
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
  assert.equal(TUNE_PRESETS.length, 16);
  assert.equal(storyEmotionToTuneId('scared'), 'surprised');
});

test('khmer-normalizer handles ខ្ទង់រយ phones, currency, ៗ, trailing tags, and bare ។', () => {
  assert.equal(normalizeKhmer('011 237 343'), 'សូនដប់មួយ ពីររយសាមសិបប្រាំពីរ បីរយសែសិបបី');
  assert.equal(normalizeKhmer('០១១ ២៣៧ ៣៤៣'), 'សូនដប់មួយ ពីររយសាមសិបប្រាំពីរ បីរយសែសិបបី');
  assert.equal(normalizeKhmer('+855 11 237 343'), 'សូនដប់មួយ ពីររយសាមសិបប្រាំពីរ បីរយសែសិបបី');
  assert.equal(normalizeKhmer('097 123 4567'), 'សូនកៅសិបប្រាំពីរ មួយរយម្ភៃបី សែសិបប្រាំ ហុកសិបប្រាំពីរ');
  assert.equal(normalizeKhmer('៛25,000'), 'ពីរម៉ឺនប្រាំពាន់រៀល');
  assert.equal(normalizeKhmer('$15'), 'ដប់ប្រាំដុល្លារ');
  assert.equal(normalizeKhmer('50%'), 'ហាសិបភាគរយ');
  assert.equal(normalizeKhmer('2.5'), 'ពីរក្បៀសប្រាំ');
  assert.equal(normalizeKhmer('នីមួយៗ'), 'នីមួយ នីមួយ');
  assert.equal(normalizeKhmer('ChatGPT'), 'ឆាតជីភីធី');

  const s1 = parseTunedScriptLines('ហូបបាយ[urgent]');
  assert.equal(s1.length, 1);
  assert.equal(s1[0].tuneId, 'urgent');
  assert.equal(s1[0].spoken, 'ហូបបាយ!');

  const s2 = parseTunedScriptLines('សួស្តី។ [surprised] អរគុណ[friendly] ។');
  assert.ok(s2.every(x => x.spoken.trim() !== '។'));

  const stripped = stripTuneTags('[news] សួស្តី។ [] [2026]');
  assert.equal(stripped.count, 1);
  assert.ok(stripped.text.includes('[2026]'));
  assert.ok(!stripped.text.includes('[]'));
});

test('computeVoxCpmCacheKey is deterministic and isolates tune/voice/cloneMode', () => {
  const k1 = computeVoxCpmCacheKey({ text: 'សួស្តី', voiceId: '__design__', tune: 'normal' });
  const k2 = computeVoxCpmCacheKey({ text: 'សួស្តី', voiceId: '__design__', tune: 'normal' });
  const k3 = computeVoxCpmCacheKey({ text: 'សួស្តី', voiceId: '__design__', tune: 'angry' });
  assert.equal(k1, k2);
  assert.notEqual(k1, k3);
});

test('voxcpm pool config encrypts API tokens at rest via /api/voxcpm/config and never leaks raw token', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kas-vcm-cfg-'));
  const prevDb = process.env.STUDIO_DB_PATH;
  process.env.STUDIO_DB_PATH = path.join(tmpDir, 'cfg.db');
  try {
    const { closeSharedDb, dbGetKv } = await import('../lib/shared-db.js');
    const { handleVoxCpmTts } = await import('../lib/voxcpm-tts.js');
    closeSharedDb();

    const srv = http.createServer(async (req, res) => {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (await handleVoxCpmTts(req, res, url.pathname)) return;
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
      const secret = 'kvc_superSecretToken_9876543210';
      const save = await reqJson('POST', '/api/voxcpm/config', {
        endpoints: [{ id: 'ep_sumnim', name: 'Primary', modelId: 'sumnim/VoxCPM2-Khmer', serverUrl: 'https://test.trycloudflare.com', apiToken: secret, enabled: true, priority: 1 }],
      });
      assert.equal(save.status, 200);
      assert.equal(save.body.config.endpoints[0].hasToken, true);
      assert.equal(save.raw.includes(secret), false);

      const stored = dbGetKv('voxcpm_pool_config_v1');
      assert.equal(isEncryptedSecret(stored.endpoints[0].apiTokenEnc), true);
      assert.equal(String(stored.endpoints[0].apiTokenEnc).includes(secret), false);

      const get = await reqJson('GET', '/api/voxcpm/config');
      assert.equal(get.body.endpoints[0].hasToken, true);
      assert.equal(get.raw.includes(secret), false);
      assert.ok(publicPoolConfig().tunes.length === 16);
      assert.ok(savePoolConfig({ defaultMastering: 'studio_clean' }).defaultMastering === 'studio_clean');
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

test('isLicenseRevoked blocks revoked license IDs via env CSV and revoked-lids.json', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kas-rev-test-'));
  const prevData = process.env.KAS_DATA_DIR;
  const prevEnv = process.env.KAS_REVOKED_LIDS;
  process.env.KAS_DATA_DIR = tmpDir;
  try {
    const { isLicenseRevoked } = await import('../lib/licensing.js');
    const idRaw = 'lic_revoked_abc';
    const idSha = 'lic_revoked_sha';
    const shaHex = createHash('sha256').update(idSha).digest('hex');

    process.env.KAS_REVOKED_LIDS = `${idRaw}, other_id`;
    assert.equal(isLicenseRevoked(idRaw), true);
    assert.equal(isLicenseRevoked('lic_good_123'), false);

    delete process.env.KAS_REVOKED_LIDS;
    fs.writeFileSync(path.join(tmpDir, 'revoked-lids.json'), JSON.stringify({ revoked: [`sha256:${shaHex}`] }));
    assert.equal(isLicenseRevoked(idSha), true);
    assert.equal(isLicenseRevoked('lic_good_456'), false);
  } finally {
    if (prevData === undefined) delete process.env.KAS_DATA_DIR; else process.env.KAS_DATA_DIR = prevData;
    if (prevEnv === undefined) delete process.env.KAS_REVOKED_LIDS; else process.env.KAS_REVOKED_LIDS = prevEnv;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('pruneTtsCache deletes stale .part, expired clips, and evicts oldest over maxBytes', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kas-prune-test-'));
  try {
    const { pruneTtsCache } = await import('../lib/voxcpm-tts.js');
    const oldPart = path.join(tmpDir, 'stale.wav.part');
    const expired = path.join(tmpDir, 'expired.wav');
    const oldBig = path.join(tmpDir, 'oldbig.wav');
    const freshBig = path.join(tmpDir, 'freshbig.wav');

    fs.writeFileSync(oldPart, Buffer.alloc(1024));
    fs.writeFileSync(expired, Buffer.alloc(1024));
    fs.writeFileSync(oldBig, Buffer.alloc(600 * 1024));
    fs.writeFileSync(freshBig, Buffer.alloc(600 * 1024));

    const nowSec = Date.now() / 1000;
    fs.utimesSync(oldPart, nowSec - 7200, nowSec - 7200);
    fs.utimesSync(expired, nowSec - 40 * 86400, nowSec - 40 * 86400);
    fs.utimesSync(oldBig, nowSec - 10 * 86400, nowSec - 10 * 86400);
    fs.utimesSync(freshBig, nowSec - 60, nowSec - 60);

    const res = await pruneTtsCache({ maxBytes: 1024 * 1024, maxAgeDays: 30, targetRatio: 0.85, dirs: [tmpDir] });
    assert.equal(res.ok, true);
    assert.equal(fs.existsSync(oldPart), false);
    assert.equal(fs.existsSync(expired), false);
    assert.equal(fs.existsSync(oldBig), false);
    assert.equal(fs.existsSync(freshBig), true);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('desktop-tools-api exposes disk-free, zero-secret diagnostics, backup export/import, and safe announcements', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kas-tools-test-'));
  const prevDb = process.env.STUDIO_DB_PATH;
  const prevData = process.env.KAS_DATA_DIR;
  const prevAnn = process.env.KAS_ANNOUNCEMENTS_URL;
  process.env.STUDIO_DB_PATH = path.join(tmpDir, 'tools.db');
  process.env.KAS_DATA_DIR = tmpDir;
  delete process.env.KAS_ANNOUNCEMENTS_URL;
  resetSecretKeyCacheForTests();
  try {
    const { closeSharedDb, dbSetKv } = await import('../lib/shared-db.js');
    const { handleDesktopToolsApi } = await import('../lib/desktop-tools-api.js');
    closeSharedDb();

    const secretGem = 'AIzaSySUPER_SECRET_GEMINI_KEY_123456';
    const secretHf = 'hf_SUPER_SECRET_TOKEN_987654';
    dbSetKv('gemini_tts_config', { provider: 'voxcpm', apiKey: encryptSecret(secretGem), hfToken: encryptSecret(secretHf) });
    dbSetKv('brand_presets_v1', [
      { id: 'compost', name: 'Admin', builtin: true },
      { id: 'my_brand', name: 'My Channel', builtin: false },
    ]);
    dbSetKv('studio_drafts_v1', [{ id: 'd1', title_km: 'រឿងតេស្ត', sceneCount: 3, updatedAt: Date.now() }]);
    dbSetKv('tts_custom_dict', { AI: 'អេអាយ' });

    const srv = http.createServer(async (req, res) => {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (await handleDesktopToolsApi(req, res, url.pathname, url, { redactDevLinks: true })) return;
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
      const disk = await reqJson('GET', '/api/system/disk-free');
      assert.equal(disk.status, 200);
      assert.equal(typeof disk.body.lowSpace, 'boolean');

      const diag = await reqJson('GET', '/api/system/diagnostics');
      assert.equal(diag.status, 200);
      assert.equal(diag.body.ttsProvider, 'hybrid');
      assert.equal(diag.body.defaultNarratorEngine, 'voxcpm2-khmer-cloud');
      assert.equal(diag.body.defaultCastEngine, 'edge-tts');
      assert.equal(diag.body.voxcpmAvailable, true);
      assert.ok(['embedded', 'ok', 'missing'].includes(diag.body.edgeTts));
      assert.equal(diag.raw.includes(secretGem), false);
      assert.equal(diag.raw.includes(secretHf), false);
      assert.equal(diag.raw.includes('github.com'), false);

      const bk = await reqJson('GET', '/api/backup/export');
      assert.equal(bk.status, 200);
      assert.equal(bk.raw.includes(secretGem), false);
      assert.equal(bk.raw.includes(secretHf), false);
      assert.equal(bk.body.brandPresets.some(p => p.id === 'compost'), false);
      assert.equal(bk.body.brandPresets.some(p => p.id === 'my_brand'), true);
      assert.equal(bk.body.customDict.AI, 'អេអាយ');

      const imp = await reqJson('POST', '/api/backup/import', {
        brandPresets: [{ id: 'restored_1', name: 'Restored', builtin: false }],
        drafts: [{ id: 'd2', title_km: 'រឿង Restore', updatedAt: Date.now() }],
        customDict: { PDF: 'ភីឌីអេហ្វ' },
      });
      assert.equal(imp.status, 200);
      assert.equal(imp.body.presetsAdded, 1);
      assert.equal(imp.body.draftsAdded, 1);
      assert.equal(imp.body.dictAdded, 1);

      const ann = await reqJson('GET', '/api/announcements');
      assert.equal(ann.status, 200);
      assert.deepEqual(ann.body, { ok: true, items: [] });

      // Verify Hybrid default diagnostics report embedded when KAS_EDGE_TTS_EMBEDDED=1
      process.env.KAS_EDGE_TTS_EMBEDDED = '1';
      const diagClean = await reqJson('GET', '/api/system/diagnostics');
      assert.equal(diagClean.body.ttsProvider, 'hybrid');
      assert.equal(diagClean.body.defaultNarratorEngine, 'voxcpm2-khmer-cloud');
      assert.equal(diagClean.body.defaultCastEngine, 'edge-tts');
      assert.equal(diagClean.body.voxcpmAvailable, true);
      assert.equal(diagClean.body.edgeTts, 'embedded');

      // Rollback status + request marker
      assert.equal((await reqJson('GET', '/api/system/rollback-status')).body.available, false);
      const prevDir = path.join(tmpDir, 'app-server-prev');
      fs.mkdirSync(prevDir, { recursive: true });
      fs.writeFileSync(path.join(prevDir, 'server.js'), '// prev');
      fs.writeFileSync(path.join(prevDir, 'package.json'), JSON.stringify({ version: '1.0.4' }));
      const rbSt = await reqJson('GET', '/api/system/rollback-status');
      assert.equal(rbSt.body.available, true);
      assert.equal(rbSt.body.prevVersion, '1.0.4');
      const rbPost = await reqJson('POST', '/api/system/rollback');
      assert.equal(rbPost.status, 200);
      assert.equal(fs.existsSync(path.join(tmpDir, 'rollback-requested.json')), true);

      // On-demand DB snapshot backup
      const snap = await reqJson('POST', '/api/db/backup');
      assert.equal(snap.status, 200);
      assert.equal(snap.body.ok, true);
      assert.equal(fs.existsSync(path.join(tmpDir, 'backups', snap.body.fileName)), true);
    } finally {
      delete process.env.KAS_EDGE_TTS_EMBEDDED;
      srv.close();
      closeSharedDb();
    }
  } finally {
    resetSecretKeyCacheForTests();
    if (prevDb === undefined) delete process.env.STUDIO_DB_PATH; else process.env.STUDIO_DB_PATH = prevDb;
    if (prevData === undefined) delete process.env.KAS_DATA_DIR; else process.env.KAS_DATA_DIR = prevData;
    if (prevAnn === undefined) delete process.env.KAS_ANNOUNCEMENTS_URL; else process.env.KAS_ANNOUNCEMENTS_URL = prevAnn;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('active desktop session is immediately invalidated when its license_id is revoked', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kas-rev-sess-'));
  const prev = {
    mode: process.env.KAS_RUNTIME_MODE,
    db: process.env.STUDIO_DB_PATH,
    pub: process.env.KAS_LICENSE_PUBLIC_KEY_PATH,
    rev: process.env.KAS_REVOKED_LIDS,
  };
  try {
    const keysDir = path.join(tmpDir, 'keys');
    const privPath = path.join(keysDir, 'license-private.pem');
    const pubPath = path.join(keysDir, 'license-public.pem');
    process.env.KAS_RUNTIME_MODE = 'python-desktop';
    process.env.STUDIO_DB_PATH = path.join(tmpDir, 'desk.db');
    process.env.KAS_LICENSE_PUBLIC_KEY_PATH = pubPath;
    delete process.env.KAS_REVOKED_LIDS;
    const { closeSharedDb } = await import('../lib/shared-db.js');
    const { getMachineId } = await import('../lib/licensing.js');
    const { handleDesktopAuthAndAdmin } = await import('../lib/desktop-auth.js');
    closeSharedDb();

    const mid = getMachineId();
    const issued = JSON.parse(execFileSync('python', [
      '-B',
      '-c',
      `import sys, json; sys.path.insert(0, "license-manager"); import app; app.init_keypair(True); print(json.dumps(app.generate_license(${JSON.stringify(mid)}, "Sokha Test", "lifetime", persist=False)))`,
    ], {
      encoding: 'utf8',
      env: {
        ...process.env,
        KAS_ADMIN_KEYS_DIR: keysDir,
        KAS_LICENSE_PRIVATE_KEY_PATH: privPath,
        KAS_LICENSE_PUBLIC_KEY_PATH: pubPath,
      },
    }));

    const srv = http.createServer(async (req, res) => {
      const url = new URL(req.url, 'http://127.0.0.1');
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
        res.on('end', () => resolve({ status: res.statusCode, body: raw ? JSON.parse(raw) : {}, cookie: (res.headers['set-cookie']?.[0] || '').split(';')[0] }));
      });
      req.on('error', reject);
      if (payload) req.write(payload);
      req.end();
    });

    try {
      const login = await reqJson('POST', '/api/desktop-auth/license-login', { name: 'Sokha Test', licenseKey: issued.token });
      assert.equal(login.status, 200);
      assert.equal((await reqJson('GET', '/api/exports', null, login.cookie)).status, 200);

      // Now revoke the active session's license ID -> must drop to 401 immediately!
      process.env.KAS_REVOKED_LIDS = login.body.user.license.lid;
      assert.equal((await reqJson('GET', '/api/exports', null, login.cookie)).status, 401);
    } finally {
      srv.close();
      closeSharedDb();
    }
  } finally {
    if (prev.mode === undefined) delete process.env.KAS_RUNTIME_MODE; else process.env.KAS_RUNTIME_MODE = prev.mode;
    if (prev.db === undefined) delete process.env.STUDIO_DB_PATH; else process.env.STUDIO_DB_PATH = prev.db;
    if (prev.pub === undefined) delete process.env.KAS_LICENSE_PUBLIC_KEY_PATH; else process.env.KAS_LICENSE_PUBLIC_KEY_PATH = prev.pub;
    if (prev.rev === undefined) delete process.env.KAS_REVOKED_LIDS; else process.env.KAS_REVOKED_LIDS = prev.rev;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('auth multi-user accounts, login throttle, and per-user exports/series-locks isolation work', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kas-multi-test-'));
  const prev = { db: process.env.STUDIO_DB_PATH, u: process.env.STUDIO_AUTH_USER, p: process.env.STUDIO_AUTH_PASS, s: process.env.STUDIO_SESSION_SECRET };
  process.env.STUDIO_DB_PATH = path.join(tmpDir, 'multi.db');
  process.env.STUDIO_AUTH_USER = 'boss';
  process.env.STUDIO_AUTH_PASS = 'superpass123';
  process.env.STUDIO_SESSION_SECRET = 'explicit_secret_for_tests_only_123456';
  try {
    const dbMod = await import('../lib/shared-db.js');
    const authMod = await import('../lib/auth.js');
    const jqMod = await import('../lib/job-queue.js');
    dbMod.closeSharedDb();

    // Per-user exports + series_locks + pruneOldExports
    dbMod.putExportRecord({ id: 'e_alice', name: 'alice.mp4', size: 100, ownerKey: 'alice' });
    dbMod.putExportRecord({ id: 'e_bob', name: 'bob.mp4', size: 200, ownerKey: 'bob' });
    assert.equal(dbMod.listExports(10, { ownerKey: 'alice' }).length, 1);
    assert.equal(dbMod.getExportRecord('e_bob', { ownerKey: 'alice' }), null);
    assert.equal(dbMod.deleteExportRecord('e_bob', { ownerKey: 'alice' }), false);
    assert.equal(dbMod.deleteExportRecord('e_alice', { ownerKey: 'alice' }), true);

    dbMod.dbUpsertSeriesLock({ id: 's1', titleKm: 'A', cast: {}, ownerKey: 'alice' });
    assert.equal(dbMod.dbGetSeriesLock('s1', { ownerKey: 'bob' }), null);
    assert.equal(dbMod.dbGetSeriesLock('s1', { ownerKey: 'alice' }).titleKm, 'A');

    // Job queue lane isolation: slow tts_voxcpm never blocks fast tts claim
    const jVox = jqMod.enqueueJob('tts_voxcpm', { text: 'slow' }, { ownerKey: 'alice' });
    const jFast = jqMod.enqueueJob('tts', { text: 'fast' }, { ownerKey: 'bob' });
    assert.equal(jqMod.claimNextJob(1, { excludeTypes: ['tts_voxcpm'] }).id, jFast.id);
    assert.equal(jqMod.claimNextJob(1, { onlyTypes: ['tts_voxcpm'] }).id, jVox.id);

    // Multi-user auth + brute-force 429 throttle
    const srv = http.createServer(async (req, res) => {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (await authMod.handleAuth(req, res, url.pathname)) return;
      res.writeHead(404); res.end();
    });
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    const port = srv.address().port;
    const reqJson = (method, p, body = null, cookie = '', ip = '10.0.0.1') => new Promise((resolve, reject) => {
      const payload = body ? JSON.stringify(body) : null;
      const req = http.request({
        hostname: '127.0.0.1', port, path: p, method,
        headers: {
          'X-Forwarded-For': ip,
          ...(payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...(cookie ? { Cookie: cookie } : {}),
        },
      }, res => {
        let raw = '';
        res.on('data', d => { raw += d; });
        res.on('end', () => resolve({ status: res.statusCode, body: raw ? JSON.parse(raw) : {}, cookie: (res.headers['set-cookie']?.[0] || '').split(';')[0] }));
      });
      req.on('error', reject);
      if (payload) req.write(payload);
      req.end();
    });
    try {
      const adminLogin = await reqJson('POST', '/api/auth/login', { username: 'boss', password: 'superpass123' }, '', '10.0.0.2');
      assert.equal(adminLogin.status, 200);
      assert.equal(adminLogin.body.role, 'admin');

      const created = await reqJson('POST', '/api/auth/users', { username: 'creator1', password: 'password123', role: 'user' }, adminLogin.cookie, '10.0.0.2');
      assert.equal(created.status, 200);

      const userLogin = await reqJson('POST', '/api/auth/login', { username: 'creator1', password: 'password123' }, '', '10.0.0.3');
      assert.equal(userLogin.status, 200);
      assert.equal(userLogin.body.role, 'user');
      assert.equal((await reqJson('GET', '/api/auth/users', null, userLogin.cookie, '10.0.0.3')).status, 403);

      // 10 bad passwords trigger 429 throttle for that IP
      for (let i = 0; i < 10; i++) {
        assert.equal((await reqJson('POST', '/api/auth/login', { username: 'boss', password: 'wrong' }, '', '10.0.0.99')).status, 401);
      }
      assert.equal((await reqJson('POST', '/api/auth/login', { username: 'boss', password: 'wrong' }, '', '10.0.0.99')).status, 429);
    } finally {
      srv.close();
      dbMod.closeSharedDb();
    }
  } finally {
    if (prev.db === undefined) delete process.env.STUDIO_DB_PATH; else process.env.STUDIO_DB_PATH = prev.db;
    if (prev.u === undefined) delete process.env.STUDIO_AUTH_USER; else process.env.STUDIO_AUTH_USER = prev.u;
    if (prev.p === undefined) delete process.env.STUDIO_AUTH_PASS; else process.env.STUDIO_AUTH_PASS = prev.p;
    if (prev.s === undefined) delete process.env.STUDIO_SESSION_SECRET; else process.env.STUDIO_SESSION_SECRET = prev.s;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('stageExtractedRepoToAppServer rejects incompatible new npm dependencies', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kas-stage-test-'));
  try {
    const { stageExtractedRepoToAppServer } = await import('../lib/updater.js');
    const curRoot = path.join(tmpDir, 'cur');
    const extDir = path.join(tmpDir, 'ext');
    const stagedDir = path.join(tmpDir, 'staged');
    fs.mkdirSync(path.join(extDir, 'public'), { recursive: true });
    fs.mkdirSync(curRoot, { recursive: true });
    fs.writeFileSync(path.join(curRoot, 'package.json'), JSON.stringify({ version: '1.0.5', dependencies: { 'mp4-muxer': '^5.2.2' } }));
    fs.writeFileSync(path.join(extDir, 'package.json'), JSON.stringify({ version: '1.0.6', dependencies: { 'mp4-muxer': '^5.2.2', 'new-pkg': '^1.0.0' } }));
    fs.writeFileSync(path.join(extDir, 'server.js'), '// srv');
    fs.writeFileSync(path.join(extDir, 'public', 'index.html'), '<h1>ok</h1>');
    assert.throws(
      () => stageExtractedRepoToAppServer(extDir, stagedDir, curRoot),
      /requires full installer update/i
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('resolveExportFormat and freeFile keep Cover PNG and Thumbnail JPG as image files with intact suffixes', async () => {
  const { resolveExportFormat, freeFile } = await import('../lib/folder.js');

  assert.deepEqual(resolveExportFormat('png', 'application/octet-stream', 'cover'), { ext: '.png', mime: 'image/png' });
  assert.deepEqual(resolveExportFormat('.PNG', '', 'cover'), { ext: '.png', mime: 'image/png' });
  assert.deepEqual(resolveExportFormat('jpg', '', 'thumb'), { ext: '.jpg', mime: 'image/jpeg' });
  assert.deepEqual(resolveExportFormat('jpeg', '', 'thumb'), { ext: '.jpg', mime: 'image/jpeg' });
  assert.deepEqual(resolveExportFormat('webp', '', 'cover'), { ext: '.webp', mime: 'image/webp' });
  assert.deepEqual(resolveExportFormat('srt', '', 'subs'), { ext: '.srt', mime: 'text/plain; charset=utf-8' });
  assert.deepEqual(resolveExportFormat('txt', '', 'kit'), { ext: '.txt', mime: 'text/plain; charset=utf-8' });
  assert.deepEqual(resolveExportFormat('', 'image/png', 'cover'), { ext: '.png', mime: 'image/png' });
  assert.deepEqual(resolveExportFormat('', 'image/jpeg', 'thumb'), { ext: '.jpg', mime: 'image/jpeg' });
  assert.deepEqual(resolveExportFormat('', 'text/plain; charset=utf-8', 'story.km.srt'), { ext: '.srt', mime: 'text/plain; charset=utf-8' });
  assert.deepEqual(resolveExportFormat('', '', 'cover.png'), { ext: '.png', mime: 'image/png' });
  assert.deepEqual(resolveExportFormat('', '', 'video'), { ext: '.mp4', mime: 'video/mp4' });
  assert.equal(resolveExportFormat('exe', '', 'bad'), null);

  // Extension stripping avoids double extensions (.png.png, .srt.srt)
  const pngFile = await freeFile('test-cover.png', '.png', 'unit_test_profile');
  assert.ok(pngFile.endsWith('test-cover.png') && !pngFile.endsWith('.png.png'), `Unexpected: ${pngFile}`);

  // Long Khmer titles preserve Cover 9x16 and Cover 16x9 suffixes instead of colliding on "Cov"
  const longTitle = 'របងភ្លើងមើលមិនឃើញ៖ សុវត្ថិភាព Wi-Fi ផ្ទះ ការបែងចែក Guest Network និងការប្រុងប្រយ័ត្នទូទៅ 9x16 2026-12-26';
  const c9 = path.basename(await freeFile(`${longTitle} Cover 9x16`, '.png', 'unit_test_profile'));
  const c16 = path.basename(await freeFile(`${longTitle} Cover 16x9`, '.png', 'unit_test_profile'));
  assert.ok(c9.endsWith('Cover 9x16.png'), `Missing Cover 9x16 suffix: ${c9}`);
  assert.ok(c16.endsWith('Cover 16x9.png'), `Missing Cover 16x9 suffix: ${c16}`);
  assert.ok(c9.length <= 104 && c16.length <= 104, `Filename too long: ${c9.length}, ${c16.length}`);
  assert.notEqual(c9, c16);
});

test('VoxCPM2 cross-beat role locking, 20-emotion prompts, persona separation, and latest Khmer normalizer work', async () => {
  const { normalizeKhmer } = await import('../lib/khmer-normalizer.js');
  const { resolveStoryEmotionPrompt, STORY_EMOTION_PROMPTS } = await import('../lib/voxcpm-tunes.js');
  const { classifyRolePersona, geminiVoiceSpecFor, setStoryVoicePrefs } = await import('../public/js/gemini-tts-studio.js');
  const vox = await import('../lib/voxcpm-tts.js');
  const dbMod = await import('../lib/shared-db.js');

  // 1. Latest Khmer normalizer repairs, phonetics, boundary spacing, and repetition exceptions
  const n1 = normalizeKhmer('ជួយអ្នកភ្លាមៗ៖ ExportជាMP4 ក្នុងStudio។');
  assert.ok(n1.includes('ភ្លាម ភ្លាម'), `Expected ភ្លាម ភ្លាម, got: ${n1}`);
  assert.ok(!n1.includes('៖'), `Expected ៖ converted to breath pause, got: ${n1}`);
  assert.ok(n1.includes('អ៊ិចស្ពត') && n1.includes('អឹមភីហ្វ័រ') && n1.includes('ស្ទូឌីយោ'), `Expected Khmer phonetics, got: ${n1}`);

  // Compound vowel repair (េ + ា -> ោ)
  assert.ok(normalizeKhmer('កេ\u17B6').includes('កោ'), 'Expected compound vowel repair');

  // 2. All 20 emotions map to distinct Cloud GPU acting directions
  const emoKeys = Object.keys(STORY_EMOTION_PROMPTS).filter(k => k !== 'natural');
  assert.ok(emoKeys.length >= 20);
  assert.notEqual(resolveStoryEmotionPrompt('scared'), resolveStoryEmotionPrompt('surprised'));
  assert.notEqual(resolveStoryEmotionPrompt('cry'), resolveStoryEmotionPrompt('sad'));
  assert.notEqual(resolveStoryEmotionPrompt('love'), resolveStoryEmotionPrompt('relieved'));
  assert.ok(/scared|frightened/i.test(resolveStoryEmotionPrompt('scared')));
  assert.ok(/crying|tearful/i.test(resolveStoryEmotionPrompt('cry')));
  assert.ok(/affectionate|loving/i.test(resolveStoryEmotionPrompt('love')));

  // 3. Role personas distinguish child/elder/male/female/narrator & narrator profile never bleeds into cast
  const story = {
    id: 'st_lock_1',
    cast: {
      h: { gender: 'm', look: 'kid' },
      f: { gender: 'f', look: 'girl' },
      e: { gender: 'm', look: 'grandpa' },
      x: { gender: 'f', look: 'grandma' },
    },
  };
  assert.equal(classifyRolePersona(story, 'n', 'f').id, 'narrator_f');
  assert.equal(classifyRolePersona(story, 'n', 'm').id, 'narrator_m');
  assert.equal(classifyRolePersona(story, 'h', 'f').id, 'child_m');
  assert.equal(classifyRolePersona(story, 'f', 'f').id, 'young_f');
  assert.equal(classifyRolePersona(story, 'e', 'f').id, 'elder_m');
  assert.equal(classifyRolePersona(story, 'x', 'f').id, 'elder_f');

  setStoryVoicePrefs({ roleRefs: { n: 'my_narr_prof', h: '', f: '', e: '', x: '' }, singleVoiceAllRoles: false });
  // Default Hybrid mode: Narrator -> VoxCPM2 (with Edge fallback), Characters -> Edge TTS!
  const hybN = geminiVoiceSpecFor(story, 'n', 'km', 'm', 'angry');
  const hybH = geminiVoiceSpecFor(story, 'h', 'km', 'm', 'scared');
  assert.equal(hybN.provider, 'voxcpm');
  assert.equal(hybN.hybridFallback, true);
  assert.equal(hybN.edgeFallbackVoice, 'Charon');
  assert.equal(hybH.provider, 'edge');
  assert.equal(hybH.voiceId, 'Puck');
  // Explicit Edge-only mode locks narrator to Charon/Aoede
  assert.equal(geminiVoiceSpecFor(story, 'n', 'km', 'm', 'angry', 'edge').provider, 'edge');
  assert.equal(geminiVoiceSpecFor(story, 'n', 'km', 'm', 'angry', 'edge').voiceId, 'Charon');
  // Explicit VoxCPM2 selection preserves strict role-anchor & custom narrator profile
  const nSpec = geminiVoiceSpecFor(story, 'n', 'km', 'm', 'angry', 'voxcpm');
  const hSpec = geminiVoiceSpecFor(story, 'h', 'km', 'm', 'scared', 'voxcpm');
  assert.equal(nSpec.voiceId, 'my_narr_prof');
  assert.equal(nSpec.stylePrompt, ''); // narrator ignores per-beat random emotion
  assert.equal(hSpec.voiceId, '__design__'); // hero never inherits narrator profile when singleVoiceAllRoles=false
  assert.ok(hSpec.anchorKey.includes('child_m'));
  assert.ok(/scared|frightened/i.test(hSpec.emotionStyle));

  // 4. Cache key isolates anchorKey, personaPrompt, steps, cfgValue, emotionStyle
  const kBase = vox.computeVoxCpmCacheKey({ text: 'សួស្តី', anchorKey: 'a1', personaPrompt: 'boy', steps: 12, cfgValue: 2.0 });
  const kStep = vox.computeVoxCpmCacheKey({ text: 'សួស្តី', anchorKey: 'a1', personaPrompt: 'boy', steps: 20, cfgValue: 2.0 });
  const kRole = vox.computeVoxCpmCacheKey({ text: 'សួស្តី', anchorKey: 'a2', personaPrompt: 'elder', steps: 12, cfgValue: 2.0 });
  const kEmo = vox.computeVoxCpmCacheKey({ text: 'សួស្តី', anchorKey: 'a1', personaPrompt: 'boy', emotionStyle: 'angry shouting', steps: 12, cfgValue: 2.0 });
  assert.notEqual(kBase, kStep);
  assert.notEqual(kBase, kRole);
  assert.notEqual(kBase, kEmo);

  // 5. WAV integrity validation rejects silent / truncated / muffled clips
  assert.equal(vox.validateGeneratedWavStats({ dur: 0.1, rms: 0.001, isMuffled: false }, 'សួស្តី').ok, false);
  assert.equal(vox.validateGeneratedWavStats({ dur: 0.3, rms: 0.1, isMuffled: false }, 'សួស្តីបងប្អូនទាំងអស់គ្នាថ្ងៃនេះ').ok, false);
  assert.equal(vox.validateGeneratedWavStats({ dur: 2.0, rms: 0.1, isMuffled: true }, 'សួស្តី').ok, false);
  assert.equal(vox.validateGeneratedWavStats({ dur: 2.0, rms: 0.1, isMuffled: false }, 'សួស្តីបងប្អូន').ok, true);

  // 6. Live mock Cloud GPU server proves Beat 1 creates role anchor (design) and Beat 2 locks onto it (reference)!
  const sr = 48000;
  const makeToneWav = (freq = 320, durSec = 1.6) => {
    const n = Math.floor(sr * durSec);
    const buf = Buffer.alloc(44 + n * 2);
    buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8);
    buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
    buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
    buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
    for (let i = 0; i < n; i++) {
      // Combine fundamental + bright harmonic so diffRatio passes non-muffled check!
      const s = 0.25 * Math.sin(2 * Math.PI * freq * i / sr) + 0.12 * Math.sin(2 * Math.PI * 2400 * i / sr);
      buf.writeInt16LE(Math.round(s * 32767), 44 + i * 2);
    }
    return buf;
  };
  const calls = [];
  const mockWav = makeToneWav();
  const mockSrv = http.createServer(async (req, res) => {
    if (req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, loaded: true, model_id: 'sumnim/VoxCPM2-Khmer' }));
      return;
    }
    if (req.url === '/generate') {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const raw = Buffer.concat(chunks).toString('latin1');
      const getField = name => {
        const m = new RegExp(`name="${name}"\\r\\n\\r\\n([^\\r]*)`).exec(raw);
        return m ? m[1] : '';
      };
      calls.push({
        cloneMode: getField('clone_mode'),
        style: getField('style'),
        hasRefAudio: raw.includes('name="ref_audio"'),
        steps: getField('steps'),
      });
      res.writeHead(200, { 'Content-Type': 'audio/wav' });
      res.end(mockWav);
      return;
    }
    res.writeHead(404); res.end();
  });
  await new Promise(r => mockSrv.listen(0, '127.0.0.1', r));
  const mockPort = mockSrv.address().port;
  const tmpDbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kas-voxlock-'));
  const prevDb = process.env.STUDIO_DB_PATH;
  process.env.STUDIO_DB_PATH = path.join(tmpDbDir, 'lock.db');
  dbMod.closeSharedDb();
  try {
    vox.savePoolConfig({
      endpoints: [{ id: 'ep_mock', name: 'Mock GPU', modelId: 'sumnim/VoxCPM2-Khmer', serverUrl: `http://127.0.0.1:${mockPort}`, enabled: true, priority: 1 }],
      activeEndpointId: 'ep_mock',
      cleanRefNoise: false,
    });
    await vox.clearRoleAnchors();
    const ak = `kas_test_lock_${Date.now()}`;
    await vox.speakVoxCpm({
      text: 'សួស្តីបងប្អូនទាំងអស់គ្នា',
      voiceId: '__design__',
      cloneMode: 'design',
      anchorKey: ak,
      personaPrompt: 'clear warm calm adult Cambodian female narrator',
      isNarrator: true,
      emotionStyle: 'angry shouting', // must be ignored for narrator!
      mastering: 'none',
      useCache: false,
      steps: 16,
    });
    await vox.speakVoxCpm({
      text: 'ថ្ងៃនេះយើងមានរឿងថ្មីមួយ',
      voiceId: '__design__',
      cloneMode: 'design',
      anchorKey: ak,
      personaPrompt: 'clear warm calm adult Cambodian female narrator',
      isNarrator: true,
      emotionStyle: 'scared frightened', // must be ignored for narrator!
      mastering: 'none',
      useCache: false,
      steps: 16,
    });
    assert.equal(calls.length, 2, `Expected 2 GPU calls, got ${calls.length}`);
    assert.equal(calls[0].cloneMode, 'design');
    assert.equal(calls[0].hasRefAudio, false);
    assert.ok(calls[0].style.includes('female narrator') && !calls[0].style.includes('angry'), `Unexpected narrator beat1 style: ${calls[0].style}`);
    assert.equal(calls[0].steps, '16');
    assert.equal(calls[1].cloneMode, 'ultimate'); // prompt_wav + prompt_text + reference_wav lock!
    assert.equal(calls[1].hasRefAudio, true);
    assert.equal(calls[1].style, ''); // locked narrator stays even & ignores random emotion!

    // Character beat with default STRICT Voice Lock:
    //   Beat 1 establishes clean persona anchor (no wild emotion distortion)
    //   Beat 2 (>16 chars) locks via ultimate + empty style (same exact rock-solid lock as Narrator!)
    //   Beat 3 (<=16 chars) locks via reference + empty style (avoids ref_text leak)
    //   Beat 4 (gentle mode) sends safe prosody-only cue (no speaker-swapping words)
    //   Beat 5 (expressive mode) sends full 20-emotion cue
    const charAk = `kas_test_char_${Date.now()}`;
    await vox.speakVoxCpm({
      text: 'ជំរាបសួរលោកតា តើលោកតាសុខសប្បាយទេ',
      voiceId: '__design__',
      cloneMode: 'design',
      anchorKey: charAk,
      personaPrompt: 'young boy child bright clear cheerful playful voice',
      emotionStyle: resolveStoryEmotionPrompt('angry'),
      isNarrator: false,
      mastering: 'none',
      useCache: false,
    });
    await vox.speakVoxCpm({
      text: 'ជួយខ្ញុំផង ខ្ញុំភ័យណាស់',
      voiceId: '__design__',
      cloneMode: 'design',
      anchorKey: charAk,
      personaPrompt: 'young boy child bright clear cheerful playful voice',
      emotionStyle: resolveStoryEmotionPrompt('scared'),
      isNarrator: false,
      mastering: 'none',
      useCache: false,
    });
    await vox.speakVoxCpm({
      text: 'បាទលោកតា!',
      voiceId: '__design__',
      cloneMode: 'design',
      anchorKey: charAk,
      personaPrompt: 'young boy child bright clear cheerful playful voice',
      isNarrator: false,
      mastering: 'none',
      useCache: false,
    });
    await vox.speakVoxCpm({
      text: 'ជួយខ្ញុំផង ខ្ញុំភ័យណាស់',
      voiceId: '__design__',
      cloneMode: 'design',
      anchorKey: charAk,
      personaPrompt: 'young boy child bright clear cheerful playful voice',
      emotionStyle: 'scared',
      emotionStyleMode: 'gentle',
      isNarrator: false,
      mastering: 'none',
      useCache: false,
    });
    await vox.speakVoxCpm({
      text: 'ជួយខ្ញុំផង ខ្ញុំភ័យណាស់',
      voiceId: '__design__',
      cloneMode: 'design',
      anchorKey: charAk,
      personaPrompt: 'young boy child bright clear cheerful playful voice',
      emotionStyle: 'scared',
      emotionStyleMode: 'expressive',
      isNarrator: false,
      mastering: 'none',
      useCache: false,
    });
    assert.equal(calls[2].cloneMode, 'design');
    assert.ok(calls[2].style.includes('young boy child') && !calls[2].style.includes('angry'), `Anchor beat must stay clean persona: ${calls[2].style}`);
    assert.equal(calls[3].cloneMode, 'ultimate');
    assert.equal(calls[3].hasRefAudio, true);
    assert.equal(calls[3].style, ''); // strict lock keeps speaker 100% locked!
    assert.equal(calls[4].cloneMode, 'reference'); // short line safely drops prompt_text
    assert.equal(calls[4].hasRefAudio, true);
    assert.equal(calls[4].style, '');
    assert.equal(calls[5].style, 'nervous worried tone'); // gentle prosody-only cue
    assert.ok(!/shouting|whispering|sobbing|breathy|screaming|loud|quiet|deep|high|voice/i.test(calls[5].style));
    assert.ok(/scared|frightened/i.test(calls[6].style)); // expressive opt-in works
  } finally {
    await vox.clearRoleAnchors();
    mockSrv.close();
    dbMod.closeSharedDb();
    if (prevDb === undefined) delete process.env.STUDIO_DB_PATH; else process.env.STUDIO_DB_PATH = prevDb;
    fs.rmSync(tmpDbDir, { recursive: true, force: true });
  }
});

test('export-stream writes chunks at arbitrary byte offsets, finalizes cleanly, and removes .part on cancel', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kas-stream-test-'));
  const prevDb = process.env.STUDIO_DB_PATH;
  process.env.STUDIO_DB_PATH = path.join(tmpDir, 'stream.db');
  try {
    const dbMod = await import('../lib/shared-db.js');
    const { handleExportStream } = await import('../lib/export-stream.js');
    dbMod.closeSharedDb();
    dbMod.dbSetKv('export_dir:unit_stream_prof', tmpDir);

    const srv = http.createServer(async (req, res) => {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (await handleExportStream(req, res, url.pathname, url)) return;
      res.writeHead(404); res.end();
    });
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    const port = srv.address().port;
    const reqRaw = (method, p, data = null, headers = {}) => new Promise((resolve, reject) => {
      const req = http.request({ hostname: '127.0.0.1', port, path: p, method, headers }, res => {
        const chunks = [];
        res.on('data', d => chunks.push(d));
        res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') }));
      });
      req.on('error', reject);
      if (data) req.write(data);
      req.end();
    });

    try {
      // 1. Start -> write chunk at 0 -> write chunk at 10 -> patch bytes 2..6 (simulating mdat size patch) -> finish
      const start = await reqRaw('POST', '/api/export-stream/start', JSON.stringify({ name: 'stream-unit-test', ext: 'mp4', mime: 'video/mp4' }), { 'Content-Type': 'application/json', 'X-KAS-Profile': 'unit_stream_prof' });
      assert.equal(start.status, 200);
      assert.ok(start.body.sid);
      const sid = start.body.sid;

      assert.equal((await reqRaw('PUT', `/api/export-stream/${sid}?pos=0`, Buffer.from('0000000000'))).status, 200);
      assert.equal((await reqRaw('PUT', `/api/export-stream/${sid}?pos=10`, Buffer.from('HELLOWORLD'))).status, 200);
      assert.equal((await reqRaw('PUT', `/api/export-stream/${sid}?pos=2`, Buffer.from('MP4!'))).status, 200);

      const fin = await reqRaw('POST', `/api/export-stream/${sid}/finish`);
      assert.equal(fin.status, 200);
      assert.equal(fin.body.size, 20);
      const diskBytes = fs.readFileSync(fin.body.file).toString('ascii');
      assert.equal(diskBytes, '00MP4!0000HELLOWORLD');
      assert.equal(fs.existsSync(`${fin.body.file}.part`), false);
      fs.rmSync(fin.body.file, { force: true });

      // 2. Start -> write -> DELETE removes .part cleanly
      const start2 = await reqRaw('POST', '/api/export-stream/start', JSON.stringify({ name: 'stream-cancel-test', ext: 'mp4', mime: 'video/mp4' }), { 'Content-Type': 'application/json', 'X-KAS-Profile': 'unit_stream_prof' });
      const sid2 = start2.body.sid;
      await reqRaw('PUT', `/api/export-stream/${sid2}?pos=0`, Buffer.from('TEMP'));
      assert.equal(fs.existsSync(`${start2.body.file}.part`), true);
      assert.equal((await reqRaw('DELETE', `/api/export-stream/${sid2}`)).status, 200);
      assert.equal(fs.existsSync(`${start2.body.file}.part`), false);
    } finally {
      srv.close();
      dbMod.closeSharedDb();
    }
  } finally {
    if (prevDb === undefined) delete process.env.STUDIO_DB_PATH; else process.env.STUDIO_DB_PATH = prevDb;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Edge TTS is the default provider, keeps VoxCPM2 selectable, and strips emotion tags cleanly', async () => {
  const edge = await import('../lib/edge-tts-service.js');
  const vox = await import('../lib/voxcpm-tts.js');

  assert.equal(edge.isVoxCpmRequest({}), false);
  assert.equal(edge.isVoxCpmRequest({ provider: 'edge' }), false);
  assert.equal(edge.isVoxCpmRequest({ provider: 'voxcpm' }), true);
  assert.equal(vox.isVoxCpmProviderSelected({}), false);
  assert.equal(vox.isVoxCpmProviderSelected({ provider: 'voxcpm' }), true);

  const nar = edge.stripEmotionTagsAndExtractProsody('[excited] សួស្តីកម្ពុជា!', '', 'Aoede', null, true);
  assert.equal(nar.voice, 'km-KH-SreymomNeural');
  assert.equal(nar.text.includes('excited'), false);

  const boy = edge.stripEmotionTagsAndExtractProsody('[angry] ឈប់ភ្លាម!', '', 'Achird', null, false);
  assert.equal(boy.voice, 'km-KH-PisethNeural');
  assert.equal(boy.text.includes('angry'), false);

  const k1 = edge.computeEdgeCacheKey({ text: 'សួស្តី', voice: 'Aoede', isNarrator: true });
  const k2 = edge.computeEdgeCacheKey({ text: 'សួស្តី', voice: 'Charon', isNarrator: true });
  assert.notEqual(k1, k2);

  // Check /api/edge-tts/status and /api/edge-tts/cache-batch
  const srv = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (await edge.handleEdgeTts(req, res, url.pathname)) return;
    res.writeHead(404); res.end('{}');
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;
  try {
    const st = await (await fetch(`http://127.0.0.1:${port}/api/edge-tts/status`)).json();
    assert.equal(st.ok, true);
    assert.equal(st.provider, 'edge');
    assert.equal(st.engine, 'edge-tts');

    const batch = await (await fetch(`http://127.0.0.1:${port}/api/edge-tts/cache-batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: [{ text: '__never_cached_xyz__', voice: 'Aoede', isNarrator: true }] }),
    })).json();
    assert.deepEqual(batch.hits, []);
  } finally {
    srv.close();
    edge.shutdownEdgeDaemon();
  }
});

test('voxcpm-hf-free parses Gradio SSE, enforces *.hf.space allowlist, and maps voices without tokens', async () => {
  const hf = await import('../lib/voxcpm-hf-free.js');
  assert.equal(hf.isAllowedHfUrl('https://muyleanging-voxpocket-v6-demo.hf.space/gradio_api/file=/tmp/a.wav'), true);
  assert.equal(hf.isAllowedHfUrl('http://muyleanging-voxpocket-v6-demo.hf.space/a.wav'), false);
  assert.equal(hf.isAllowedHfUrl('https://evil.example.com/a.wav'), false);

  assert.equal(hf.resolveVoxCpmVoiceDesc('clear warm calm adult Cambodian female narrator storyteller voice', true), hf.VOXCPM_VOICE_DESCS.adult_f);
  assert.equal(hf.resolveVoxCpmVoiceDesc('Charon', true), hf.VOXCPM_VOICE_DESCS.adult_m);
  assert.equal(hf.resolveVoxCpmVoiceDesc('Leda', false), hf.VOXCPM_VOICE_DESCS.young_f);
  assert.equal(hf.resolveVoxCpmVoiceDesc('Algenib', false), hf.VOXCPM_VOICE_DESCS.elder_m);

  assert.equal(hf.deterministicSeed('narr_story_1'), hf.deterministicSeed('narr_story_1'));
  assert.notEqual(hf.deterministicSeed('narr_story_1'), hf.deterministicSeed('narr_story_2'));

  const ok = hf.parseGradioSse('event: heartbeat\ndata: null\n\nevent: complete\ndata: [{"url":"https://muyleanging-voxpocket-v6-demo.hf.space/gradio_api/file=/tmp/ok.wav"},"Done: 2.1s"]\n\n');
  assert.equal(ok.ok, true);
  assert.ok(ok.audioUrl.endsWith('/tmp/ok.wav'));

  const err = hf.parseGradioSse('event: error\ndata: {"message":"ZeroGPU quota exceeded"}\n\n');
  assert.equal(err.ok, false);
  assert.ok(/quota/i.test(err.error));
});

test('all multi-video exportMp4 callers pass streamSave and quality to prevent ArrayBuffer OOM', () => {
  for (const rel of ['public/js/app.js', 'public/js/batch-export.js', 'public/js/export-queue-ui.js', 'public/js/retention-qc.js']) {
    const src = fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
    assert.ok(src.includes('streamSave:'), `${rel} must pass streamSave to exportMp4`);
  }
  const batchSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/batch-export.js'), 'utf8');
  assert.equal((batchSrc.match(/streamSave:/g) || []).length, 2, 'batch-export must stream both 16:9 and 9:16 MP4');
  assert.ok(batchSrc.includes('r16.streamed') && batchSrc.includes('r9.streamed'), 'batch-export must accept streamed metadata without PUTing');
});

test('Cover 9:16/16:9 removed from Batch Export Outputs and Thumbnail JPG configured outside for Batch', async () => {
  const api = await import('../lib/studio-pro-api.js');
  const bpSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/brand-presets-ui.js'), 'utf8');
  const batchSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/batch-export.js'), 'utf8');
  const htmlSrc = fs.readFileSync(path.join(process.cwd(), 'public/index.html'), 'utf8');

  // Legacy cover_9x16 / cover_16x9 keys are stripped on backend normalization
  const norm = api.normalizePresetExportOutputs({ mp4_9x16: false, cover_9x16: true, cover_16x9: true, thumb_jpg: false });
  assert.deepEqual(Object.keys(norm).sort(), ['mp4_16x9', 'mp4_9x16', 'postkit', 'srt', 'thumb_jpg']);
  assert.equal(norm.mp4_9x16, false);
  assert.equal(norm.thumb_jpg, false);
  assert.equal('cover_9x16' in norm, false);
  assert.equal('cover_16x9' in norm, false);

  // thumbConfig sanitizes ratio, style, flip, and numeric badges safely
  const tc = api.sanitizeThumbConfig({ ratio: '9:16', style: 'vs', flip: 1, ep: 12, part: '3', title: 'Test', scopeKey: 'ep1' });
  assert.equal(tc.ratio, '9:16');
  assert.equal(tc.style, 'vs');
  assert.equal(tc.flip, true);
  assert.equal(tc.ep, 12);
  assert.equal(tc.part, 3);
  const bad = api.sanitizeThumbConfig({ ratio: '4:3', style: 'hack', ep: 99999 });
  assert.equal(bad.ratio, 'auto');
  assert.equal(bad.style, 'classic');
  assert.equal(bad.ep, 999);

  // Removed from Brand Preset checkboxes and Batch Export steps
  assert.ok(!bpSrc.includes('cover_9x16') && !bpSrc.includes('cover_16x9'), 'brand-presets-ui must remove cover_9x16 and cover_16x9');
  assert.ok(!bpSrc.includes("['thumb_jpg',"), 'Thumbnail JPG checkbox must move outside Brand Preset cfg box');
  assert.ok(!batchSrc.includes('cover_9x16') && !batchSrc.includes('cover_16x9'), 'batch-export must remove cover_9x16 and cover_16x9');

  // Outside Thumbnail button + Save-to-Batch + Export modal control exist
  assert.ok(/<button id="thumb"[^>]*>/.test(htmlSrc) && !/<button id="thumb"[^>]*\bhidden\b/.test(htmlSrc), '#thumb must be visible on top bar');
  assert.ok(htmlSrc.includes('id="thumbSaveBatch"'), '#thumbSaveBatch button must exist in Thumbnail modal');
  assert.ok(batchSrc.includes("'kasExpThumbBox'") && batchSrc.includes('id="kasExpThumbOn"') && batchSrc.includes('id="kasExpThumbCfg"'), 'Export modal must host outside Thumbnail Batch controls');
});

test('All export pipelines use Eco pacing, 5s GOP, 8MB chunks, bounded VRAM cache, and cleanup between items', () => {
  const expSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/export.js'), 'utf8');
  const perfSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/perf-tabs.js'), 'utf8');
  const stageSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/stage.js'), 'utf8');
  const batchSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/batch-export.js'), 'utf8');
  const queueSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/export-queue-ui.js'), 'utf8');
  const qcSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/retention-qc.js'), 'utf8');
  const htmlSrc = fs.readFileSync(path.join(process.cwd(), 'public/index.html'), 'utf8');

  assert.ok(expSrc.includes('KEYFRAME_INTERVAL = FPS * 5'), 'export.js must use 5s GOP');
  assert.ok(expSrc.includes('8 * 1024 * 1024'), 'export.js must use 8MB stream chunks');
  assert.ok(expSrc.includes("latencyMode") && expSrc.includes("'quality'"), 'export.js must probe quality latencyMode');
  assert.ok(expSrc.includes('eco = false') && expSrc.includes('trimAllStageCaches(false)'), 'export.js must support Eco mode and pre-trim VRAM');
  assert.ok(perfSrc.includes('this.exportMode ? 2 :'), 'perf-tabs.js must cap exportMode cache to 2 scenes');
  assert.ok(stageSrc.includes('entry[k].width = 0'), 'Stage.reset() must zero offscreen canvas backing stores');
  assert.ok(htmlSrc.includes('id="exportEco"'), 'Export modal must expose Eco mode toggle');
  assert.ok(batchSrc.includes('clearThumbWorkCanvases()') && batchSrc.includes('trimAllStageCaches(false)'), 'batch-export must free caches between steps');
  assert.ok(queueSrc.includes('id="eqQuality"') && queueSrc.includes('id="eqEco"') && queueSrc.includes('clearAudioClipCache()'), 'export-queue must expose quality/eco and free caches per episode');
  assert.ok(qcSrc.includes('eco: Boolean(st.set?.exportEco)') && qcSrc.includes('quality:'), 'retention-qc teaser must honor quality & eco');
});
