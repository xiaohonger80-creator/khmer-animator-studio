// Release Publisher Helper (#93): builds SHA256SUMS.txt for installer_out/ artifacts and checks release readiness.
// Never reads or prints secrets, API keys, or private PEM keys.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'installer_out');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex').toUpperCase();
}

export function buildInstallerChecksums(dir = OUT_DIR) {
  if (!fs.existsSync(dir)) return { ok: false, files: [], error: `Directory not found: ${dir}` };
  const files = fs.readdirSync(dir)
    .filter(f => /\.(exe|zip|msi)$/i.test(f) && !/\.part$/i.test(f))
    .sort();
  if (!files.length) return { ok: false, files: [], error: 'No release installers found in installer_out/' };
  const lines = files.map(name => `${sha256File(path.join(dir, name))}  ${name}`);
  const sumPath = path.join(dir, 'SHA256SUMS.txt');
  fs.writeFileSync(sumPath, lines.join('\n') + '\n', 'utf8');
  return { ok: true, version: pkg.version, files, sumPath, lines };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const res = buildInstallerChecksums();
  if (!res.ok) {
    console.error('[release-helper]', res.error);
    process.exit(1);
  }
  console.log(`Generated ${res.sumPath} for v${res.version}:`);
  for (const ln of res.lines) console.log('  ' + ln);
  console.log(`\nNext command (requires gh CLI login):`);
  console.log(`  gh release create v${res.version} installer_out/Khmer-animator-studio.exe installer_out/SHA256SUMS.txt --title "Khmer Animator AI Studio v${res.version}" --generate-notes`);
}
