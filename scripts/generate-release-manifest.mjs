// Generates unified latest.json + SHA256SUMS.txt covering Web and Python Desktop App.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 2) {
    if (argv[i].startsWith('--')) out[argv[i].slice(2)] = argv[i + 1] || '';
  }
  return out;
}

function sha256File(filePath) {
  return createHash('sha256').update(fs.readFileSync(filePath)).digest('hex').toLowerCase();
}

export function buildReleaseManifest({ version, repo, webArchive, pythonInstaller }) {
  const cleanVer = String(version || '').replace(/^v/i, '').trim();
  const baseUrl = `https://github.com/${repo}/releases/download/v${cleanVer}`;
  const checksums = [];

  const web = { docker_image: `ghcr.io/${repo.toLowerCase()}:v${cleanVer}` };
  if (webArchive && fs.existsSync(webArchive)) {
    const hash = sha256File(webArchive);
    const name = path.basename(webArchive);
    web.archive_url = `${baseUrl}/${name}`;
    web.sha256 = hash;
    checksums.push(`${hash}  ${name}`);
  }

  const pythonDesktop = { min_os: 'Windows 10 x64' };
  if (pythonInstaller && fs.existsSync(pythonInstaller)) {
    const hash = sha256File(pythonInstaller);
    const name = path.basename(pythonInstaller);
    pythonDesktop.installer_url = `${baseUrl}/${name}`;
    pythonDesktop.sha256 = hash;
    checksums.push(`${hash}  ${name}`);
  }

  return {
    manifest: {
      version: cleanVer,
      released_at: new Date().toISOString(),
      notes_url: `https://github.com/${repo}/releases/tag/v${cleanVer}`,
      web,
      desktop_python_windows: pythonDesktop,
    },
    checksums,
  };
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('generate-release-manifest.mjs')) {
  const args = parseArgs(process.argv.slice(2));
  const outDir = path.resolve(args['out-dir'] || '.');
  fs.mkdirSync(outDir, { recursive: true });
  const { manifest, checksums } = buildReleaseManifest({
    version: args.version,
    repo: args.repo,
    webArchive: args['web-archive'],
    pythonInstaller: args['python-installer'],
  });
  fs.writeFileSync(path.join(outDir, 'latest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(outDir, 'SHA256SUMS.txt'), checksums.join('\n') + (checksums.length ? '\n' : ''), 'utf8');
  console.log(`Generated ${path.join(outDir, 'latest.json')} and SHA256SUMS.txt`);
}
