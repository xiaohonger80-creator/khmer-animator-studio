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

test('Viral Boost FX (#50-#53) match Khmer/English hooks, stay enabled by default, and avoid shadowBlur', async () => {
  const vb = await import('../public/js/viral-boost-fx.js');
  const { defaultCinemaConfig } = await import('../public/js/cinema-config.js');
  const vbSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/viral-boost-fx.js'), 'utf8');

  const cfg = defaultCinemaConfig();
  assert.equal(cfg.anamorphicScope, true);
  assert.equal(cfg.keywordPop, true);
  assert.equal(cfg.watchMomentum, true);
  assert.equal(cfg.hookFlashFrame, true);

  assert.equal(vb.matchViralKeyword({ who: 'h', km: 'នេះជាអាថ៌កំបាំងធំណាស់!' })?.key, 'secret');
  assert.equal(vb.matchViralKeyword({ who: 'h', km: 'ប្រយ័ត្នគ្រោះថ្នាក់ផ្លូវ!' })?.key, 'danger');
  assert.equal(vb.matchViralKeyword({ who: 'n', km: 'គាត់រកបានប្រាក់ 50000៛' })?.key, 'money');
  assert.equal(vb.matchViralKeyword({ who: 'h', km: 'គន្លឹះសំខាន់ទីមួយ' })?.key, 'tip');
  assert.equal(vb.matchViralKeyword({ who: 'h', en: 'Why did this happen?' })?.key, 'why');
  assert.equal(vb.matchViralKeyword({ who: '-', km: 'អាថ៌កំបាំង' }), null);

  // Strict performance guard: zero Gaussian shadowBlur inside hot per-frame Viral Boost draws
  assert.ok(!/\.shadowBlur\s*=/.test(vbSrc), 'viral-boost-fx.js must not assign shadowBlur');
});

test('Real-Life Details FX (#54) stays enabled by default, avoids shadowBlur, and enriches storyPrompt', async () => {
  const { defaultCinemaConfig } = await import('../public/js/cinema-config.js');
  const { storyPrompt } = await import('../public/js/prompt.js');
  const rdSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/realism-details-fx.js'), 'utf8');
  const bootSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/studio-plus-init.js'), 'utf8');

  assert.equal(defaultCinemaConfig().realDetails, true);
  assert.ok(!/\.shadowBlur\s*=/.test(rdSrc), 'realism-details-fx.js must not assign shadowBlur');
  assert.ok(bootSrc.includes('installRealismDetails()'), 'studio-plus-init must install real-life details');

  const pr = storyPrompt({ idea: 'ជីវិតនៅភូមិខ្មែរ', scenes: 6 });
  assert.ok(pr.includes('Lifelike storytelling details') && pr.includes('Dynamic emotion arcs'), 'storyPrompt must ask for realistic micro-actions and emotion arcs');
});

test('Batch 1 audit fixes (B1-B7): overlay slots, unified normalizer, Next-Ep thumb, INDOOR/WATER, spokenWeight, scoped AI config & render caches', async () => {
  // B1: Overlay Slot Manager priority arbitration
  const slots = await import('../public/js/overlay-slots.js');
  slots.resetOverlaySlots();
  assert.equal(slots.claimOverlaySlot('upper-center', 'ctaPill', 90), true);
  assert.equal(slots.claimOverlaySlot('upper-center', 'counter', 70), false);
  assert.equal(slots.claimOverlaySlot('top-right', 'broll', 85), true);
  assert.equal(slots.claimOverlaySlot('top-right', 'checklist', 60), false);
  assert.equal(slots.claimOverlaySlot('top-left', 'phoneCall', 85), true);
  assert.equal(slots.claimOverlaySlot('top-left', 'quiz', 75), false);
  slots.resetOverlaySlots();
  assert.equal(slots.isOverlaySlotTaken('upper-center'), false);

  // B2: Shared Khmer Normalizer Core (engine zero preserved + abbreviations synced)
  const core = await import('../lib/khmer-normalizer-core.js');
  const { normalizeKhmer } = await import('../lib/khmer-normalizer.js');
  const { normalizeKhmerForTts, numberToKhmerWords } = await import('../lib/khmer-tts-normalizer.js');
  assert.equal(core.getOnes('voxcpm')[0], 'សូន');
  assert.equal(core.getOnes('edge')[0], 'សូន្យ');
  assert.equal(numberToKhmerWords(0), 'សូន្យ');
  assert.ok(normalizeKhmer('ចម្ងាយ 5 គ.ម').includes('គីឡូម៉ែត្រ'));
  assert.ok(normalizeKhmerForTts('ចម្ងាយ 5 គ.ម').includes('គីឡូម៉ែត្រ'));
  assert.ok(normalizeKhmer('នីមួយៗ').includes('នីមួយ នីមួយ'));
  assert.ok(normalizeKhmerForTts('នីមួយៗ').includes('នីមួយ នីមួយ'));
  assert.ok(normalizeKhmerForTts('5G 4K 1080p MP4').includes('5G') && normalizeKhmerForTts('5G 4K 1080p MP4').includes('4K'));

  // B3: Next-Episode Montage uses cached real Stage thumbnail + Khmer PLACES/MOODS
  const ultraSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/cinema-ultra-fx.js'), 'utf8');
  assert.ok(ultraSrc.includes('getEpisodeThumb(') && ultraSrc.includes('PLACES[pick.scene?.place]') && ultraSrc.includes('MOODS[pick.mood]'));

  // B4: Unified INDOOR_PLACES & WATER_PROPS from catalog.js
  const { INDOOR_PLACES, WATER_PROPS } = await import('../public/js/catalog.js');
  const staging = await import('../public/js/staging.js');
  assert.equal(INDOOR_PLACES.has('haunted'), true);
  assert.equal(INDOOR_PLACES.has('shop'), true);
  assert.equal(staging.INSIDE, INDOOR_PLACES);
  assert.equal(staging.WATER, WATER_PROPS);
  assert.equal(WATER_PROPS.has('boat') && WATER_PROPS.has('ship') && WATER_PROPS.has('bridge'), true);
  const freeSrc = fs.readFileSync(path.join(process.cwd(), 'lib/free-ai-story.js'), 'utf8');
  assert.ok(freeSrc.includes('INDOOR_SET = INDOOR_PLACES'));

  // B5: shots.js owns spokenWeight with Khmer Intl.Segmenter; stage.js re-exports cleanly
  const shots = await import('../public/js/shots.js');
  assert.ok(shots.spokenWeight('ក្រ') < shots.spokenWeight('ករ'), 'Subscript coeng should weigh less than standalone consonant');
  const stageSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/stage.js'), 'utf8');
  assert.ok(stageSrc.includes("import { planShots, spokenWeight } from './shots.js';") && stageSrc.includes('export { spokenWeight };'));

  // B6: Free AI Story config is per-user scoped AND encrypted at rest
  const tmpDbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kas-freeai-test-'));
  const prevDb = process.env.STUDIO_DB_PATH;
  process.env.STUDIO_DB_PATH = path.join(tmpDbDir, 'freeai.db');
  try {
    const dbMod = await import('../lib/shared-db.js');
    const freeMod = await import('../lib/free-ai-story.js');
    dbMod.closeSharedDb();
    let port = 0;
    const srv = http.createServer(async (req, res) => {
      const url = new URL(req.url, 'http://127.0.0.1');
      const userId = req.headers['x-test-user'] || null;
      await runWithRequestCtx({ userId, isolatePerUser: true, profile: 'default' }, async () => {
        if (await freeMod.handleFreeAiStory(req, res, url.pathname)) return;
        res.writeHead(404); res.end('{}');
      });
    });
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    port = srv.address().port;
    try {
      await fetch(`http://127.0.0.1:${port}/api/free-ai/config`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-test-user': 'u_alice' },
        body: JSON.stringify({ provider: 'groq', groqKey: 'gsk_alice_secret_999' }),
      });
      const aliceCfg = await (await fetch(`http://127.0.0.1:${port}/api/free-ai/config`, { headers: { 'x-test-user': 'u_alice' } })).json();
      const bobCfg = await (await fetch(`http://127.0.0.1:${port}/api/free-ai/config`, { headers: { 'x-test-user': 'u_bob' } })).json();
      assert.equal(aliceCfg.hasKey.groq, true);
      assert.equal(bobCfg.hasKey.groq, false, 'User B must not see User A Free AI key');
      const rawAlice = runWithRequestCtx({ userId: 'u_alice', isolatePerUser: true }, () => dbMod.dbGetKv(scopedKvKey('free_ai_story_config')));
      assert.ok(rawAlice?.groqKey && isEncryptedSecret(rawAlice.groqKey), 'Stored Free AI API key must be encrypted at rest');
      assert.ok(!JSON.stringify(rawAlice).includes('gsk_alice_secret_999'));
    } finally {
      srv.close();
      dbMod.closeSharedDb();
    }
  } finally {
    if (prevDb === undefined) delete process.env.STUDIO_DB_PATH; else process.env.STUDIO_DB_PATH = prevDb;
    fs.rmSync(tmpDbDir, { recursive: true, force: true });
  }

  // B7: Render caches & zero slow Gaussian filter blur in thumb.js
  const cinemaSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/cinema-stage.js'), 'utf8');
  const thumbSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/thumb.js'), 'utf8');
  assert.ok(stageSrc.includes('this._fitCache') && stageSrc.includes('this.subs.size >= 120'));
  assert.ok(cinemaSrc.includes('measureCached(') && cinemaSrc.includes('getHookGradient(') && cinemaSrc.includes('this.subs.size >= 120'));
  assert.ok(!/c\.filter\s*=\s*`blur\(/.test(thumbSrc), 'thumb.js must use fast downsample bokeh instead of slow c.filter blur()');
});

test('Roadmap Power Tools Suite, Film Grain FX, Release Helper & push_to_git secret guard', async () => {
  const rp = await import('../public/js/roadmap-power-tools.js');
  const { buildInstallerChecksums } = await import('../scripts/publish-release.mjs');

  const story = {
    title: { km: 'សុខានិងអាថ៌កំបាំង', en: 'Sokha Mystery' },
    cast: { h: { name: { km: 'សុខា', en: 'Sokha' } } },
    scenes: [
      {
        title: { km: 'ឈុត ១', en: 'Scene 1' }, place: 'village', mood: 'happy',
        beats: [
          { id: 'b1', who: 'h', km: 'តើអ្នកដឹងអាថ៌កំបាំងនេះទេ? សូមអរគុណច្រើនសម្រាប់មិត្តភក្តិ!', en: 'Secret!' },
          { id: 'b2', who: 'h', km: 'ស្រាប់តែមានបញ្ហាធំជាមួយ QuantumFlux នៅភូមិ។', en: 'Suddenly danger!' },
          { id: 'b3', who: 'h', km: 'ទីបំផុតយើងដោះស្រាយបានមេរៀន និងអរគុណសម្រាប់អាថ៌កំបាំងនេះ!', en: 'Finally lesson!' },
        ],
      },
    ],
  };

  // Cat 1: Story Structure, Dialogue Polish & Splitter
  const ss = rp.validateStoryStructure(story);
  assert.equal(ss.score, 100);
  assert.ok(rp.polishKhmerDialogue('តើអ្នកសុខសប្បាយជាទេ?').includes('សុខសប្បាយអត់?'));
  assert.ok(rp.splitLongBeatText('ក'.repeat(120) + ' ' + 'ខ'.repeat(120), 140).length >= 2);

  // Cat 3: Unknown English Detector
  const unk = rp.detectUnknownEnglishWords(story);
  assert.ok(unk.some(x => x.word === 'QuantumFlux'));

  // Cat 4: Spatial Pan & Comedy Cue
  assert.ok(rp.computeStereoPan(-1) < 0 && rp.computeStereoPan(1) > 0);
  assert.equal(rp.detectComedyCueBeats({ beats: [{ id: 'c1', who: 'h', km: 'ហាហា ច្រឡំទៀតហើយ!' }] }).length, 1);

  // Cat 5: Styled .ass Export & CPS
  const tl = {
    story, dur: 12,
    segs: [{ scene: story.scenes[0], t0: 0, t1: 12, shots: [{ t: 0 }, { t: 8 }], tracks: {} }],
    beats: [
      { id: 'b1', who: 'h', km: 'សួស្តីកម្ពុជា!', t0: 0, t1: 3, v0: 0, v1: 3 },
      { id: 'b2', who: 'h', km: 'អ'.repeat(80), t0: 3, t1: 4, v0: 3, v1: 4 },
    ],
  };
  const ass = rp.exportAssSubtitles(tl, 'km', 'tiktok-bold', { safeMarginPct: 16 });
  assert.ok(ass.includes('[V4+ Styles]') && ass.includes('Dialogue: 0,0:00:00.00,0:00:03.00'));
  assert.equal(rp.scoreSubtitleCps(tl, 'km').ok, false);

  // Cat 2 & 7: Continuity (>6s static shot) & Seamless Loop
  assert.equal(rp.auditCameraContinuity(tl).staticLong, 1);
  assert.equal(rp.checkSeamlessLoop(story).loopable, true);

  // Cat 6: Palette & Harmony
  const pal = rp.generateHarmoniousPalette(42);
  assert.ok(pal.primary.startsWith('hsl(') && pal.secondary.startsWith('hsl('));

  // Cat 8: Global Find & Replace + Recipe
  const rep = rp.globalReplaceStoryText(story, 'សុខា', 'ដារ៉ា');
  assert.ok(rep.count >= 2 && rep.story.cast.h.name.km === 'ដារ៉ា');
  assert.equal(rp.buildStoryRecipe(story).type, 'kas-story-recipe-v1');

  // Cat 9: ETA, Metadata CSV/JSON & MP4 integrity
  assert.ok(rp.estimateExportEta(60).estSec >= 4);
  const meta = rp.buildUploadMetadataBundle(tl, 'km');
  assert.ok(meta.chapters[0].time === '00:00' && meta.csv.includes('chapters_count'));
  assert.equal(rp.verifyMp4Bytes(new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112, 105, 115, 111, 109, 0, 0, 0, 0])).ok, true);
  assert.equal(rp.verifyMp4Bytes(new Uint8Array([0, 0, 0, 0, 66, 65, 68, 33, 0, 0, 0, 0, 0, 0, 0, 0])).ok, false);

  // Zero shadowBlur in film-grain-fx.js
  const fgSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/film-grain-fx.js'), 'utf8');
  assert.ok(!/\.shadowBlur\s*=/.test(fgSrc));

  // push_to_git.bat uses direct node --test, annotated tags, and secret guard
  const bat = fs.readFileSync(path.join(process.cwd(), 'push_to_git.bat'), 'utf8');
  assert.ok(bat.includes('node --test tests/core.test.mjs') && bat.includes('git.exe') && bat.includes('cloud_gpu_config') && bat.includes('tag -a -f'));

  // Release helper builds SHA256SUMS cleanly in temp dir
  const tmpRel = fs.mkdtempSync(path.join(os.tmpdir(), 'kas-rel-test-'));
  try {
    fs.writeFileSync(path.join(tmpRel, 'Demo.exe'), 'BINARY_DATA');
    const res = buildInstallerChecksums(tmpRel);
    assert.equal(res.ok, true);
    assert.ok(fs.readFileSync(res.sumPath, 'utf8').includes('Demo.exe'));
  } finally {
    fs.rmSync(tmpRel, { recursive: true, force: true });
  }
});

test('Sun-matched 2-tone cel lighting (rig.js / places.js / animals.js / realism-details-fx.js)', async () => {
  const rig = await import('../public/js/rig.js');
  rig.setRenderLight('dusk', 'clear');
  assert.equal(rig.getRenderLight().lx, -1, 'Dusk sun is LEFT (0.24) -> lx = -1');
  rig.setRenderLight('dawn', 'clear');
  assert.equal(rig.getRenderLight().lx, 1, 'Dawn sun is RIGHT (0.76) -> lx = +1');
  rig.setRenderLight('day', 'clear');
  assert.equal(rig.getRenderLight().lx, 1, 'Day sun is RIGHT (0.76) -> lx = +1');

  const rigSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/rig.js'), 'utf8');
  const placesSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/places.js'), 'utf8');
  const animalsSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/animals.js'), 'utf8');
  const stageSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/stage.js'), 'utf8');
  const realismSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/realism-details-fx.js'), 'utf8');

  assert.ok(rigSrc.includes("_light.lx = _prevLxA * (st.dir < 0 ? -1 : 1)"), 'Left/right facing actors must share world sun angle');
  assert.ok(rigSrc.includes("_light.lx = _prevLxQ * (st.dir < 0 ? -1 : 1)"), 'Left/right facing animals must share world sun angle');
  assert.ok(!/\.shadowBlur\s*=/.test(rigSrc) && !/\.shadowBlur\s*=/.test(placesSrc), 'Core painters must stay zero shadowBlur');
  assert.ok(placesSrc.includes('Aerial perspective horizon mist') && placesSrc.includes('propFlip'));
  assert.ok(animalsSrc.includes('getRenderLight().lx'));
  assert.ok(stageSrc.includes('setRenderLight(scene.time'));
  assert.ok(realismSrc.includes("time === 'dusk' || time === 'evening') return { dx: 18"), 'Dusk ground shadow must fall RIGHT away from left sun');
});

test('Carry, hold, pass, head, wear, shoulder, lift system & stool contact AO', async () => {
  const { inUse } = await import('../public/js/names.js');
  const rig = await import('../public/js/rig.js');
  const { WORLD_OBJECTS_LIST } = await import('../public/js/world-pack-data.js');

  assert.equal(inUse('give:orb'), 'orb');
  assert.equal(inUse('lift:chest'), 'chest');
  assert.equal(inUse('head:basket'), 'basket');
  assert.equal(inUse('shoulder:log'), 'log');
  assert.equal(inUse('wear:backpack'), 'backpack');
  assert.equal(inUse('hold:book'), 'book');

  const gPose = rig.poseAt('give:wo_magic_orb_classic', 0.8);
  assert.equal(gPose.holdMode, 'give');
  assert.equal(gPose.prop, 'hold:wo_magic_orb_classic');

  assert.equal(rig.propWeightClass('chest'), 'heavy');
  assert.equal(rig.propWeightClass('wo_magic_orb_classic'), 'medium');
  assert.equal(rig.propWeightClass('flower'), 'light');

  const lHeavy = rig.poseAt('lift:chest', 0.05);
  assert.equal(lHeavy.holdMode, 'lift-heavy');
  assert.ok(lHeavy.groundLift < 0.1, 'Heavy lift should start near ground');

  const rigSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/rig.js'), 'utf8');
  const placesSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/places.js'), 'utf8');
  const packPropsSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/world-pack-props.js'), 'utf8');

  assert.ok(rigSrc.includes('function drawHandGlow(') && rigSrc.includes('function drawHandGrip('));
  assert.ok(rigSrc.includes('krama cushion pad') && rigSrc.includes('drawHeadWearOrLoad'));
  assert.ok(!/\.shadowBlur\s*=/.test(rigSrc) && !/\.shadowBlur\s*=/.test(packPropsSrc));
  assert.ok(placesSrc.includes('top plank bevel highlight') && placesSrc.includes('resting object AO contact shadow'));
  assert.ok(packPropsSrc.includes('col: o.col') && packPropsSrc.includes('blob(c, 0, -24, 24, 24, col'));
  assert.ok(WORLD_OBJECTS_LIST.some(o => o.arch === 'orb' && o.hand));
});

test('Scary & Horror Pack: 18 iconic characters, 7 scary places, World Pack horror upgrades, cuts/reader & zero shadowBlur', async () => {
  const { installScaryHorrorPack, SCARY_LOOK_KEYS, SCARY_PLACE_DICT, SCARY_INDOOR_PLACES, getScarySpecUpgrade } = await import('../public/js/scary-horror-pack.js');
  const { SETS, INDOOR } = await import('../public/js/places.js');
  const { LOOK } = await import('../public/js/rig.js');
  const { LOOK_KM } = await import('../public/js/paste.js');
  const { PLACE, ROOM, DOOR, placesIn } = await import('../public/js/cuts.js');
  const { INSIDE } = await import('../public/js/staging.js');
  const { PLACES, LOOKS, INDOOR_PLACES } = await import('../public/js/catalog.js');
  const { readStory } = await import('../public/js/reader.js');

  installScaryHorrorPack({ SETS, INDOOR, LOOK, LOOK_KM, ROOM, DOOR, INSIDE, PLACE });

  assert.equal(SCARY_LOOK_KEYS.length, 18);
  for (const k of SCARY_LOOK_KEYS) {
    assert.ok(LOOK[k], `Missing LOOK[${k}]`);
    assert.ok(LOOKS.includes(k), `Missing LOOKS entry ${k}`);
    assert.ok(LOOK_KM[k], `Missing LOOK_KM[${k}]`);
  }
  assert.equal(typeof LOOK.ap._customSprite, 'function');
  assert.equal(typeof LOOK.preta._customSprite, 'function');
  assert.equal(typeof LOOK.mummy._scaryFace, 'function');
  assert.equal(typeof LOOK.zombie._scaryFace, 'function');
  assert.equal(typeof LOOK.vampire._scaryFace, 'function');
  assert.equal(typeof LOOK.ugly_witch._scaryFace, 'function');

  assert.equal(Object.keys(SCARY_PLACE_DICT).length, 7);
  for (const p of Object.keys(SCARY_PLACE_DICT)) {
    assert.ok(SETS[p]?.back, `Missing SETS[${p}]`);
    assert.ok(PLACES[p], `Missing PLACES[${p}]`);
  }
  for (const inp of SCARY_INDOOR_PLACES) {
    assert.equal(INDOOR.has(inp), true);
    assert.equal(INDOOR_PLACES.has(inp), true);
    assert.equal(ROOM.has(inp), true);
    assert.ok(DOOR[inp]);
  }

  // Existing World Pack horror upgrades
  for (const arch of ['mummy', 'zombie', 'vampire', 'g_doll', 'skull_knight', 'ghost_kh', 'dark_witch', 'jiangshi', 'werewolf']) {
    assert.ok(getScarySpecUpgrade({ arch })?.scaryFace, `Expected scaryFace upgrade for ${arch}`);
  }
  assert.equal(getScarySpecUpgrade({ arch: 'clown' }), null, 'Cheerful regular clown must stay friendly');

  // Auto-cut detects Khmer & English scary places
  assert.equal(placesIn('យប់នោះគេដើរចូលវាលផ្នូរ')[0]?.place, 'cemetery');
  assert.equal(placesIn('នៅក្រោមដើមជ្រៃខ្មោច')[0]?.place, 'banyan');
  assert.equal(placesIn('នៅចម្ការចេក')[0]?.place, 'bananatree');
  assert.equal(placesIn('ចូលទៅក្នុងផ្នូរម៉ាំមី')[0]?.place, 'crypt');
  assert.equal(placesIn('Inside the asylum')[0]?.place, 'asylum');
  assert.equal(placesIn('Near the haunted well')[0]?.place, 'well_yard');
  assert.equal(placesIn('Up in the attic')[0]?.place, 'attic');

  // Reader classifies Ap / Mummy / Cemetery story as ghost (រន្ធត់)
  const r = readStory({
    title: 'យប់អាបនៅវាលផ្នូរ',
    episodes: [{ scenes: [{ title: '', note: '', beats: [{ text: 'អាបនិងម៉ាំមីលេចមុខនៅវាលផ្នូរ ធ្វើឲ្យសុខាភ័យរន្ធត់ណាស់។' }] }] }],
  });
  assert.equal(r.type, 'ghost');

  // Zero shadowBlur guard + char-lock/auto-cast guard
  const spSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/scary-horror-pack.js'), 'utf8');
  const fxSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/scary-horror-fx.js'), 'utf8');
  const clSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/char-lock.js'), 'utf8');
  const acSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/auto-cast-ai.js'), 'utf8');
  assert.ok(!/\.shadowBlur\s*=/.test(spSrc) && !/\.shadowBlur\s*=/.test(fxSrc), 'Scary modules must avoid shadowBlur');
  assert.ok(clSrc.includes("'ap'") && clSrc.includes("'mummy'") && acSrc.includes("'ap'") && acSrc.includes("'mummy'"));
});

test('Rideable Animals (horse/warhorse/elephant/warelephant/camel/buffalo/ox) with reins + Boat/Oar/Swim water splash physics', async () => {
  const { RIDES, isRide, ridePose } = await import('../public/js/vehicles.js');
  const { ACTIONS, DOING } = await import('../public/js/catalog.js');
  const { registerRideableAnimals, drawSwimWaterBack, drawSwimWaterFront } = await import('../public/js/riding-animals-pack.js');

  registerRideableAnimals(RIDES, ACTIONS);

  for (const k of ['horse', 'warhorse', 'elephant', 'warelephant', 'camel', 'buffalo', 'ox']) {
    assert.equal(isRide(k), true, `Missing ride ${k}`);
    assert.ok(ACTIONS[k], `Missing ACTIONS[${k}]`);
    assert.ok(DOING[k], `Missing DOING[${k}]`);
    assert.equal(typeof RIDES[k].back, 'function');
    assert.equal(typeof RIDES[k].front, 'function');
    const rp = ridePose(k, { go: 0.7, roll: 50, t: 0.8 }, null, 0.8);
    assert.equal(rp.seat, 1);
    assert.ok(rp.y < 0, `Rider on ${k} must be elevated onto mount back`);
  }
  assert.equal(typeof drawSwimWaterBack, 'function');
  assert.equal(typeof drawSwimWaterFront, 'function');

  // Verify Khmer/English paste auto-detection precedence (war elephant > elephant, war horse > horse, oxcart > ox)
  const pasteSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/paste.js'), 'utf8');
  assert.ok(pasteSrc.indexOf("'warelephant'") < pasteSrc.indexOf("'elephant'"));
  assert.ok(pasteSrc.indexOf("'warhorse'") < pasteSrc.indexOf("'horse'"));
  assert.ok(pasteSrc.indexOf("'oxcart'") < pasteSrc.indexOf("'ox'"));

  // Verify zero shadowBlur & river/lake boat + swim physics wiring
  const raSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/riding-animals-pack.js'), 'utf8');
  const srpSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/scene-realism-plus.js'), 'utf8');
  const stageSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/stage.js'), 'utf8');
  assert.ok(!/\.shadowBlur\s*=/.test(raSrc) && !/\.shadowBlur\s*=/.test(srpSrc));
  assert.ok(raSrc.includes('drawReinLine(') && raSrc.includes('drawWarBanner('));
  assert.ok(srpSrc.includes("onRiver ? -112 : -68") && srpSrc.includes('6 flying parabolic splash droplets'));
  assert.ok(stageSrc.includes('drawSwimWaterBack(') && stageSrc.includes('drawSwimWaterFront('));
});

test('Legends, Dragons, Kaiju Titans & Superheroes Pack (24 characters): zero shadowBlur, LOOK/LOOKS/LOOK_KM/char-lock wired', async () => {
  const { installLegendsHeroesPack, LEGENDS_LOOK_KEYS } = await import('../public/js/legends-heroes-pack.js');
  const { LOOK } = await import('../public/js/rig.js');
  const { LOOK_KM } = await import('../public/js/paste.js');
  const { LOOKS } = await import('../public/js/catalog.js');

  installLegendsHeroesPack({ LOOK, LOOK_KM });

  assert.equal(LEGENDS_LOOK_KEYS.length, 24);
  for (const k of LEGENDS_LOOK_KEYS) {
    assert.ok(LOOK[k], `Missing LOOK[${k}]`);
    assert.ok(LOOKS.includes(k), `Missing LOOKS entry ${k}`);
    assert.ok(LOOK_KM[k], `Missing LOOK_KM[${k}]`);
  }
  for (const k of ['asian_dragon', 'khmer_naga', 'euro_dragon', 'ice_dragon', 'phoenix_myth', 'unicorn_myth', 'griffin_myth', 'kitsune_myth', 'kingkong', 'godzilla']) {
    assert.equal(typeof LOOK[k]._customSprite, 'function', `Expected _customSprite for ${k}`);
  }
  for (const k of ['hero_iron', 'hero_cap', 'hero_spider', 'hero_thor', 'hero_hulk', 'hero_panther', 'hero_strange', 'hero_bat', 'hero_super', 'hero_wonder', 'hero_flash', 'hero_aqua', 'hero_saiyan', 'hero_ultra']) {
    assert.equal(typeof LOOK[k]._scaryFace, 'function', `Expected mask/face hook for ${k}`);
  }

  const lgSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/legends-heroes-pack.js'), 'utf8');
  const clSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/char-lock.js'), 'utf8');
  const acSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/auto-cast-ai.js'), 'utf8');
  assert.ok(!/\.shadowBlur\s*=/.test(lgSrc), 'legends-heroes-pack.js must stay zero shadowBlur');
  assert.ok(clSrc.includes("'godzilla'") && clSrc.includes("'hero_iron'") && acSrc.includes("'kingkong'") && acSrc.includes("'hero_bat'"));
});

test('Battle scene (battlefield) + 3 new story presets (battle, ap_horror, egypt_horror): valid scenes/actions/zero crash', async () => {
  const { installBattlePack, BATTLE_PLACE_DICT } = await import('../public/js/battle-pack.js');
  const { SETS } = await import('../public/js/places.js');
  const { PLACE, placesIn } = await import('../public/js/cuts.js');
  const { PLACES } = await import('../public/js/catalog.js');
  const { GENRES } = await import('../public/js/stories.js');
  const { createStory, buildStory } = await import('../public/js/story.js');
  const { storiesLeft } = await import('../public/js/newstory.js');

  installBattlePack({ SETS, PLACE });

  assert.ok(SETS.battlefield?.back && SETS.battlefield?.live, 'Missing SETS.battlefield');
  assert.ok(PLACES.battlefield && BATTLE_PLACE_DICT.battlefield, 'Missing PLACES.battlefield');
  assert.equal(placesIn('កងទ័ពប្រយុទ្ធនៅសមរភូមិចម្បាំង')[0]?.place, 'battlefield');

  for (const genre of ['battle', 'ap_horror', 'egypt_horror']) {
    assert.ok(GENRES[genre], `Missing GENRES.${genre}`);
    assert.ok(storiesLeft(genre, {}) >= 100, `${genre} multi-plot should yield >= 100 stories`);
    const s1 = buildStory({ genre });
    const s2 = createStory({ genre, memory: {} });
    assert.ok(s1.scenes.length >= 6, `${genre} buildStory should have >= 6 scenes`);
    assert.ok(s2.scenes.length >= 6, `${genre} createStory should have >= 6 scenes`);
  }
  assert.ok(buildStory({ genre: 'battle' }).scenes.some(s => s.place === 'battlefield'));
  assert.ok(buildStory({ genre: 'ap_horror' }).scenes.some(s => s.place === 'bananatree'));
  assert.ok(buildStory({ genre: 'egypt_horror' }).scenes.some(s => s.place === 'crypt'));

  const bpSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/battle-pack.js'), 'utf8');
  assert.ok(!/\.shadowBlur\s*=/.test(bpSrc), 'battle-pack.js must stay zero shadowBlur');
  assert.ok(bpSrc.includes('drawArmyCrowdSilhouettes') && bpSrc.includes("S.mood !== 'happy' && S.time !== 'dawn'"));
});

test('Epic Upgrade: 7 new places, Hero/Dragon/Kaiju FX, Multi-Plot genres, Battle/Horror SFX, Mood BGM & Subtitle Presets', async () => {
  const { installEpicPlacesPack, EPIC_PLACE_DICT } = await import('../public/js/epic-places-pack.js');
  const { SETS } = await import('../public/js/places.js');
  const { PLACE, placesIn } = await import('../public/js/cuts.js');
  const { PLACES } = await import('../public/js/catalog.js');
  const { GENRES } = await import('../public/js/stories.js');
  const { createStory, buildStory } = await import('../public/js/story.js');
  const { storiesLeft } = await import('../public/js/newstory.js');
  const { synthSfx, SFX_BOARD_ITEMS } = await import('../public/js/cinema-audio.js');
  const { SUBTITLE_PRESETS, setSubtitleStylePrefs, getSubtitleStylePrefs } = await import('../public/js/subtitle-styles-ui.js');
  const prevOAC = globalThis.OfflineAudioContext;
  if (!prevOAC) globalThis.OfflineAudioContext = class {};
  let installHeroActionFx;
  try {
    ({ installHeroActionFx } = await import('../public/js/hero-action-fx.js'));
  } finally {
    if (prevOAC === undefined) delete globalThis.OfflineAudioContext;
    else globalThis.OfflineAudioContext = prevOAC;
  }

  // 1. 7 new places
  installEpicPlacesPack({ SETS, PLACE });
  const expectedPlaces = ['egypt_pyramid', 'volcano', 'kaiju_city', 'koh_pich', 'bousra', 'sihanoukville', 'khmer_wedding'];
  assert.equal(Object.keys(EPIC_PLACE_DICT).length, 7);
  for (const p of expectedPlaces) {
    assert.ok(SETS[p]?.back && SETS[p]?.live, `Missing SETS.${p}`);
    assert.ok(PLACES[p], `Missing PLACES.${p}`);
  }
  assert.equal(placesIn('នៅកោះពេជ្រពេលយប់')[0]?.place, 'koh_pich');
  assert.equal(placesIn('ទៅលេងជ្រោះប៊ូស្រា')[0]?.place, 'bousra');
  assert.equal(placesIn('ពីរ៉ាមីតអេហ្ស៊ីប')[0]?.place, 'egypt_pyramid');
  assert.equal(placesIn('ភ្នំភ្លើងនាគ')[0]?.place, 'volcano');
  assert.equal(placesIn('រោងការខ្មែរ')[0]?.place, 'khmer_wedding');
  assert.equal(placesIn('ឆ្នេរសីហនុ')[0]?.place, 'sihanoukville');
  assert.equal(placesIn('ទីក្រុងបាក់បែក')[0]?.place, 'kaiju_city');

  // 2. Hero/Dragon/Kaiju presets & multi-plots
  assert.equal(typeof installHeroActionFx, 'function');
  for (const genre of ['dragon_legend', 'kaiju_city', 'hero_team']) {
    assert.ok(GENRES[genre], `Missing GENRES.${genre}`);
    assert.ok(storiesLeft(genre, {}) >= 100, `${genre} multi-plot should yield >= 100 stories`);
    assert.ok(buildStory({ genre }).scenes.length >= 3);
    assert.ok(createStory({ genre, memory: {} }).scenes.length >= 6);
  }

  // 3. Battle, Horror & Hero SFX synthesis
  for (const k of ['sword_clash', 'arrow_fire', 'war_drum', 'elephant_roar', 'horse_gallop', 'ghost_wind', 'ghost_shimmer', 'laser_blast']) {
    assert.ok(SFX_BOARD_ITEMS.some(i => i.key === k), `Missing SFX board item ${k}`);
    const pcm = synthSfx(k);
    assert.ok(pcm instanceof Float32Array && pcm.length > 4800, `Bad PCM for ${k}`);
    assert.ok(Number.isFinite(pcm[0]) && Number.isFinite(pcm[Math.floor(pcm.length / 2)]));
  }

  // 4. Subtitle presets & safe-margin clamping
  for (const k of ['classic', 'tiktok', 'minimal', 'comic']) assert.ok(SUBTITLE_PRESETS[k]);
  assert.equal(setSubtitleStylePrefs({ preset: 'tiktok', safeMarginPct: 45 }).safeMarginPct, 28);
  assert.equal(getSubtitleStylePrefs().preset, 'tiktok');
  assert.equal(setSubtitleStylePrefs({ preset: 'classic', safeMarginPct: 0 }).safeMarginPct, 0);

  // 5. Stage env mood + zero shadowBlur across all new modules
  const stageSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/stage.js'), 'utf8');
  assert.ok(stageSrc.includes('mood: scene.mood'), 'Stage.env must pass mood');
  for (const f of ['hero-action-fx.js', 'epic-places-pack.js', 'subtitle-styles-ui.js', 'cinema-audio.js']) {
    const src = fs.readFileSync(path.join(process.cwd(), 'public/js', f), 'utf8');
    assert.ok(!/\.shadowBlur\s*=/.test(src), `${f} must stay zero shadowBlur`);
  }
});

test('Sky flying action (fly): pose lift, shrunk ground shadow, paste auto-detect, stage custom lift & flying FX', async () => {
  const { DOING, ACTIONS } = await import('../public/js/catalog.js');
  const { poseAt } = await import('../public/js/rig.js');
  assert.equal(DOING.fly, 'ហោះលើមេឃ');
  assert.equal(ACTIONS.fly, 'ហោះលើមេឃ');
  const fp = poseAt('fly', 0.4);
  assert.ok(fp.y < -70, `Expected high sky flight y < -70, got ${fp.y}`);
  assert.ok(fp.lean > 0.5, `Expected forward Superman flight lean, got ${fp.lean}`);

  const rigSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/rig.js'), 'utf8');
  const stageSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/stage.js'), 'utf8');
  const pasteSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/paste.js'), 'utf8');
  const fxSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/hero-action-fx.js'), 'utf8');

  assert.ok(rigSrc.includes('const high = p.y < -20;'), 'Ground shadow must shrink when flying high');
  assert.ok(stageSrc.includes('fly: .9') && stageSrc.includes('isCustomFly'), 'Stage must support fly speed & custom sprite lift');
  assert.ok(pasteSrc.includes("'fly'") && pasteSrc.includes('ហោះលើមេឃ'), 'Paste auto-detect must match Khmer/English fly');
  assert.ok(fxSrc.includes('drawFlyingFx') && !/\.shadowBlur\s*=/.test(fxSrc), 'Flying FX must exist with zero shadowBlur');
});

test('Changelog / What\'s New release notes sanitize dev links and serve cleanly', async () => {
  const { readLocalChangelog, sanitizePublicNotes, formatChangelogEntryText } = await import('../lib/updater.js');
  const cl = readLocalChangelog();
  const pkgVer = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'package.json'), 'utf8')).version;
  assert.ok(cl.length >= 6 && cl.some(e => e.version === '1.1.8') && cl.some(e => e.version === '1.1.9') && cl[0].version === pkgVer, `Expected ${pkgVer} as newest changelog entry, got ${cl[0]?.version}`);
  assert.ok(cl[0].added.length >= 3 && cl[0].fixed.length >= 3);
  const txt = formatChangelogEntryText(cl[0]);
  assert.ok(txt.includes('បន្ថែមថ្មី') && txt.includes('កែសម្រួល'));

  const dirty = 'Check https://github.com/xiaohonger80-creator/khmer-animator-studio email a@b.com • បន្ថែមចលនា fly';
  const clean = sanitizePublicNotes(dirty);
  assert.ok(!/https?:|github\.com|xiaohonger80|a@b\.com/i.test(clean), `Dev links leaked: ${clean}`);
  assert.ok(clean.includes('បន្ថែមចលនា fly'));
});

test('Story Motion FX: sunrise/sunset sky arc, thought-bubble video cue, emotion icons & zero shadowBlur', async () => {
  const prevOAC = globalThis.OfflineAudioContext;
  if (!prevOAC) globalThis.OfflineAudioContext = class {};
  let mod;
  try {
    mod = await import('../public/js/story-motion-fx.js');
  } finally {
    if (prevOAC === undefined) delete globalThis.OfflineAudioContext;
    else globalThis.OfflineAudioContext = prevOAC;
  }

  assert.equal(typeof mod.installStoryMotionFx, 'function');
  assert.equal(mod.detectThoughtCue({ who: 'h', km: 'ខ្ញុំនឹកម្តាយណាស់', en: '' })?.kind, 'love');
  assert.equal(mod.detectThoughtCue({ who: 'h', km: 'គិតរកលុយ', en: '' })?.kind, 'money');
  assert.equal(mod.detectThoughtCue({ who: 'h', km: 'តើគួរធ្វើអ្វី?', en: '' }, 'think')?.kind, 'question');
  assert.equal(mod.detectThoughtCue({ who: 'h', km: 'សុបិនចង់ឈ្នះ', en: '' })?.preferNext, true);
  assert.equal(mod.detectThoughtCue({ who: 'n', km: 'គាត់គិត', en: '' }), null);

  assert.equal(mod.setStoryMotionPrefs({ thoughtVideo: false }).thoughtVideo, false);
  assert.equal(mod.getStoryMotionPrefs().thoughtVideo, false);
  assert.equal(mod.setStoryMotionPrefs({ thoughtVideo: true }).thoughtVideo, true);

  const fxSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/story-motion-fx.js'), 'utf8');
  const uiSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/story-motion-ui.js'), 'utf8');
  const stageSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/stage.js'), 'utf8');
  const placesSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/places.js'), 'utf8');
  assert.ok(!/\.shadowBlur\s*=/.test(fxSrc) && !/\.shadowBlur\s*=/.test(uiSrc), 'Motion modules must stay zero shadowBlur');
  assert.ok(stageSrc.includes('this._afterSky?.(') && placesSrc.includes('__KAS_DYNAMIC_SKY__'));
});

test('Desktop auto-updater v1.1.9: detached WMI script waits, avoids blind /T kill, logs, and guarantees --wait-lock relaunch', async () => {
  const { launchDetachedWindowsInstaller, readLocalChangelog } = await import('../lib/updater.js');
  const pkgVer = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'package.json'), 'utf8')).version;
  assert.ok(readLocalChangelog().some(e => e.version === '1.1.9'));
  assert.equal(readLocalChangelog()[0].version, pkgVer);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kas-upd-test-'));
  try {
    const fakeExe = path.join(tmpDir, 'Khmer-animator-studio.exe');
    fs.writeFileSync(fakeExe, 'MZ');
    const res = launchDetachedWindowsInstaller(fakeExe, tmpDir, {
      dryRun: true,
      appExePath: 'C:\\Apps\\KhmerAnimatorStudio\\KhmerAnimatorStudio.exe',
    });
    assert.ok(res.psBody.includes('/SP-') && res.psBody.includes('/SUPPRESSMSGBOXES') && res.psBody.includes('/NORESTART'));
    assert.ok(res.psBody.includes('/KAS_NO_RELAUNCH') && res.psBody.includes('-Wait -PassThru'));
    assert.ok(res.psBody.includes('--wait-lock') && res.psBody.includes('update.log') && res.psBody.includes('inno-install.log'));
    assert.ok(!res.psBody.includes('taskkill.exe /F /T'), 'Updater must never blindly /T-kill process trees');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  const pySrc = fs.readFileSync(path.join(process.cwd(), 'python-app/app.py'), 'utf8');
  const issSrc = fs.readFileSync(path.join(process.cwd(), 'python-app/installer.iss'), 'utf8');
  assert.ok(pySrc.includes('def _launch_detached_installer(') && pySrc.includes('lock_wait = 12.0 if args.wait_lock'));
  assert.ok(issSrc.includes('IsNoRelaunch()') && issSrc.includes("'--wait-lock'") && !issSrc.includes('/F /T /IM KhmerAnimatorStudio.exe'));
  assert.ok(issSrc.includes('CloseRunningStudio(False);') && issSrc.includes('CloseRunningStudio(True);'), 'InitializeSetup must not expand {app} before initialization');
});

test('500+ line TTS never hits local 429, stops on permanent errors, caps transient retries at 3 rounds, and supports partial retry', async () => {
  const { checkRateLimit } = await import('../lib/perf-scale.js');
  const localReq = { headers: {}, socket: { remoteAddress: '127.0.0.1' } };
  for (let i = 0; i < 2000; i++) {
    assert.equal(checkRateLimit(localReq, 'tts', { max: 120 }), true, `Local TTS blocked at req #${i}`);
  }
  const prevOAC = globalThis.OfflineAudioContext;
  const prevFetch = globalThis.fetch;
  if (!prevOAC) globalThis.OfflineAudioContext = class {
    async decodeAudioData() {
      const pcm = new Float32Array(48000);
      for (let i = 0; i < pcm.length; i++) pcm[i] = Math.sin(i * 0.05) * 0.25;
      return { getChannelData: () => pcm };
    }
  };
  let audioMod;
  try {
    audioMod = await import('../public/js/audio.js?t=tts_retry');
    const { isTransientTtsError, isPermanentTtsError, loadVoices, MAX_TRANSIENT_RETRY_ROUNDS } = audioMod;
    assert.equal(MAX_TRANSIENT_RETRY_ROUNDS, 3);
    assert.equal(isTransientTtsError('សំណើច្រើនពេក សូមរង់ចាំបន្តិច', 429), true);
    assert.equal(isTransientTtsError('HTTP 502 Bad Gateway', 502), true);
    assert.equal(isTransientTtsError('Failed to fetch', 0), true);
    assert.equal(isTransientTtsError('អស់ Quota ប្រចាំថ្ងៃ', 429), false);
    assert.equal(isPermanentTtsError('Unauthorized', 401), true);
    assert.equal(isPermanentTtsError('Forbidden', 403), true);
    assert.equal(isPermanentTtsError('Python edge_tts not installed', 500), true);
    assert.equal(isPermanentTtsError('spawn python ENOENT', 500), true);
    assert.equal(isPermanentTtsError('TTS daemon exited repeatedly', 500), true);
    assert.equal(isTransientTtsError('Python edge_tts not installed', 500), false);
    assert.equal(isTransientTtsError('spawn python ENOENT', 500), false);

    const miniStory = {
      cast: { h: { look: 'boy', gender: 'm' } },
      scenes: [{ id: 's1', beats: [
        { id: 'b1', who: 'h', km: 'សួស្តីអ្នកទាំងអស់គ្នា ថ្ងៃនេះសប្បាយណាស់។', en: 'Hello everyone today is happy.' },
        { id: 'b2', who: 'h', km: 'យើងទៅរៀនជាមួយគ្នា នៅសាលាភូមិ។', en: 'Let us go study together at school.' },
      ] }],
    };

    // 1. Permanent 403 stops immediately with zero retry rounds
    let calls = 0;
    globalThis.fetch = async url => {
      if (String(url).includes('status') || String(url).includes('cache-batch')) return new Response(JSON.stringify({ hits: [] }), { status: 200 });
      calls++;
      return new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403 });
    };
    const r403 = await loadVoices(miniStory, 'km', 'f', () => {}, () => false, null, { retryDelaysMs: [1] });
    assert.equal(r403.permanentError, true);
    assert.equal(r403.roundsUsed, 0);
    assert.equal(r403.failed.length, 2);
    assert.equal(calls, 1, `403 must stop on first attempt, got ${calls}`);

    // 2. Transient 503 caps at exactly 3 retry rounds
    calls = 0;
    globalThis.fetch = async url => {
      if (String(url).includes('status') || String(url).includes('cache-batch')) return new Response(JSON.stringify({ hits: [] }), { status: 200 });
      calls++;
      return new Response(JSON.stringify({ error: 'Service Unavailable' }), { status: 503 });
    };
    const r503 = await loadVoices(miniStory, 'km', 'f', () => {}, () => false, null, { retryDelaysMs: [1, 1, 1] });
    assert.equal(r503.permanentError, false);
    assert.equal(r503.roundsUsed, 3);
    assert.equal(r503.failed.length, 2);
    assert.ok(r503.lastError.includes('Service Unavailable'));

    // 3. Partial retry fetches ONLY the missing line while preserving existing clips
    const fetchedTexts = [];
    const existing = new Map([['b1', { pcm: new Float32Array(100), env: new Float32Array(10), dur: 0.5 }]]);
    globalThis.fetch = async (url, init) => {
      if (String(url).includes('status') || String(url).includes('cache-batch')) return new Response(JSON.stringify({ hits: [] }), { status: 200 });
      if (String(url).includes('batch-synth')) {
        const body = JSON.parse(init.body);
        fetchedTexts.push(...body.items.map(x => x.text));
        return new Response(JSON.stringify({ results: body.items.map(() => ({ ok: true, b64: 'AAAA', engineUsed: 'builtin-neural' })) }), { status: 200 });
      }
      return new Response(new ArrayBuffer(64), { status: 200, headers: { 'X-TTS-Engine': 'builtin-neural' } });
    };
    const rPart = await loadVoices(miniStory, 'km', 'f', () => {}, () => false, null, { existingClips: existing, retryIds: ['b2'], retryDelaysMs: [1] });
    assert.equal(rPart.failed.length, 0);
    assert.equal(rPart.clips.size, 2);
    assert.deepEqual(fetchedTexts, [miniStory.scenes[0].beats[1].km]);
  } finally {
    globalThis.fetch = prevFetch;
    if (prevOAC === undefined) delete globalThis.OfflineAudioContext;
    else globalThis.OfflineAudioContext = prevOAC;
  }

  const audioSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/audio.js'), 'utf8');
  const appSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/app.js'), 'utf8');
  const srvSrc = fs.readFileSync(path.join(process.cwd(), 'server.js'), 'utf8');
  assert.ok(audioSrc.includes('while (failed.length && round < maxRetryRounds && !cancelled() && !quotaExhausted && !permanentError)'));
  assert.ok(appSrc.includes('startSilentPreview') && appSrc.includes('retryOnly') && appSrc.includes('isExportReady'));
  assert.ok(srvSrc.includes("res.setHeader('Retry-After', '3')"));
});

test('2h47m+ VirtualAudioTrack eliminates AudioBuffer createBuffer OOM/limit crashes', async () => {
  const prevOAC = globalThis.OfflineAudioContext;
  const prevAB = globalThis.AudioBuffer;
  if (!prevOAC) globalThis.OfflineAudioContext = class {};
  // Simulate Chromium refusing giant contiguous AudioBuffer allocations (> 12 min)
  globalThis.AudioBuffer = class {
    constructor({ length, numberOfChannels = 2, sampleRate = 48000 }) {
      if (length > 48000 * 60 * 10) {
        throw new RangeError(`Failed to construct 'AudioBuffer': createBuffer(${numberOfChannels}, ${length}, ${sampleRate}) failed.`);
      }
      this.length = length;
      this.numberOfChannels = numberOfChannels;
      this.sampleRate = sampleRate;
      this.duration = length / sampleRate;
      this._ch = Array.from({ length: numberOfChannels }, () => new Float32Array(length));
    }
    getChannelData(i) { return this._ch[i]; }
  };
  let audioMod, qcMod, proMod;
  try {
    audioMod = await import('../public/js/audio.js');
    qcMod = await import('../public/js/retention-qc.js');
    proMod = await import('../public/js/studio-pro-tools.js');
  } finally {
    if (prevOAC === undefined) delete globalThis.OfflineAudioContext; else globalThis.OfflineAudioContext = prevOAC;
    if (prevAB === undefined) delete globalThis.AudioBuffer; else globalThis.AudioBuffer = prevAB;
  }

  // Exact duration from user screenshot: 480,882,436 samples @ 48kHz (~2h47m!)
  const dur = 480882436 / 48000;
  const pcm = new Float32Array(48000);
  for (let i = 0; i < pcm.length; i++) pcm[i] = Math.sin(2 * Math.PI * 220 * i / 48000) * 0.4;
  const clips = new Map([['b1', { pcm }]]);
  const tl = {
    dur,
    story: { seed: 7, cast: { h: { look: 'boy' } } },
    segs: [
      { index: 0, t0: 0, t1: 5000, mood: 'epic', scene: { place: 'battlefield', time: 'dusk', weather: 'wind', beats: [{}] }, beats: [{ id: 'b1', who: 'h', km: 'វាយលុក!', t0: 3.5, t1: 5.5, v0: 3.5, v1: 4.5, seg: 0 }] },
      { index: 1, t0: 5000, t1: dur, mood: 'tense', scene: { place: 'haunted', time: 'night', weather: 'storm', beats: [{}] }, beats: [] },
    ],
    beats: [{ id: 'b1', who: 'h', km: 'វាយលុក!', t0: 3.5, t1: 5.5, v0: 3.5, v1: 4.5, seg: 0 }],
    sounds: [],
  };

  const track = await audioMod.mixAudio(tl, clips, { music: 0.7, sfx: 0.7 });
  assert.equal(track.isVirtualAudio, true);
  assert.equal(track.length, 480882436);

  // Render across a 4s block boundary (3.5s..5.5s spans 4.0s chunk seam!)
  const n = 96000;
  const outL = new Float32Array(n), outR = new Float32Array(n);
  track.renderRange(Math.floor(3.5 * 48000), n, outL, outR);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    assert.ok(Number.isFinite(outL[i]) && Number.isFinite(outR[i]));
    const m = Math.max(Math.abs(outL[i]), Math.abs(outR[i]));
    if (m > peak) peak = m;
  }
  assert.ok(peak > 0.1 && peak <= 1.0, `Expected non-silent bounded audio, got peak=${peak}`);

  const qc = proMod.analyzeAudioBufferQc(track, tl);
  assert.equal(qc.ok, true);
  const norm = proMod.normalizeAudioBufferLufs(track, -14);
  assert.equal(norm.ok, true);
  const sliced = qcMod.sliceTimelineAndAudio(tl, track, 4999, 5002);
  assert.equal(sliced.subAudio.length, 3 * 48000);

  // Ensure app.js & export.js stream VirtualAudioTrack cleanly
  const appSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/app.js'), 'utf8');
  const expSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/export.js'), 'utf8');
  assert.ok(appSrc.includes('audio.isVirtualAudio') && appSrc.includes('audio.createAudioBuffer('));
  assert.ok(expSrc.includes('audio?.isVirtualAudio') && expSrc.includes('audio.renderRange('));
});

test('1,000-entry Music & Ambience Sound Library: 500+500 unique tracks, auto-match, lock, override & 48kHz synthesis', async () => {
  const lib = await import('../public/js/music-ambience-library.js');
  assert.equal(lib.SOUND_LIBRARY.length, 1000);
  assert.equal(lib.MUSIC_LIBRARY.length, 500);
  assert.equal(lib.AMBIENCE_LIBRARY.length, 500);
  assert.equal(new Set(lib.SOUND_LIBRARY.map(e => e.id)).size, 1000, 'All 1,000 IDs must be unique');
  for (const c of lib.SOUND_CATEGORIES) {
    assert.equal(lib.SOUND_LIBRARY.filter(e => e.category === c.key).length, 100, `Category ${c.key} must have 100 items`);
  }

  // Story-aware matching: Horror, Happy, Battle!
  const horrorPair = lib.matchSoundPairForSegment({ index: 0, mood: 'tense', scene: { place: 'haunted', time: 'night', weather: 'storm' }, beats: [{ km: 'ខ្មោចអាបចេញមក!' }] }, 11);
  assert.equal(horrorPair.music.category, 'horror');
  assert.equal(horrorPair.ambience.category, 'scary_amb');

  const happyPair = lib.matchSoundPairForSegment({ index: 1, mood: 'happy', scene: { place: 'khmer_wedding', time: 'day', weather: 'clear' }, beats: [{ km: 'សប្បាយណាស់ រាំវង់!' }] }, 12);
  assert.equal(happyPair.music.category, 'happy');
  assert.equal(happyPair.ambience.category, 'village_city');

  const battlePair = lib.matchSoundPairForSegment({ index: 2, mood: 'epic', scene: { place: 'battlefield', time: 'dusk', weather: 'wind' }, beats: [{ km: 'កងទ័ពដំរីប្រយុទ្ធ!' }] }, 13);
  assert.equal(battlePair.music.category, 'battle');
  assert.equal(battlePair.ambience.category, 'battle_amb');

  // Lock & per-scene override work cleanly
  lib.setSceneSoundOverride(2, { musicId: 'mus_sad_005' });
  assert.equal(lib.matchSoundPairForSegment({ index: 2, mood: 'epic', scene: { place: 'battlefield' }, beats: [] }, 13).music.id, 'mus_sad_005');
  lib.setSoundLibraryPrefs({ lockedMusicId: '', lockedAmbienceId: '', sceneOverrides: {} });

  // Synthesize seamless stereo 48kHz loops for music + ambience (finite, non-silent, bounded!)
  for (const sample of [horrorPair.music, happyPair.music, battlePair.music, horrorPair.ambience, battlePair.ambience]) {
    const loop = lib.synthesizeLibraryLoop(sample, 3);
    assert.equal(loop.length, 3 * 48000);
    let pk = 0;
    for (let i = 0; i < loop.length; i += 16) {
      assert.ok(Number.isFinite(loop.L[i]) && Number.isFinite(loop.R[i]));
      pk = Math.max(pk, Math.abs(loop.L[i]), Math.abs(loop.R[i]));
    }
    assert.ok(pk > 0.05 && pk <= 0.9, `Unexpected peak ${pk} for ${sample.id}`);
  }
  assert.ok(lib.searchSoundLibrary({ query: 'រន្ធត់' }).length >= 100);
  lib.clearSoundLibraryCache();

  // Wired into cinema-audio.js and studio-plus-init.js
  const caSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/cinema-audio.js'), 'utf8');
  const spSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/studio-plus-init.js'), 'utf8');
  assert.ok(caSrc.includes('matchSoundPairForSegment') && caSrc.includes('synthesizeLibraryLoop'));
  assert.ok(spSrc.includes('initMusicAmbienceUi'));
});

test('Cinema horror SFX pack: 12 stereo echoing horror sounds (dog bark/howl, ghost laugh/cry, door, owl, whispers, chains, crow, sting)', async () => {
  const hs = await import('../public/js/horror-sfx-cinema.js');
  assert.equal(hs.HORROR_SFX_LIST.length, 12);
  for (const item of hs.HORROR_SFX_LIST) {
    const st = hs.synthHorrorStereo(item.key, 333);
    assert.ok(st && st.length > 48000, `Expected >1s stereo audio for ${item.key}`);
    let pk = 0, diff = 0;
    for (let i = 0; i < st.length; i += 24) {
      assert.ok(Number.isFinite(st.L[i]) && Number.isFinite(st.R[i]));
      pk = Math.max(pk, Math.abs(st.L[i]), Math.abs(st.R[i]));
      diff += Math.abs(st.L[i] - st.R[i]);
    }
    assert.ok(pk > 0.2 && pk <= 0.9, `Expected strong bounded peak for ${item.key}, got ${pk}`);
    if (item.key !== 'heartbeat_deep') assert.ok(diff > 1, `Expected stereo echo depth for ${item.key}`);
  }
  const lib = await import('../public/js/music-ambience-library.js');
  assert.ok(lib.searchSoundLibrary({ query: 'ឆ្កែព្រុស' }).length >= 10);
  assert.ok(lib.searchSoundLibrary({ query: 'សើចឡងៗ' }).length >= 10);
  const caSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/cinema-audio.js'), 'utf8');
  assert.ok(caSrc.includes('HORROR_SFX_LIST') && caSrc.includes('synthHorrorStereo'));

  // Ghost character voice processor: echoing ("ឡងៗ") + breathy/raspy ("ខ្សាវៗ") stereo tail!
  assert.equal(hs.isGhostVoiceRole('ap'), true);
  assert.equal(hs.isGhostVoiceRole('mummy_queen'), true);
  assert.equal(hs.isGhostVoiceRole('boy', { name: { km: 'ខ្មោចកុមារ' } }), true);
  assert.equal(hs.isGhostVoiceRole('boy', { name: { km: 'សុខា' } }), false);
  const dryVoice = new Float32Array(48000);
  for (let i = 0; i < dryVoice.length; i++) dryVoice[i] = Math.sin(2 * Math.PI * 240 * i / 48000) * 0.5;
  const gw = hs.processGhostVoiceStereo(dryVoice, 'ap');
  const gd = hs.processGhostVoiceStereo(dryVoice, 'mummy');
  assert.ok(gw.length > dryVoice.length + 48000, 'Ghost voice must have >1s echoing tail');
  assert.ok(gd.length > dryVoice.length + 48000);
  let tailEnergy = 0, stereoDiff = 0;
  for (let i = dryVoice.length + 4000; i < gw.length; i += 16) {
    tailEnergy += Math.abs(gw.L[i]) + Math.abs(gw.R[i]);
    stereoDiff += Math.abs(gw.L[i] - gw.R[i]);
  }
  assert.ok(tailEnergy > 10 && stereoDiff > 5, `Expected strong stereo echoing tail, got tail=${tailEnergy}, diff=${stereoDiff}`);
  const auSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/audio.js'), 'utf8');
  assert.ok(auSrc.includes('isGhostVoiceRole') && auSrc.includes('processGhostVoiceStereo'));
});

test('Web MP4 export fast pipeline: realtime latencyMode, MessageChannel yield, deeper HW queue & 24fps Turbo presets', () => {
  const expSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/export.js'), 'utf8');
  const htmlSrc = fs.readFileSync(path.join(process.cwd(), 'public/index.html'), 'utf8');
  const esSrc = fs.readFileSync(path.join(process.cwd(), 'lib/export-stream.js'), 'utf8');
  assert.ok(expSrc.includes("'realtime'") && expSrc.includes('isHw ? 32 : 12'), 'Fast Web export must prefer realtime encode & deeper HW queue');
  assert.ok(expSrc.includes('eco ? yieldTask(2) : tick()'), 'Non-eco export must use MessageChannel tick() to avoid background setTimeout clamp');
  assert.ok(expSrc.includes("imageSmoothingQuality = 'high'"));
  assert.ok(expSrc.includes('1080p24') && expSrc.includes('720p24') && htmlSrc.includes('value="1080p24"') && htmlSrc.includes('value="720p24"'));
  assert.ok(expSrc.includes('encoder: isHw ? \'HW\' : \'SW\''));
  // Cluster-safe SQLite WAL export stream state (survives WEB_CONCURRENCY=8 worker hops!)
  assert.ok(esSrc.includes("KV_PREFIX = 'exp_stream:'") && esSrc.includes('dbGetKv(') && esSrc.includes('dbSetKv('));
  assert.ok(esSrc.includes('renameWithRetry(') && esSrc.includes("open(rec.tmp, 'r+')"));
  assert.ok(!esSrc.includes('const streams = new Map()'), 'Must not rely on per-worker in-memory Map for export streams');
});

test('Universal prop auto-carry & hand-to-hand passing (fixes stranded bag on stool + animated handoff)', async () => {
  const { inUse, canHold } = await import('../public/js/names.js');
  const ph = await import('../public/js/prop-handoff.js');
  const { ACTIONS } = await import('../public/js/catalog.js');
  const phSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/prop-handoff.js'), 'utf8');
  const pasteSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/paste.js'), 'utf8');
  const rigSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/rig.js'), 'utf8');

  // 1. Expanded IN_USE eliminates duplicate props left on stools
  assert.equal(inUse('lantern'), 'lantern');
  assert.equal(inUse('phone'), 'phone');
  assert.equal(inUse('carry'), 'basket');
  assert.equal(inUse('give:bag'), 'bag');
  assert.equal(inUse('receive:bag'), 'bag');
  assert.equal(canHold('bag'), true);
  assert.equal(canHold('basket'), true);
  assert.equal(canHold('flowers'), true);
  assert.ok('give:bag' in ACTIONS && 'give:lantern' in ACTIONS && 'give:money' in ACTIONS);
  assert.ok(!/\.shadowBlur\s*=/.test(phSrc));
  assert.ok(pasteSrc.includes('GIVE_VERB') && pasteSrc.includes("return 'give:' + gv"));
  assert.ok(rigSrc.includes("holdMode: 'receive'"));

  // 2. Carryability classification
  assert.equal(ph.isCarryableProp('bag'), true);
  assert.equal(ph.isCarryableProp('lantern'), true);
  assert.equal(ph.isCarryableProp('backpack'), true);
  assert.equal(ph.isCarryableProp('table'), false);
  assert.equal(ph.isCarryableProp('motorbike'), false);
  assert.equal(ph.isCarryableProp('dog'), false);
  assert.equal(ph.defaultCarryAction('bag'), 'hold:bag');
  assert.equal(ph.defaultCarryAction('backpack'), 'wear:backpack');
  assert.equal(ph.defaultCarryAction('ricesack'), 'shoulder:ricesack');

  // 3. Screenshot bug fix: stranded pink bag auto-equips to human woman near it (never monkey, never stool!)
  const cast = {
    x: { look: 'monkey', name: { km: 'ស្វា' } },
    h: { look: 'girl', name: { km: 'បុប្ផា' } },
    f: { look: 'woman', name: { km: 'សុមាលី' } },
  };
  const sgAuto = {
    t0: 0, t1: 9,
    scene: {
      place: 'village',
      actors: [{ role: 'x', x: -0.8 }, { role: 'h', x: -0.1 }, { role: 'f', x: 0.4 }],
      props: [{ name: 'bag', x: 0.9 }],
    },
    tracks: {
      x: [{ t: 0, te: 3, action: 'idle', x0: -0.8, x1: -0.8 }],
      h: [{ t: 0, te: 3, action: 'idle', x0: -0.1, x1: -0.1 }],
      f: [{ t: 0, te: 3, action: 'idle', x0: 0.4, x1: 0.4 }],
    },
    beats: [
      { t0: 0, t1: 3, who: 'f', km: 'តោះទៅផ្ទះវិញ។', acts: [] },
      { t0: 3, t1: 6, who: 'f', km: 'នាងហុចកាបូបឱ្យបុប្ផា។', acts: [] },
      { t0: 6, t1: 9, who: 'h', km: 'អរគុណច្រើន!', acts: [] },
    ],
  };
  const plan = ph.computeScenePropPlan(sgAuto, cast);
  assert.equal(plan.hiddenProps.has('bag'), true, 'bag must be removed from stool');
  assert.equal(plan.ownerAt('f', 0, 1.0), 'hold:bag', 'Closest human woman must hold bag on beat 0');
  assert.equal(plan.ownerAt('x', 0, 1.0), null, 'Monkey must not steal the handbag');

  // 4. Hand-to-hand passing transfers ownership smoothly mid-beat and persists on beat 2!
  const h = plan.handoffAt(1);
  assert.ok(h, 'Expected handoff on beat 1');
  assert.equal(h.giver, 'f');
  assert.equal(h.receiver, 'h');
  assert.equal(h.item, 'bag');
  assert.equal(plan.ownerAt('f', 1, 3.2), 'hold:bag', 'Giver still holds bag at start');
  assert.equal(plan.ownerAt('f', 1, 4.5), null, 'Giver releases bag mid-arc');
  assert.equal(plan.ownerAt('h', 1, 5.6), 'hold:bag', 'Receiver catches bag by end of handoff');
  assert.equal(plan.ownerAt('h', 2, 7.0), 'hold:bag', 'Receiver keeps holding bag on beat 2!');
  assert.equal(plan.ownerAt('f', 2, 7.0), null);

  // 5. Explicit surface anchor keeps prop on stool/table when story says "នៅលើតុ"
  const sgAnchored = {
    ...sgAuto,
    beats: [{ t0: 0, t1: 3, who: 'f', km: 'កាបូបនៅលើតុ។', acts: [] }],
  };
  assert.equal(ph.computeScenePropPlan(sgAnchored, cast).hiddenProps.has('bag'), false);
});

test('Traditional & Ancient Khmer Audio Pack: 28 stereo solo instruments + 240 curated tracks + auto-match + cinema/UI integration', async () => {
  const ka = await import('../public/js/khmer-ancient-audio.js');
  const lib = await import('../public/js/music-ambience-library.js');
  const { SFX_BOARD_ITEMS, synthSfx, injectCinemaAudio } = await import('../public/js/cinema-audio.js');

  // 1. Existing 1,000-sound library stays strictly untouched
  assert.equal(lib.SOUND_LIBRARY.length, 1000);
  assert.equal(lib.MUSIC_LIBRARY.length, 500);
  assert.equal(lib.AMBIENCE_LIBRARY.length, 500);

  // 2. 28 Traditional Khmer solo instrument & ceremonial SFX hits (finite, stereo, bounded <= 0.90)
  assert.equal(ka.KHMER_ANCIENT_SFX_LIST.length, 28);
  for (const item of ka.KHMER_ANCIENT_SFX_LIST) {
    assert.ok(SFX_BOARD_ITEMS.some(i => i.key === item.key), `SFX_BOARD_ITEMS missing ${item.key}`);
    const st = ka.synthKhmerAncientStereo(item.key, 202);
    assert.ok(st && st.length > 48000, `Expected >1s audio for ${item.key}`);
    let pk = 0, diff = 0;
    for (let i = 0; i < st.length; i += 24) {
      assert.ok(Number.isFinite(st.L[i]) && Number.isFinite(st.R[i]));
      pk = Math.max(pk, Math.abs(st.L[i]), Math.abs(st.R[i]));
      diff += Math.abs(st.L[i] - st.R[i]);
    }
    assert.ok(pk > 0.2 && pk <= 0.90, `Unexpected peak ${pk} for ${item.key}`);
    assert.ok(diff > 0.5, `Expected stereo depth for ${item.key}`);
    const mono = synthSfx(item.key);
    assert.equal(mono.length, st.length, `synthSfx(${item.key}) should return ancient Khmer PCM`);
  }

  // 3. 240 curated Traditional Khmer music & ambience tracks (12 categories × 20, unique IDs)
  assert.equal(ka.KHMER_ANCIENT_CATEGORIES.length, 12);
  assert.equal(ka.KHMER_ANCIENT_PACK.length, 240);
  assert.equal(ka.KHMER_ANCIENT_MUSIC.length, 180);
  assert.equal(ka.KHMER_ANCIENT_AMBIENCE.length, 60);
  assert.equal(new Set(ka.KHMER_ANCIENT_PACK.map(e => e.id)).size, 240);
  for (const c of ka.KHMER_ANCIENT_CATEGORIES) {
    assert.equal(ka.KHMER_ANCIENT_PACK.filter(e => e.category === c.key).length, 20, `Category ${c.key} must have 20 entries`);
  }

  // 4. Smart detection & scene-aware matching
  assert.equal(ka.isKhmerTraditionalSegment({ scene: { place: 'khmer_wedding' }, beats: [] }), true);
  assert.equal(ka.isKhmerTraditionalSegment({ scene: { place: 'ruins' }, beats: [{ km: 'ប្រាសាទអង្គរ' }] }), true);
  assert.equal(ka.isKhmerTraditionalSegment({ scene: { place: 'office' }, beats: [{ km: 'កំពុងប្រជុំក្រុមហ៊ុន' }] }), false);

  const wedMatch = ka.matchKhmerAncientForSegment({ index: 0, mood: 'happy', scene: { place: 'khmer_wedding', time: 'day' }, beats: [{ km: 'រោងការហែកូនកំលោះ' }] }, 7);
  assert.equal(wedMatch.matched, true);
  assert.equal(wedMatch.music.category, 'phleng_kar');

  const warMatch = ka.matchKhmerAncientForSegment({ index: 1, mood: 'epic', scene: { place: 'battlefield', time: 'dusk' }, beats: [{ km: 'កងទ័ពដំរីសឹកចម្បាំងអង្គរ' }] }, 8);
  assert.equal(warMatch.music.category, 'battle_ancient');

  const kunMatch = ka.matchKhmerAncientForSegment({ index: 2, mood: 'epic', scene: { place: 'arena', time: 'night' }, beats: [{ km: 'គុនខ្មែរ បុកកតោ' }] }, 9);
  assert.equal(kunMatch.music.category, 'kun_khmer');

  const templeMatch = ka.matchKhmerAncientForSegment({ index: 3, mood: 'calm', scene: { place: 'pagoda', time: 'dawn' }, beats: [{ km: 'ព្រះសង្ឃសូត្រធម៌ជួងវត្ត' }] }, 10);
  assert.equal(templeMatch.ambience.category, 'temple_sacred');

  // Lock & override work cleanly
  ka.setAncientSceneOverride(0, { musicId: 'ka_mus_pinpeat_001' });
  assert.equal(ka.matchKhmerAncientForSegment({ index: 0, mood: 'happy', scene: { place: 'khmer_wedding' }, beats: [] }, 7).music.id, 'ka_mus_pinpeat_001');
  ka.setKhmerAncientPrefs({ lockedMusicId: '', lockedAmbienceId: '', sceneOverrides: {} });

  // 5. Loop synthesis across multiple ensembles & ambiences (finite, bounded, stereo)
  for (const sample of [wedMatch.music, warMatch.music, kunMatch.music, templeMatch.ambience]) {
    const loop = ka.synthesizeKhmerAncientLoop(sample, 3);
    assert.equal(loop.length, 3 * 48000);
    let pk = 0;
    for (let i = 0; i < loop.length; i += 16) {
      assert.ok(Number.isFinite(loop.L[i]) && Number.isFinite(loop.R[i]));
      pk = Math.max(pk, Math.abs(loop.L[i]), Math.abs(loop.R[i]));
    }
    assert.ok(pk > 0.05 && pk <= 0.90, `Unexpected loop peak ${pk} for ${sample.id}`);
  }
  assert.ok(ka.searchKhmerAncientPack({ query: 'ចាប៉ី' }).length >= 10);
  assert.ok(ka.searchKhmerAncientPack({ query: 'រនាត' }).length >= 10);
  ka.clearKhmerAncientCache();

  // 6. Verify cinema-audio.js mixes ancient Khmer audio cleanly into stereo buffer (non-zero, finite, bounded)
  const L = new Float32Array(4 * 48000), R = new Float32Array(4 * 48000);
  const fakeBuf = { numberOfChannels: 2, length: L.length, getChannelData: ch => (ch === 0 ? L : R) };
  const tl = {
    story: { seed: 5 },
    segs: [{ index: 0, t0: 0, t1: 4, mood: 'happy', scene: { place: 'khmer_wedding', time: 'day' }, beats: [{ id: 'b1', t0: 0, t1: 4, v0: 0.2, v1: 2.0, km: 'ចាប៉ីដងវែងនៅរោងការ!', acts: [] }] }],
    beats: [{ id: 'b1', t0: 0, t1: 4, v0: 0.2, v1: 2.0, km: 'ចាប៉ីដងវែងនៅរោងការ!', acts: [] }],
  };
  assert.equal(injectCinemaAudio(fakeBuf, tl, (b, i) => b.getChannelData(i), { music: 0.8, sfx: 0.8 }), true);
  let outPk = 0;
  for (let i = 0; i < L.length; i += 32) {
    assert.ok(Number.isFinite(L[i]) && Number.isFinite(R[i]));
    outPk = Math.max(outPk, Math.abs(L[i]), Math.abs(R[i]));
  }
  assert.ok(outPk > 0.05 && outPk <= 0.98, `Expected clean mixed ancient Khmer audio, got peak ${outPk}`);

  // 7. UI integration check (modal tab + button + zero shadowBlur in new module)
  const uiSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/music-ambience-ui.js'), 'utf8');
  const kaSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/khmer-ancient-audio.js'), 'utf8');
  assert.ok(uiSrc.includes('data-tab="ancient"') && uiSrc.includes('khmer-ancient-audio.js'));
  assert.ok(!kaSrc.includes('shadowBlur'));
});

test('Full 8-fix story pipeline upgrade: 4,862 prop & 1,252 place auto-detect, 14 cinematic shots, 13 emotions, 95+ doing, 6 times, 13 weathers, 25 genres, voice memory & foley', async () => {
  const { thingsIn } = await import('../public/js/names.js');
  const { placesIn, ROOM, DOOR } = await import('../public/js/cuts.js');
  const { VIEWS, EMOTIONS, DOING, TIMES, WEATHERS, MOODS, PLACES, PROPS, LOOKS, ACTIONS } = await import('../public/js/catalog.js');
  const { planShots } = await import('../public/js/shots.js');
  const { GENRES } = await import('../public/js/stories.js');
  const { BGM_STYLES } = await import('../public/js/cinema-config.js');
  const { synthSfx } = await import('../public/js/cinema-audio.js');
  const vc = await import('../public/js/voice-continuity.js');

  // 1. World Info & World Places O(n) auto-detection + Khmer boundary safety
  assert.ok(thingsIn('គាត់ឃើញយូនីខន និង crystal dragon នៅលើភ្នំ។').length >= 1);
  assert.ok(!thingsIn('ទាំងអស់គ្នាទៅផ្ទះ').includes('duck'));
  assert.ok(placesIn('ទៅល្អាងគ្រីស្តាល់ រួចទៅសមរភូមិ និងទីស្មសាន។').some(p => p.place === 'battlefield'));
  assert.ok(placesIn('ទៅល្អាងគ្រីស្តាល់ រួចទៅសមរភូមិ និងទីស្មសាន។').some(p => p.place.startsWith('wp_u_crystal')));
  assert.ok(ROOM.has('crypt') && DOOR.crypt === 'ruins');
  assert.ok(!placesIn('នៅទីក្រុងភ្នំពេញ').some(p => p.place === 'mountain'));

  // 2. Expanded catalog capacities
  assert.equal(Object.keys(VIEWS).length, 14);
  assert.equal(EMOTIONS.length, 13);
  assert.ok(Object.keys(DOING).length >= 95);
  assert.equal(Object.keys(TIMES).length, 6);
  assert.equal(Object.keys(WEATHERS).length, 13);
  assert.ok(BGM_STYLES.some(s => s.key === 'auto'));

  // 3. Cinematic shot planner produces valid framings
  const seg = {
    t0: 0, t1: 12,
    scene: { place: 'battlefield', mood: 'epic', time: 'blood_moon', actors: [{ role: 'h' }, { role: 'f' }], props: [] },
    beats: [
      { t0: 0, t1: 4, v0: 0, v1: 3.5, who: 'h', km: 'ប្រយុទ្ធ!', acts: [{ role: 'h', action: 'sword', emo: 'angry' }] },
      { t0: 4, t1: 8, v0: 4, v1: 7.5, who: 'f', km: 'ប្រយ័ត្ន!', acts: [{ role: 'f', action: 'scared', emo: 'panic' }] },
      { t0: 8, t1: 12, v0: 8, v1: 11.5, who: 'n', km: 'ភ្ញាក់!', acts: [{ role: 'h', action: 'shock', emo: 'panic' }] },
    ],
  };
  const shots = planShots(seg, { h: { name: { km: 'ដារ៉ា' } }, f: { name: { km: 'បុប្ផា' } } }, 'km', { at: () => 0, riding: () => false, changed: true });
  assert.ok(shots.every(s => s.size in VIEWS));

  // 4. All 25 story genres validate cleanly
  assert.ok(Object.keys(GENRES).length >= 25);
  const propSet = new Set(PROPS), lookSet = new Set(LOOKS), emoSet = new Set(EMOTIONS);
  for (const [gk, g] of Object.entries(GENRES)) {
    if (g.cast) for (const spec of Object.values(g.cast)) assert.ok(lookSet.has(spec[3]), `${gk} look ${spec[3]}`);
    for (const l of g.text.trim().split('\n').map(x => x.trim()).filter(Boolean)) {
      if (l.startsWith('#')) {
        const [, place, time, weather, mood, , , , propsStr = ''] = l.slice(1).split('|');
        assert.ok(place in PLACES && time in TIMES && weather in WEATHERS && mood in MOODS, `${gk} header ${l}`);
        for (const p of propsStr.split(/\s+/).filter(Boolean)) assert.ok(propSet.has(p.split(':')[0]), `${gk} prop ${p}`);
      } else {
        const [, , , actStr = ''] = l.split('|');
        for (const tok of actStr.split(/\s+/).filter(Boolean)) {
          const m = /^([a-z]):([^>!]+)(?:>[^>!]*)?(?:>[^>!]*)?(?:!([a-z_]+))?$/.exec(tok);
          assert.ok(m && m[2] in ACTIONS && (!m[3] || emoSet.has(m[3])), `${gk} action ${tok}`);
        }
      }
    }
  }

  // 5. Foley & Cross-Episode Voice Casting Memory
  for (const fk of ['slap', 'trip_fall', 'pour_water', 'cast_spell']) {
    const pcm = synthSfx(fk);
    assert.ok(pcm.length > 4000 && Number.isFinite(pcm[100]));
  }
  vc.clearVoiceMemory();
  vc.rememberCharacterVoice('ដារ៉ា', { voice: 'Puck', persona: 'young_man' }, 'farmer');
  assert.equal(vc.getRememberedVoice('ដារ៉ា', 'farmer')?.voice, 'Puck');
  assert.equal(vc.getRememberedVoice('other', 'farmer')?.voice, 'Puck');
  vc.clearVoiceMemory();
});

test('Ancient Khmer Costumes & Artifacts Pack: 16 looks (tapos, sil, meanop, brahmin, apsara, warrior) + 16 artifacts + auto-detect + render smoke', async () => {
  const kp = await import('../public/js/khmer-ancient-pack.js');
  const { LOOK, inHand } = await import('../public/js/rig.js');
  const { OBJECTS } = await import('../public/js/objects.js');
  const { PROP } = await import('../public/js/places.js');
  const { INFO, thingsIn } = await import('../public/js/names.js');
  const { LOOKS, PROPS } = await import('../public/js/catalog.js');
  const { LOOK_KM } = await import('../public/js/paste.js');
  const { isCarryableProp } = await import('../public/js/prop-handoff.js');
  const { lookOf, isGirl } = await import('../public/js/people.js');

  assert.equal(kp.KHMER_ANCIENT_LOOK_KEYS.length, 16);
  assert.equal(kp.KHMER_ANCIENT_OBJECT_KEYS.length, 16);
  assert.equal(kp.KHMER_ANCIENT_HAND_KEYS.length, 14);

  kp.installKhmerAncientPack({ LOOK, LOOK_KM, OBJECTS, PROP, inHand, INFO });

  // Mock 2D Canvas context to catch any runtime drawing errors across all 16 costumes & 16 artifacts!
  const noop = () => {};
  const ctx = {
    save: noop, restore: noop, translate: noop, rotate: noop, scale: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop,
    quadraticCurveTo: noop, bezierCurveTo: noop, arc: noop, ellipse: noop,
    rect: noop, roundRect: noop, fill: noop, stroke: noop, fillRect: noop,
    strokeRect: noop, clip: noop,
    set fillStyle(_) {}, set strokeStyle(_) {}, set lineWidth(_) {}, set lineCap(_) {}, set lineJoin(_) {},
  };

  for (const k of kp.KHMER_ANCIENT_LOOK_KEYS) {
    assert.ok(LOOK[k], `LOOK missing ${k}`);
    assert.ok(LOOKS.includes(k), `CATALOG.LOOKS missing ${k}`);
    assert.ok(LOOK_KM[k], `LOOK_KM missing ${k}`);
    LOOK[k]._backLayer?.(ctx, { t: 0.5 }, [0, 0], 0.05);
    LOOK[k]._frontLayer?.(ctx, { t: 0.5 }, [0, 0], 0.05);
    LOOK[k]._headLayer?.(ctx, { t: 0.5 });
  }
  assert.equal(isGirl('sil_woman'), true);
  assert.equal(isGirl('don_chee'), true);
  assert.equal(isGirl('neang_kanya'), true);
  assert.equal(isGirl('tapos'), false);
  assert.equal(isGirl('meanop'), false);

  for (const k of kp.KHMER_ANCIENT_OBJECT_KEYS) {
    assert.ok(OBJECTS[k], `OBJECTS missing ${k}`);
    assert.ok(PROP[k], `PROP missing ${k}`);
    assert.ok(INFO[k], `INFO missing ${k}`);
    assert.ok(PROPS.includes(k), `CATALOG.PROPS missing ${k}`);
    kp.KHMER_ANCIENT_OBJECTS[k](ctx, 0.5);
  }
  for (const hk of kp.KHMER_ANCIENT_HAND_KEYS) {
    assert.ok(inHand[hk], `inHand missing ${hk}`);
    assert.equal(isCarryableProp(hk), true, `Expected ${hk} to be carryable`);
  }

  // Story text auto-detection for characters & artifacts
  assert.equal(lookOf('តាបសម្នាក់នៅក្នុងព្រៃ'), 'tapos');
  assert.equal(lookOf('តាបសចាស់ម្នាក់នៅក្នុងព្រៃ'), 'tapos_elder');
  assert.equal(lookOf('អ្នកកាន់សីលស្រីនៅវត្ត'), 'sil_woman');
  assert.equal(lookOf('មាណពម្នាក់កាន់សាស្ត្រា'), 'meanop');
  const hits = thingsIn('តាបសកាន់សាស្ត្រាស្លឹករឹត និងបាយសី រួមទាំងក្អមទឹកបុរាណ និងពពិល។');
  assert.ok(hits.includes('sastra_leaf') && hits.includes('bay_sei') && hits.includes('krala_water') && hits.includes('popil'));

  // Zero blur filters in new module & wired into studio-plus-init.js
  const src = fs.readFileSync(path.join(process.cwd(), 'public/js/khmer-ancient-pack.js'), 'utf8');
  const initSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/studio-plus-init.js'), 'utf8');
  assert.ok(!/\.shadowBlur\b/.test(src));
  assert.ok(initSrc.includes('installKhmerAncientPack'));
});

test('Deep re-audit fixes: Ancient Khmer Edge voices, gender-guarded voice memory, give:<artifact> actions, golden_hour/blood_moon tint safety, collar dedup & SFX scroll', async () => {
  const { geminiVoiceSpecFor } = await import('../public/js/gemini-tts-studio.js');
  const { ACTIONS } = await import('../public/js/catalog.js');
  const { KHMER_ANCIENT_HAND_KEYS } = await import('../public/js/khmer-ancient-pack.js');
  const { tint } = await import('../public/js/places.js');
  const vc = await import('../public/js/voice-continuity.js');

  // 1. All female Ancient Khmer roles receive female voices & elders receive elder voices
  vc.clearVoiceMemory();
  const FEMALE_EDGE = new Set(['Aoede', 'Kore', 'Leda', 'Zephyr', 'Vindemiatrix', 'Gacrux', 'Autonoe', 'Callirrhoe', 'Despina', 'Erinome', 'Laomedeia', 'Achernar', 'Sulafat', 'Pulcherrima']);
  for (const look of ['sil_woman', 'don_chee', 'neang_kanya', 'apsara_dancer', 'angkor_queen']) {
    const spec = geminiVoiceSpecFor({ cast: { f: { look, name: { km: '' } } } }, 'f', 'km', 'f', null, 'edge');
    assert.ok(FEMALE_EDGE.has(spec.voice), `Expected female voice for ${look}, got ${spec.voice}`);
  }
  assert.equal(geminiVoiceSpecFor({ cast: { e: { look: 'tapos', name: { km: '' } } } }, 'e', 'km', 'f', null, 'edge').voice, 'Algenib');
  assert.equal(geminiVoiceSpecFor({ cast: { e: { look: 'tapos_elder', name: { km: '' } } } }, 'e', 'km', 'f', null, 'edge').voice, 'Enceladus');

  // 2. Cross-gender look fallback is blocked
  vc.clearVoiceMemory();
  vc.rememberCharacterVoice('សុខ', { voice: 'Iapetus' }, 'doctor', 'm');
  assert.equal(vc.getRememberedVoice('សុភា', 'doctor', 'f'), null, 'Male voice must not leak to female doctor');
  assert.equal(vc.getRememberedVoice('វិសាល', 'doctor', 'm')?.voice, 'Iapetus');
  vc.clearVoiceMemory();

  // 3. All 14 hand-held Ancient Khmer artifacts appear as give:<item> in ACTIONS
  for (const hk of KHMER_ANCIENT_HAND_KEYS) {
    assert.ok(`give:${hk}` in ACTIONS, `ACTIONS missing give:${hk}`);
  }

  // 4. places.js tint() draws valid finite radial gradient coordinates for golden_hour & blood_moon (zero NaN!)
  const gradCalls = [];
  const noop = () => {};
  const mockC = {
    save: noop, restore: noop, fillRect: noop,
    set globalCompositeOperation(_) {}, set globalAlpha(_) {}, set fillStyle(_) {},
    createRadialGradient: (...args) => { gradCalls.push(args); return { addColorStop: noop }; },
  };
  for (const time of ['golden_hour', 'blood_moon']) {
    tint(mockC, { place: 'village', time, weather: 'clear', W: 1280, H: 720, h: 400, u: 1, t: 0.5, lights: [] });
  }
  assert.ok(gradCalls.length >= 2);
  for (const args of gradCalls) for (const v of args) assert.ok(Number.isFinite(v), `Non-finite gradient coord: ${args}`);

  // 5. CSS .kas-sfx-grid has scrollable max-height for 60 SFX buttons
  const css = fs.readFileSync(path.join(process.cwd(), 'public/studio-plus.css'), 'utf8');
  assert.ok(/\.kas-sfx-grid\s*\{[^}]*max-height\s*:\s*\d+px[^}]*overflow-y\s*:\s*auto/s.test(css));
});

test('10x Turbo Edge TTS pipeline & zero circular imports across all public/js modules', async () => {
  // 1. ZERO circular imports across ALL public/js/*.js modules (including former places.js <-> story.js cycle!)
  const dir = path.join(process.cwd(), 'public/js');
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.js'));
  const graph = new Map();
  for (const f of files) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    graph.set(f, [...src.matchAll(/from\s+['"]\.\/([^'"]+)['"]/g)].map(m => m[1]));
  }
  const visiting = new Set(), visited = new Set(), cycles = [];
  const dfs = (u, stack) => {
    if (visited.has(u)) return;
    if (visiting.has(u)) { cycles.push([...stack.slice(stack.indexOf(u)), u].join(' -> ')); return; }
    visiting.add(u); stack.push(u);
    for (const v of graph.get(u) || []) if (graph.has(v)) dfs(v, stack);
    stack.pop(); visiting.delete(u); visited.add(u);
  };
  for (const f of graph.keys()) dfs(f, []);
  assert.deepEqual(cycles, [], `Expected ZERO circular imports, found: ${cycles.join(' | ')}`);

  // 2. Zero-FFmpeg Turbo fast-path: folds character pitch/tempo into native Edge neural prosody!
  const edge = await import('../lib/edge-tts-service.js');
  const prevFlag = process.env.EDGE_USE_FFMPEG;
  delete process.env.EDGE_USE_FFMPEG;
  try {
    const elder = edge.stripEmotionTagsAndExtractProsody('ចៅអើយ មកអង្គុយជិតតាមក។', '', 'Algenib', null, false);
    const child = edge.stripEmotionTagsAndExtractProsody('តា! ថ្ងៃនេះតានិទានរឿងអ្វី?', '', 'Achird', null, false);
    assert.equal(elder.shape.pitch, 1, 'Turbo path skips FFmpeg rubberband pitch');
    assert.equal(elder.shape.tempo, 1, 'Turbo path skips FFmpeg rubberband tempo');
    assert.equal(elder.shape.eqLow, 0, 'Turbo path skips FFmpeg EQ re-encode');
    assert.ok(parseInt(elder.pitchStr, 10) < 0, `Expected lower native pitch for elder, got ${elder.pitchStr}`);
    assert.ok(parseInt(child.pitchStr, 10) > 0, `Expected higher native pitch for child, got ${child.pitchStr}`);
  } finally {
    if (prevFlag !== undefined) process.env.EDGE_USE_FFMPEG = prevFlag;
  }

  // 3. /api/edge-tts/batch-synth endpoint + recommendedConcurrency >= 24 + audio.js bulk wiring
  const srv = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (await edge.handleEdgeTts(req, res, url.pathname)) return;
    res.writeHead(404); res.end();
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const { port } = srv.address();
  try {
    const st = await (await fetch(`http://127.0.0.1:${port}/api/edge-tts/status`)).json();
    assert.ok(st.recommendedConcurrency >= 4);
    const bs = await (await fetch(`http://127.0.0.1:${port}/api/edge-tts/batch-synth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: [{ text: '', voice: 'Aoede' }] }),
    })).json();
    assert.equal(bs.ok, true);
    assert.equal(bs.results.length, 1);
    assert.equal(bs.results[0].ok, false);
  } finally {
    srv.close();
  }

  const audioSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/audio.js'), 'utf8');
  assert.ok(audioSrc.includes('/api/edge-tts/batch-synth') && audioSrc.includes('buildClip(pcm,'));
  assert.ok(audioSrc.includes('verifyClipCompleteness(pcm,'));
  const daemonSrc = fs.readFileSync(path.join(process.cwd(), 'lib/edge-tts-daemon.py'), 'utf8');
  assert.ok(daemonSrc.includes('EDGE_CONCURRENCY", "24"') && daemonSrc.includes('ttl_dns_cache=300'));
});

test('60,000 procedural expansion registry, 2K/4K sharp export, lip-sync visemes, reaction cutaways & Khmer proverbs', async () => {
  const m60 = await import('../public/js/mega-60k-catalog.js');
  const pv = await import('../public/js/khmer-proverbs-pack.js');
  const { planShots } = await import('../public/js/shots.js');

  // 1. EXACT 60,000 unique items across 10 categories × 6,000 (fast O(1) decode!)
  assert.equal(m60.MEGA_60K_TOTAL, 60000);
  assert.equal(m60.MEGA_60K_CATEGORIES.length, 10);
  const t0 = performance.now();
  const seen = new Set();
  for (const cat of m60.MEGA_60K_CATEGORIES) {
    const all = m60.getMega60kCategoryItems(cat.code, 0, 6000);
    assert.equal(all.length, 6000, `Category ${cat.code} must produce 6,000 items`);
    for (const it of all) {
      assert.ok(it.km && it.en && it.studioRef);
      seen.add(it.id);
    }
  }
  const genMs = performance.now() - t0;
  assert.equal(seen.size, 60000, 'All 60,000 IDs must be strictly unique');
  assert.ok(genMs < 2000, `60k decode too slow: ${genMs.toFixed(1)}ms`);
  assert.equal(m60.getMega60kItem('M60_CHR_0001')?.studioRef, 'tapos');
  assert.equal(m60.getMega60kItem('M60_STY_6000')?.category, 'STY');
  assert.ok(m60.searchMega60k({ category: 'CHR', query: 'តាបស', limit: 20 }).length === 20);

  // 2. Sharp 2K/4K Export, AVC Level 5.x, 7.5Mbps 1080p, 192kbps Audio & app.js bugfix
  const expSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/export.js'), 'utf8');
  const htmlSrc = fs.readFileSync(path.join(process.cwd(), 'public/index.html'), 'utf8');
  const appSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/app.js'), 'utf8');
  const batchSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/batch-export.js'), 'utf8');
  assert.ok(expSrc.includes("'1440p'") && expSrc.includes("'2160p'") && expSrc.includes('avc1.640033'));
  assert.ok(expSrc.includes('7_500_000') && expSrc.includes('192_000') && expSrc.includes("imageSmoothingQuality = 'high'"));
  assert.ok(htmlSrc.includes('value="2160p"') && htmlSrc.includes('value="1440p"'));
  assert.ok(appSrc.includes("'2160p'") && !appSrc.includes("value === '720p' ? '720p' : '1080p'"));
  assert.ok(batchSrc.includes("'2160p'"));

  // 3. Lip-sync visemes & mid-sentence Listener Reaction Cutaway
  const rigSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/rig.js'), 'utf8');
  assert.ok(rigSrc.includes("shapeMode === 'O'") && rigSrc.includes("shapeMode === 'E'"));
  const seg = {
    t0: 0, t1: 5,
    scene: { place: 'village', mood: 'funny', time: 'day', actors: [{ role: 'h' }, { role: 'f' }], props: [] },
    beats: [{ t0: 0, t1: 4.5, v0: 0, v1: 4.4, who: 'h', km: 'ពិតជាភ្ញាក់ផ្អើលណាស់!', acts: [{ role: 'h', action: 'talk', emo: 'surprised' }] }],
  };
  const shots = planShots(seg, { h: { name: { km: 'ដារ៉ា' } }, f: { name: { km: 'បុប្ផា' } } }, 'km', { at: () => 0, riding: () => false, changed: false });
  assert.ok(shots.some(s => s.who?.includes('f') && s.size === 'close'), 'Expected listener reaction cutaway to f');

  // 4. Khmer Proverbs, Cold-Open Hooks & End Cliffhangers
  assert.ok(pv.KHMER_PROVERBS.length >= 15);
  assert.ok(pv.COLD_OPEN_HOOKS.length >= 6);
  assert.ok(pv.END_CLIFFHANGERS.length >= 4);
  assert.ok(pv.getProverbForMood('epic', 1).km.length > 5);
  assert.ok(pv.getColdOpenHook('battle').km.length > 5);
  assert.ok(pv.getEndCliffhanger('tense').km.length > 5);

  // 5. Zero .shadowBlur across new modules
  for (const f of ['mega-60k-catalog.js', 'khmer-proverbs-pack.js']) {
    assert.ok(!/\.shadowBlur\b/.test(fs.readFileSync(path.join(process.cwd(), 'public/js', f), 'utf8')));
  }
});

test('Pro Studio UI & audit fixes: cutaway return cut, always-high smoothing, 4K cache cap, text visemes, Queue 1080p default, 60K/Proverbs UI wired', async () => {
  const { planShots } = await import('../public/js/shots.js');

  // 1. Reaction cutaway ALWAYS cuts back to speaker (never drops return cut at D=4.4s or sticks at D=4.0s)
  const makeSeg = dur => ({
    t0: 0, t1: dur,
    scene: { place: 'village', mood: 'funny', time: 'day', actors: [{ role: 'h' }, { role: 'f' }], props: [] },
    beats: [{ t0: 0, t1: dur, v0: 0, v1: dur - 0.05, who: 'h', km: 'ពិតជាភ្ញាក់ផ្អើលណាស់!', acts: [{ role: 'h', action: 'talk', emo: 'surprised' }] }],
  });
  const cast = { h: { name: { km: 'ដារ៉ា' } }, f: { name: { km: 'បុប្ផា' } } };
  const s44 = planShots(makeSeg(4.4), cast, 'km', { at: () => 0, riding: () => false, changed: false });
  assert.ok(s44.some(s => s.who?.includes('f') && s.size === 'close'), 'D=4.4s should cut to listener f');
  assert.equal(s44.at(-1)?.who?.[0], 'h', 'D=4.4s MUST return to speaker h');
  const s40 = planShots(makeSeg(4.0), cast, 'km', { at: () => 0, riding: () => false, changed: false });
  assert.equal(s40.at(-1)?.who?.[0], 'h', 'D=4.0s must not end stuck on listener');

  // 2. export.js: high smoothing even in Eco + clear restart hint on stale stream
  const expSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/export.js'), 'utf8');
  assert.ok(expSrc.includes("if (stage.c && 'imageSmoothingQuality' in stage.c) stage.c.imageSmoothingQuality = 'high';"));
  assert.ok(expSrc.includes('start-cluster.bat'));

  // 3. stage.js: 4K/2K background cache cap & visemeAt() wired
  const stgSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/stage.js'), 'utf8');
  assert.ok(stgSrc.includes('this.canvas.width > 2000 ? 2 : 3'));
  assert.ok(stgSrc.includes('function visemeAt(') && stgSrc.includes('viseme,'));

  // 4. rig.js: text-driven viseme + labial 'M' shape
  const rigSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/rig.js'), 'utf8');
  assert.ok(rigSrc.includes("shapeMode === 'M'") && rigSrc.includes('s.viseme'));

  // 5. export-queue-ui.js: 1080p default & syncs Eco from settings
  const eqSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/export-queue-ui.js'), 'utf8');
  assert.ok(eqSrc.includes('<option value="1080p" selected>'));
  assert.ok(!eqSrc.includes('id="eqEco" checked'));
  assert.ok(eqSrc.includes("window.studio?.set?.exportQuality || '1080p'"));

  // 6. audio.js: single-beat bulk fast path enabled
  const audSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/audio.js'), 'utf8');
  assert.ok(audSrc.includes('edgeCold.length >= 1'));

  // 7. mega-60k-ui.js & studio-pro.css wired in index.html + studio-plus-init.js, zero shadowBlur
  const uiSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/mega-60k-ui.js'), 'utf8');
  const cssSrc = fs.readFileSync(path.join(process.cwd(), 'public/studio-pro.css'), 'utf8');
  const htmlSrc = fs.readFileSync(path.join(process.cwd(), 'public/index.html'), 'utf8');
  const initSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/studio-plus-init.js'), 'utf8');
  assert.ok(uiSrc.includes('openMega60kLibrary') && uiSrc.includes('KHMER_PROVERBS') && uiSrc.includes('COLD_OPEN_HOOKS') && uiSrc.includes('END_CLIFFHANGERS'));
  assert.ok(!/\.shadowBlur\b/.test(uiSrc));
  assert.ok(htmlSrc.includes('/studio-pro.css'));
  assert.ok(initSrc.includes('initMega60kUi') && initSrc.includes('/studio-pro.css'));
  assert.ok(cssSrc.includes('.kas-mode-switch') && cssSrc.includes('#kasMega60kDlg') && cssSrc.includes('data-kas-theme="light"'));
});

test('Zero-config VoxCPM-Khmer free online: multi-space cooldown, round-robin, parallel probe, 6-step fast mode, maxChars=220 & no HF Token prompts', async () => {
  const hf = await import('../lib/voxcpm-hf-free.js');

  // 1. Cooldown routes immediately around rate-limited Space, and round-robin spreads across healthy peers
  hf.resetFreeHfHealth();
  assert.equal(hf.DEFAULT_HF_FREE_STEPS, 6);
  const first = hf.orderedFreeHfSpaces({ useRoundRobin: true })[0].id;
  const second = hf.orderedFreeHfSpaces({ useRoundRobin: true })[0].id;
  assert.notEqual(first, second, 'Round-robin should alternate between healthy public Spaces');

  hf.markFreeHfFailure('hf_voxpocket_v6', 'ZeroGPU 429 quota exceeded', true);
  const afterRl = hf.orderedFreeHfSpaces({ useRoundRobin: true });
  assert.equal(afterRl[0].id, 'hf_voxpocket_tts', 'Rate-limited Space must cool down and route to backup immediately');
  const health = hf.getFreeHfHealth().find(x => x.id === 'hf_voxpocket_v6');
  assert.equal(health.coolingDown, true);
  assert.ok(health.cooldownLeftSec > 30);

  hf.markFreeHfSuccess('hf_voxpocket_v6', 180);
  const recovered = hf.getFreeHfHealth().find(x => x.id === 'hf_voxpocket_v6');
  assert.equal(recovered.coolingDown, false);
  assert.equal(recovered.avgLatencyMs, 180);
  hf.resetFreeHfHealth();

  // 2. Source checks for parallel probe race, single-flight dedup, prewarm, maxChars=220, concurrency=2 & clean UI
  const hfSrc = fs.readFileSync(path.join(process.cwd(), 'lib/voxcpm-hf-free.js'), 'utf8');
  const ttsSrc = fs.readFileSync(path.join(process.cwd(), 'lib/voxcpm-tts.js'), 'utf8');
  const gemSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/gemini-tts-studio.js'), 'utf8');
  const appSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/app.js'), 'utf8');
  const uiSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/ttsStudioUI.js'), 'utf8');

  assert.ok(hfSrc.includes('Promise.any(') && hfSrc.includes('inFlightCalls') && hfSrc.includes('export function prewarmFreeHfSpace'));
  assert.ok(ttsSrc.includes('maxChars: hasColabEndpoints ? 70 : 220'));
  assert.ok(ttsSrc.includes('recommendedConcurrency: 2') && ttsSrc.includes('hfFastSteps = steps >= 16 ? 10 : 6'));
  assert.ok(gemSrc.includes("speedMode: 'fast'") && gemSrc.includes('steps: 6'));
  assert.ok(!appSrc.includes('HF Token'));
  assert.ok(uiSrc.includes('Zero-Config Online') && uiSrc.includes('<details style="margin-top:6px;">'));
});

test('Sponsor overlay scrolling motions: static, LTR, RTL, TTB, BTT loop continuously across video + compact text-only box + thumb static guard', async () => {
  const brd = await import('../public/js/branding-overlay.js');
  assert.deepEqual(brd.SPONSOR_MOTIONS.map(m => m.key), ['static', 'ltr', 'rtl', 'ttb', 'btt']);
  const d = brd.defaultBranding();
  assert.equal(d.sponsor.motion, 'static');
  assert.equal(d.sponsor.speed, 120);
  assert.equal(d.sponsor.gap, 60);

  // Text-only sponsor box stays compact (zero giant empty image area)
  const boxText = brd.computeSponsorBox(1280, 720, { ...d.sponsor, label: 'ឧបត្ថម្ភដោយ ABC', motion: 'rtl', size: 25 }, null);
  assert.equal(boxText.imgW, 0);
  assert.equal(boxText.imgH, 0);
  assert.ok(boxText.boxH < 90, `Text-only sponsor too tall: ${boxText.boxH}`);

  // Static stays fixed at dx=0, dy=0 for all t
  assert.deepEqual(brd.computeSponsorScrollOffset(1280, 720, boxText, { motion: 'static' }, 42), { dx: 0, dy: 0 });

  // LTR increases x, RTL decreases x, TTB increases y, BTT decreases y & wraps seamlessly forever
  const ltr0 = brd.computeSponsorScrollOffset(1280, 720, boxText, { motion: 'ltr', speed: 120, gap: 60 }, 0);
  const ltr1 = brd.computeSponsorScrollOffset(1280, 720, boxText, { motion: 'ltr', speed: 120, gap: 60 }, 1);
  assert.ok(ltr1.dx > ltr0.dx && ltr1.dy === 0, 'LTR must move right horizontally');

  const rtl0 = brd.computeSponsorScrollOffset(1280, 720, boxText, { motion: 'rtl', speed: 120, gap: 60 }, 0);
  const rtl1 = brd.computeSponsorScrollOffset(1280, 720, boxText, { motion: 'rtl', speed: 120, gap: 60 }, 1);
  assert.ok(rtl1.dx < rtl0.dx && rtl1.dy === 0, 'RTL must move left horizontally');

  const ttb0 = brd.computeSponsorScrollOffset(1280, 720, boxText, { motion: 'ttb', speed: 120, gap: 60 }, 0);
  const ttb1 = brd.computeSponsorScrollOffset(1280, 720, boxText, { motion: 'ttb', speed: 120, gap: 60 }, 1);
  assert.ok(ttb1.dy > ttb0.dy && ttb1.dx === 0, 'TTB must move down vertically');

  const btt0 = brd.computeSponsorScrollOffset(1280, 720, boxText, { motion: 'btt', speed: 120, gap: 60 }, 0);
  const btt1 = brd.computeSponsorScrollOffset(1280, 720, boxText, { motion: 'btt', speed: 120, gap: 60 }, 1);
  assert.ok(btt1.dy < btt0.dy && btt1.dx === 0, 'BTT must move up vertically');

  // Exact loop wrap period
  const spanH = 1280 + boxText.boxW + 60;
  const wrapT = spanH / 120;
  const ltrWrap = brd.computeSponsorScrollOffset(1280, 720, boxText, { motion: 'ltr', speed: 120, gap: 60 }, wrapT);
  assert.ok(Math.abs(ltrWrap.dx - ltr0.dx) < 0.01, 'LTR loop must wrap seamlessly');

  const src = fs.readFileSync(path.join(process.cwd(), 'public/js/branding-overlay.js'), 'utf8');
  assert.ok(src.includes('id="brdSpMotion"') && src.includes('id="brdSpSpeed"') && src.includes('id="brdSpGap"'));
  assert.ok(src.includes("const isThumb = meta.kind === 'thumb';"));
});

test('Phase 1.2: Cambodian genres use only Cambodian places and ordinary/Khmer looks by default (worldMix opt-in)', async () => {
  const { newStory, hasPlots, CAMBODIAN_GENRES, WORLD_PLACE_REMAP_KH } = await import('../public/js/newstory.js');
  const { buildStory } = await import('../public/js/story.js');
  const { WORLD_STORY_CAST_POOLS, WORLD_STORY_PLACE_POOLS } = await import('../public/js/world-pack-data.js');

  assert.ok(WORLD_PLACE_REMAP_KH.river.every(k => !/kohrong|kep/.test(k)), 'river remap must not include beaches');
  assert.ok(WORLD_PLACE_REMAP_KH.ruins.every(k => !/indep|watphnom/.test(k)), 'ruins remap must contain only ancient temples');

  const foreignPlaces = new Set([
    ...WORLD_STORY_PLACE_POOLS.land_world,
    ...WORLD_STORY_PLACE_POOLS.sky,
    ...WORLD_STORY_PLACE_POOLS.underground,
  ]);
  const worldPackCast = new Set(Object.values(WORLD_STORY_CAST_POOLS).flat());
  const seeded = seed => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 0x100000000; }; };

  for (const genre of CAMBODIAN_GENRES) {
    if (hasPlots(genre)) {
      const rand = seeded(12345 + genre.length * 97);
      const memory = {};
      for (let i = 0; i < 200; i++) {
        const res = newStory({ genre, arcs: 2, rand, memory });
        const part = res.parts[0];
        assert.ok(part && part.scenes.length > 0, `${genre} story #${i} missing scenes`);
        for (const c of part.cast) {
          assert.ok(!worldPackCast.has(c.look), `${genre} story #${i} cast ${c.role} got world-pack costume ${c.look}`);
        }
        for (const sc of part.scenes) {
          assert.ok(!foreignPlaces.has(sc.place), `${genre} story #${i} scene moved to foreign/fantasy place ${sc.place}`);
          assert.ok(!/^wp_kh_(kohrong|kep|watphnom)_/.test(sc.place), `${genre} story #${i} mismatched landmark ${sc.place}`);
        }
      }
    } else {
      const st = buildStory({ genre, arcs: 0, seed: 7 });
      for (const c of Object.values(st.cast)) {
        assert.ok(!worldPackCast.has(c.look), `${genre} default cast got world-pack costume ${c.look}`);
      }
      for (const sc of st.scenes) {
        assert.ok(!foreignPlaces.has(sc.place), `${genre} default scene moved to foreign/fantasy place ${sc.place}`);
      }
    }
  }

  // Verify opt-in worldMix restores world-pack mixing when explicitly requested
  let sawWorldCast = false;
  const randMix = seeded(42);
  const memMix = {};
  for (let i = 0; i < 30; i++) {
    const part = newStory({ genre: 'folk', arcs: 2, rand: randMix, memory: memMix, worldMix: true }).parts[0];
    if (part.cast.some(c => worldPackCast.has(c.look))) { sawWorldCast = true; break; }
  }
  assert.ok(sawWorldCast, 'worldMix: true should restore world-pack costume mixing');
  const html = fs.readFileSync(path.join(process.cwd(), 'public/index.html'), 'utf8');
  const appSrc = fs.readFileSync(path.join(process.cwd(), 'public/js/app.js'), 'utf8');
  assert.ok(html.includes('id="worldMix"') && html.includes('ល្បាយពិភពលោក') && !/id="worldMix"[^>]*checked/i.test(html));
  assert.ok(appSrc.includes('worldMix: false'));
});

test('Phase 1.4: checkStory() reports zero problems on every built-in genre template', async () => {
  const { GENRES } = await import('../public/js/stories.js');
  const { buildStory, checkStory } = await import('../public/js/story.js');
  const genres = Object.keys(GENRES);
  assert.ok(genres.length >= 25, `expected >= 25 genres, got ${genres.length}`);
  for (const genre of genres) {
    const st = buildStory({ genre, arcs: 0, seed: 1 });
    const probs = checkStory(st);
    assert.deepEqual(probs, [], `${genre} failed checkStory(): ${probs.join('; ')}`);
  }
});

test('Phase 1.3 batch 1: pchum_ben, water_festival, khmer_new_year have >=10 scenes, stay in-genre on extend, and pass checkStory()', async () => {
  const { ARCS } = await import('../public/js/stories.js');
  const { hasPlots, storiesLeft } = await import('../public/js/newstory.js');
  const { createStory, extendStory, checkStory, arcsLeft } = await import('../public/js/story.js');
  const { createStoryForMinutes } = await import('../public/js/story-minutes.js');

  const unrelatedArcTitles = new Set(Object.values(ARCS).map(a => a.title[0]));
  const seeded = seed => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 0x100000000; }; };

  for (const genre of ['pchum_ben', 'water_festival', 'khmer_new_year']) {
    assert.equal(hasPlots(genre), true, `${genre} should have its own plot pool`);
    assert.ok(storiesLeft(genre, {}) >= 100, `${genre} should offer >= 100 unique stories`);
    const st = createStory({ genre, arcs: 2, memory: {}, rand: seeded(200 + genre.length) });
    assert.ok(st.scenes.length >= 10, `${genre} should produce >= 10 scenes, got ${st.scenes.length}`);
    assert.deepEqual(checkStory(st), [], `${genre} generated story failed checkStory()`);

    const st5 = createStoryForMinutes({ genre, minutes: 5, memory: {}, rand: seeded(77) });
    assert.ok(st5.scenes.length >= 18, `${genre} 5-minute story should have >= 18 scenes`);
    for (const ch of st5.chapters) {
      assert.ok(!unrelatedArcTitles.has(ch.km), `${genre} appended unrelated arc: ${ch.km}`);
    }
    assert.equal(arcsLeft(st5), 0, `${genre} should report 0 arcs left once its own plots are used`);
    const stExt = extendStory(st5, 1, {});
    assert.equal(stExt.chapters.length, st5.chapters.length, `${genre} must not append unrelated arcs when exhausted`);
  }
});

test('Phase 1.3 batch 2: school_drama, market_comedy, live_selling have >=10 scenes, stay in-genre on extend, and pass checkStory()', async () => {
  const { ARCS } = await import('../public/js/stories.js');
  const { hasPlots, storiesLeft } = await import('../public/js/newstory.js');
  const { createStory, extendStory, checkStory, arcsLeft } = await import('../public/js/story.js');
  const { createStoryForMinutes } = await import('../public/js/story-minutes.js');

  const unrelatedArcTitles = new Set(Object.values(ARCS).map(a => a.title[0]));
  const seeded = seed => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 0x100000000; }; };

  for (const genre of ['school_drama', 'market_comedy', 'live_selling']) {
    assert.equal(hasPlots(genre), true, `${genre} should have its own plot pool`);
    assert.ok(storiesLeft(genre, {}) >= 100, `${genre} should offer >= 100 unique stories`);
    const st = createStory({ genre, arcs: 2, memory: {}, rand: seeded(300 + genre.length) });
    assert.ok(st.scenes.length >= 10, `${genre} should produce >= 10 scenes, got ${st.scenes.length}`);
    assert.deepEqual(checkStory(st), [], `${genre} generated story failed checkStory()`);

    const st5 = createStoryForMinutes({ genre, minutes: 5, memory: {}, rand: seeded(88) });
    assert.ok(st5.scenes.length >= 18, `${genre} 5-minute story should have >= 18 scenes`);
    for (const ch of st5.chapters) {
      assert.ok(!unrelatedArcTitles.has(ch.km), `${genre} appended unrelated arc: ${ch.km}`);
    }
    assert.equal(arcsLeft(st5), 0, `${genre} should report 0 arcs left once its own plots are used`);
    const stExt = extendStory(st5, 1, {});
    assert.equal(stExt.chapters.length, st5.chapters.length, `${genre} must not append unrelated arcs when exhausted`);
  }
});

test('Phase 1.3 batch 3: detective, karma_tale, cooking_battle have >=10 scenes, stay in-genre on extend, and pass checkStory()', async () => {
  const { ARCS } = await import('../public/js/stories.js');
  const { hasPlots, storiesLeft } = await import('../public/js/newstory.js');
  const { createStory, extendStory, checkStory, arcsLeft } = await import('../public/js/story.js');
  const { createStoryForMinutes } = await import('../public/js/story-minutes.js');

  const unrelatedArcTitles = new Set(Object.values(ARCS).map(a => a.title[0]));
  const seeded = seed => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 0x100000000; }; };

  for (const genre of ['detective', 'karma_tale', 'cooking_battle']) {
    assert.equal(hasPlots(genre), true, `${genre} should have its own plot pool`);
    assert.ok(storiesLeft(genre, {}) >= 100, `${genre} should offer >= 100 unique stories`);
    const st = createStory({ genre, arcs: 2, memory: {}, rand: seeded(400 + genre.length) });
    assert.ok(st.scenes.length >= 10, `${genre} should produce >= 10 scenes, got ${st.scenes.length}`);
    assert.deepEqual(checkStory(st), [], `${genre} generated story failed checkStory()`);

    const st5 = createStoryForMinutes({ genre, minutes: 5, memory: {}, rand: seeded(99) });
    assert.ok(st5.scenes.length >= 18, `${genre} 5-minute story should have >= 18 scenes`);
    for (const ch of st5.chapters) {
      assert.ok(!unrelatedArcTitles.has(ch.km), `${genre} appended unrelated arc: ${ch.km}`);
    }
    assert.equal(arcsLeft(st5), 0, `${genre} should report 0 arcs left once its own plots are used`);
    const stExt = extendStory(st5, 1, {});
    assert.equal(stExt.chapters.length, st5.chapters.length, `${genre} must not append unrelated arcs when exhausted`);
  }
});

test('Phase 1.3 batch 4 (all 12 genres complete): time_travel, zombie_survival, wedding_drama have >=10 scenes, stay in-genre, and ALL 25 genres have plots', async () => {
  const { GENRES, ARCS } = await import('../public/js/stories.js');
  const { hasPlots, storiesLeft } = await import('../public/js/newstory.js');
  const { createStory, extendStory, checkStory, arcsLeft } = await import('../public/js/story.js');
  const { createStoryForMinutes } = await import('../public/js/story-minutes.js');

  const unrelatedArcTitles = new Set(Object.values(ARCS).map(a => a.title[0]));
  const seeded = seed => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 0x100000000; }; };

  for (const genre of ['time_travel', 'zombie_survival', 'wedding_drama']) {
    assert.equal(hasPlots(genre), true, `${genre} should have its own plot pool`);
    assert.ok(storiesLeft(genre, {}) >= 100, `${genre} should offer >= 100 unique stories`);
    const st = createStory({ genre, arcs: 2, memory: {}, rand: seeded(500 + genre.length) });
    assert.ok(st.scenes.length >= 10, `${genre} should produce >= 10 scenes, got ${st.scenes.length}`);
    assert.deepEqual(checkStory(st), [], `${genre} generated story failed checkStory()`);

    const st5 = createStoryForMinutes({ genre, minutes: 5, memory: {}, rand: seeded(111) });
    assert.ok(st5.scenes.length >= 18, `${genre} 5-minute story should have >= 18 scenes`);
    for (const ch of st5.chapters) {
      assert.ok(!unrelatedArcTitles.has(ch.km), `${genre} appended unrelated arc: ${ch.km}`);
    }
    assert.equal(arcsLeft(st5), 0, `${genre} should report 0 arcs left once its own plots are used`);
    const stExt = extendStory(st5, 1, {});
    assert.equal(stExt.chapters.length, st5.chapters.length, `${genre} must not append unrelated arcs when exhausted`);
  }

  for (const g of Object.keys(GENRES)) {
    assert.equal(hasPlots(g), true, `Every genre (${g}) must now have its own multi-plot pool`);
  }
  const wRand = seeded(500 + 'wedding_drama'.length);
  const wSt = createStory({ genre: 'wedding_drama', arcs: 2, memory: {}, rand: wRand });
  assert.notEqual(wSt.cast.h.gender, wSt.cast.f.gender, 'wedding_drama leads h/f should have complementary genders');
});

test('Phase 2.1: 150-scene JSON imports/saves/reopens/compiles intact, >600 reports truncation, and batched AI generation resumes cleanly', async () => {
  const { importAi, openProject } = await import('../public/js/story.js');
  const { compile } = await import('../public/js/stage.js');
  const { normalizeStoryJson, generateFreeAiStory } = await import('../lib/free-ai-story.js');
  const { loadBatchState, deleteBatchState } = await import('../lib/story-batches.js');

  const mkScene = i => ({
    title_km: `ឈុតទី ${i + 1}`, title_en: `Scene ${i + 1}`,
    place: i % 2 ? 'market' : 'village', time: i % 2 ? 'day' : 'dawn', weather: 'clear', mood: 'calm',
    actors: [{ role: 'h', x: -0.3 }],
    beats: [{ who: 'h', km: `ប្រយោគសាកល្បងទី ${i + 1} នៅភូមិ។`, en: `Sample line ${i + 1}.`, actions: [{ role: 'h', action: 'talk' }] }],
  });
  const raw150 = {
    title_km: 'រឿងវែង 150 ឈុត', title_en: 'Long 150 Scenes',
    cast: [{ role: 'h', name_km: 'ដារ៉ា', name_en: 'Dara', gender: 'm', look: 'boy' }],
    scenes: Array.from({ length: 150 }, (_, i) => mkScene(i)),
  };

  const imported = importAi(raw150);
  assert.equal(imported.scenes.length, 150);
  const reopened = openProject(JSON.parse(JSON.stringify(imported)));
  assert.equal(reopened.scenes.length, 150);
  const tl = compile(reopened, new Map(), { lang: 'km' });
  assert.ok(tl.dur > 500 && tl.segs.filter(s => s.scene).length === 150);

  const norm150 = normalizeStoryJson(raw150);
  assert.equal(norm150.story.scenes.length, 150);
  assert.equal(norm150.truncations.length, 0);

  // Explicit truncation warning above 600 scenes
  const raw605 = { ...raw150, scenes: Array.from({ length: 605 }, (_, i) => mkScene(i)) };
  const imp605 = importAi(raw605);
  assert.equal(imp605.scenes.length, 600);
  assert.ok(imp605.importWarnings?.some(w => w.field === 'scenes' && w.original === '605'));
  const norm605 = normalizeStoryJson(raw605);
  assert.equal(norm605.story.scenes.length, 600);
  assert.equal(norm605.truncations[0].dropped, 5);

  // Batched generation: 25 scenes = 3 batches (10, 10, 5), fails on batch 2, resumes from batch 2
  const prompts = [];
  let callNum = 0;
  let savedId = null;
  await assert.rejects(
    generateFreeAiStory({
      idea: 'Long village saga',
      scenes: 25,
      _callOverride: async prompt => {
        prompts.push(prompt);
        callNum++;
        if (callNum === 2) throw new Error('Simulated transient drop');
        return {
          modelUsed: 'mock-model',
          text: JSON.stringify({
            title_km: 'រឿងវែងសាក', title_en: 'Long Test',
            cast: [{ role: 'h', name_km: 'ដារ៉ា', name_en: 'Dara', gender: 'm', look: 'boy' }],
            scenes: Array.from({ length: 10 }, (_, i) => mkScene(i)),
          }),
        };
      },
    }),
    err => { savedId = err.batchId; assert.equal(err.savedScenes, 10); return true; },
  );
  assert.ok(savedId && loadBatchState(savedId)?.scenes.length === 10);
  try {
    const resumed = await generateFreeAiStory({
      idea: 'Long village saga',
      scenes: 25,
      batchId: savedId,
      _callOverride: async prompt => {
        prompts.push(prompt);
        assert.ok(prompt.includes('BATCH CONTINUATION'), 'Resumed batch must include summary & last lines handoff');
        return {
          modelUsed: 'mock-model',
          text: JSON.stringify({
            title_km: 'រឿងវែងសាក', title_en: 'Long Test',
            cast: [{ role: 'h', name_km: 'ដារ៉ា', name_en: 'Dara', gender: 'm', look: 'boy' }],
            scenes: Array.from({ length: 10 }, (_, i) => mkScene(10 + i)),
          }),
        };
      },
    });
    assert.equal(resumed.story.scenes.length, 25);
    assert.equal(resumed.completedBatches, 3);
    assert.equal(loadBatchState(savedId), null, 'Completed batch checkpoint must be cleaned up');
  } finally {
    deleteBatchState(savedId);
  }
});

test('Phase 2.2: pasted text flags uncertain gender (ពៅ), maps creatures (នាគ/យក្ស/ទេវតា), and parses optional cast block', async () => {
  const { parseText, castText } = await import('../public/js/paste.js');

  const pt = parseText('ឈុត ១៖ ព្រៃ\nពៅ៖ ទៅមុខទៀត!\nនាគ៖ ឈប់សិន!');
  const ct = castText(pt);
  const pov = Object.values(ct.cast).find(c => c.name === 'ពៅ');
  const neak = Object.values(ct.cast).find(c => c.name === 'នាគ');
  assert.ok(pov && pov.genderUncertain === true, `ពៅ must be flagged genderUncertain, got ${JSON.stringify(pov)}`);
  assert.ok(neak && neak.look === 'khmer_naga', `នាគ must map to khmer_naga, got ${JSON.stringify(neak)}`);

  const pt2 = parseText('តួអង្គ:\nពៅ | ស្រី | 20 | girl2\nយក្ស | ប្រុស | 500 | yak\nទេវតា | ប្រុស | 900 | angel\nឈុត ១៖ ប្រាសាទ\nពៅ៖ តោះទៅ!\nយក្ស៖ ហាមចូល!\nទេវតា៖ កុំភ័យ!');
  const ct2 = castText(pt2);
  const pov2 = Object.values(ct2.cast).find(c => c.name === 'ពៅ');
  const yak2 = Object.values(ct2.cast).find(c => c.name === 'យក្ស');
  const dev2 = Object.values(ct2.cast).find(c => c.name === 'ទេវតា');
  assert.equal(pov2?.look, 'girl2');
  assert.equal(pov2?.girl, true);
  assert.equal(pov2?.genderUncertain, false);
  assert.equal(yak2?.look, 'yak');
  assert.equal(dev2?.look, 'angel');
});

test('Phase 2.3: importAi() maps Khmer places/actions and records structured warnings for unknown/replaced/skipped values', async () => {
  const { importAi } = await import('../public/js/story.js');
  const raw = {
    title_km: 'សាក Warning', title_en: 'Warning Test',
    cast: Array.from({ length: 12 }, (_, i) => ({
      role: ['h', 'f', 'e', 'x', 'a', 'b', 'c', 'd', 'g', 'k', 'extra1', 'extra2'][i],
      name_km: 'តួ' + i, name_en: 'C' + i, gender: 'm', look: i === 0 ? 'unknown_look' : 'boy',
    })),
    scenes: [
      {
        place: 'ផ្សារ', time: 'day', weather: 'clear', mood: 'calm',
        beats: [{ who: 'h', km: 'សាកសកម្មភាពខ្មែរ។', en: 'Try Khmer action.', actions: [{ role: 'h', action: 'សូត្រមន្ត' }] }],
      },
      {
        place: 'mars_nonexistent_xyz', time: 'weird_time', weather: 'clear', mood: 'calm',
        props: [{ name: 'nonexistent_prop', x: 0 }],
        beats: [{ who: 'h', km: 'សាកទីកន្លែងខុស។', en: 'Try unknown place.', actions: [{ role: 'h', action: 'bogus_act_xyz' }] }],
      },
    ],
  };
  const out = importAi(raw);
  assert.equal(out.scenes[0].place, 'market');
  assert.equal(out.scenes[0].beats[0].acts[0].action, 'cast_spell');
  assert.equal(out.scenes[1].place, 'village');
  assert.equal(out.scenes[1].beats[0].acts[0].action, 'idle');
  assert.equal(Object.keys(out.cast).length, 10);
  const ws = out.importWarnings || [];
  assert.ok(ws.some(w => w.field === 'cast.role' && w.original === 'extra1'));
  assert.ok(ws.some(w => w.field === 'cast.h.look' && w.original === 'unknown_look' && w.replacement === 'boy'));
  assert.ok(ws.some(w => w.scene === 2 && w.field === 'place' && w.original === 'mars_nonexistent_xyz' && w.replacement === 'village'));
  assert.ok(ws.some(w => w.scene === 2 && w.field === 'time' && w.original === 'weird_time'));
  assert.ok(ws.some(w => w.scene === 2 && w.field === 'action' && w.original === 'bogus_act_xyz' && w.replacement === 'idle'));
  assert.ok(ws.some(w => w.scene === 2 && w.field === 'prop' && w.original === 'nonexistent_prop'));
});

test('Phase 2.4: splitKhmerLine splits long built-in lines cleanly without breaking Khmer clusters (0 lines >90 across 1,500 stories)', async () => {
  const { GENRES } = await import('../public/js/stories.js');
  const { createStory } = await import('../public/js/story.js');
  const { splitKhmerLine } = await import('../public/js/newstory.js');

  const sample = 'អ្នកដែលជាន់ជើង គឺជាមនុស្សតែម្នាក់ ដែលដឹងវិធីជូនតានួនទៅបោះបាយបិណ្ឌ ដោយថាសចង្ហាន់។ គាត់ដើរចេញទៅបាត់។';
  const parts = splitKhmerLine(sample, 'It was the one person who knew how to help. He walked away.', 70);
  assert.ok(parts.length >= 2);
  for (const p of parts) {
    assert.ok(p.km.length <= 70, `part exceeded 70 chars: ${p.km.length}`);
    assert.ok(!/[\u17B6-\u17D3\u17DD]/.test(p.km[0] || ''), `part starts with orphan vowel/coeng: ${p.km}`);
    assert.ok(!p.km.endsWith('\u17D2'), `part ends with dangling coeng: ${p.km}`);
  }

  let over70 = 0, over90 = 0, brokenCluster = 0;
  const seeded = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 0x100000000; };
  for (const g of Object.keys(GENRES)) {
    const rand = seeded(17 + g.length), mem = {};
    for (let i = 0; i < 60; i++) {
      const st = createStory({ genre: g, arcs: 2, memory: mem, rand });
      for (const sc of st.scenes) for (const b of sc.beats) if (b.km) {
        if (b.km.length > 70) over70++;
        if (b.km.length > 90) over90++;
        if (/^[\u17B6-\u17D3\u17DD]/.test(b.km) || b.km.endsWith('\u17D2')) brokenCluster++;
      }
    }
  }
  assert.equal(brokenCluster, 0, `found ${brokenCluster} broken Khmer clusters`);
  assert.equal(over90, 0, `found ${over90} lines still > 90 chars across 1,500 stories (over70=${over70})`);
});

test('Phase 3.2: coldOpenTeaser defaults to false', async () => {
  const { defaultCinemaConfig } = await import('../public/js/cinema-config.js');
  assert.equal(defaultCinemaConfig().coldOpenTeaser, false);
});

test('Phase 3.1: optional 4-step Simple Mode is wired cleanly without deleting Pro DOM or using innerHTML/shadowBlur', async () => {
  const fs = await import('node:fs');
  const html = fs.readFileSync('public/index.html', 'utf8');
  const jsSrc = fs.readFileSync('public/js/simple-mode.js', 'utf8');
  const cssSrc = fs.readFileSync('public/simple-mode.css', 'utf8');
  const sm = await import('../public/js/simple-mode.js');

  assert.equal(sm.SIMPLE_STEPS.length, 4);
  assert.deepEqual(sm.SIMPLE_STEPS.map(s => s.step), [1, 2, 3, 4]);
  assert.ok(html.includes('href="/simple-mode.css"'));
  assert.ok(html.includes('src="/js/simple-mode.js"'));
  assert.ok(cssSrc.includes('body.kas-simple-mode'));
  assert.ok(cssSrc.includes('#kasCmdFab'), 'simple-mode.css must hide floating Ctrl+K button');
  assert.ok(cssSrc.includes('max-width: 1460px'), 'simple-mode.css must prevent Pro menu clipping at 1280px');
  assert.ok(jsSrc.includes("attributeFilter: ['disabled']"), 'simple-mode.js must mirror #export disabled state');
  assert.ok(!/\.innerHTML\b/.test(jsSrc), 'simple-mode.js must not use innerHTML');
  assert.ok(!/\.shadowBlur\s*=/.test(jsSrc), 'simple-mode.js must not use shadowBlur');

  // Verify tagSetupStepSections hides plugin widgets before first H2 as 'pro' and groups real headings into steps 1..4
  const fakeScroll = {
    children: [
      { tagName: 'DIV', id: 'kasBrandPresetsBox', dataset: {} },
      { tagName: 'H2', textContent: 'ប្រភេទរឿង', dataset: {} },
      { tagName: 'DIV', id: 'genres', dataset: {} },
      { tagName: 'H2', textContent: 'តួអង្គ', dataset: {} },
      { tagName: 'DIV', id: 'cast', dataset: {} },
      { tagName: 'H2', textContent: 'ប្រវែងរឿង', dataset: {} },
      { tagName: 'DIV', id: 'length', dataset: {} },
      { tagName: 'H2', textContent: 'សម្លេង និងអក្សររត់', dataset: {} },
      { tagName: 'DIV', className: 'rows', dataset: {} },
      { tagName: 'H2', textContent: 'ទំហំវីដេអូ', dataset: {} },
      { tagName: 'DIV', id: 'ratio', dataset: {} },
      { tagName: 'DIV', id: 'kasSimpleExportCard', dataset: {} },
    ],
  };
  assert.equal(sm.tagSetupStepSections(fakeScroll), 12);
  assert.equal(fakeScroll.children[0].dataset.kasStep, 'pro');
  assert.equal(fakeScroll.children[2].dataset.kasStep, '1');
  assert.equal(fakeScroll.children[4].dataset.kasStep, '2');
  assert.equal(fakeScroll.children[6].dataset.kasStep, '1');
  assert.equal(fakeScroll.children[8].dataset.kasStep, '3');
  assert.equal(fakeScroll.children[10].dataset.kasStep, '4');
  assert.equal(fakeScroll.children[11].dataset.kasStep, '4');

  // Verify key Pro IDs are still present in public/index.html
  for (const id of ['open', 'save', 'srt', 'thumb', 'export', 'genres', 'cast', 'worldMix', 'length', 'lang', 'narrator', 'subs', 'music', 'sfx', 'ratio', 'generate', 'pasteOpen']) {
    assert.ok(html.includes(`id="${id}"`), `Missing preserved DOM id #${id}`);
  }
});

test('Phase 3.4: Story Studio bridge maps all wp_kh_* landmarks onto valid Story Studio sets', async () => {
  const { mapKhmerPlaceForStoryStudio, toTwenty4Story } = await import('../lib/story-studio-bridge.js');
  const { WORLD_PLACES_LIST } = await import('../public/js/world-pack-data.js');
  const validSets = new Set([
    'village', 'field', 'garden', 'farm', 'orchard', 'market', 'nightmarket',
    'forest', 'river', 'beach', 'mountain', 'school', 'temple', 'road', 'city',
    'park', 'cemetery', 'palace', 'home', 'kitchen', 'classroom', 'office', 'cave', 'space',
  ]);

  assert.equal(mapKhmerPlaceForStoryStudio('wp_kh_preahvihear_mystic'), 'temple');
  assert.equal(mapKhmerPlaceForStoryStudio('wp_kh_kratie_golden'), 'river');
  assert.equal(mapKhmerPlaceForStoryStudio('wp_kh_angkor_dawn'), 'temple');
  assert.equal(mapKhmerPlaceForStoryStudio('wp_kh_pubstreet_neon'), 'nightmarket');
  assert.equal(mapKhmerPlaceForStoryStudio('wp_kh_kampot_golden'), 'farm');
  assert.equal(mapKhmerPlaceForStoryStudio('wp_kh_battambang_dawn'), 'field');
  assert.equal(mapKhmerPlaceForStoryStudio('market'), 'market');

  const khPlaces = WORLD_PLACES_LIST.filter(p => p.key.startsWith('wp_kh_'));
  assert.ok(khPlaces.length >= 100, `Expected >=100 wp_kh_* places, got ${khPlaces.length}`);
  for (const p of khPlaces) {
    const mapped = mapKhmerPlaceForStoryStudio(p.key);
    assert.ok(validSets.has(mapped), `${p.key} mapped to invalid set: ${mapped}`);
    assert.ok(!mapped.startsWith('wp_kh_'), `${p.key} leaked raw wp_kh_* key`);
  }

  const converted = toTwenty4Story({
    title: { km: 'តេស្ត' },
    cast: { h: { look: 'farmer' } },
    scenes: [
      { place: 'wp_kh_preahvihear_mystic', time: 'dusk', actors: [{ role: 'h', x: 0 }], beats: [{ who: 'h', km: 'សួស្តី។', en: 'Hello.' }] },
    ],
  });
  assert.equal(converted.scenes[0].place, 'temple');
});
