// Admin-only CLI for Ed25519 keypair & Machine-ID license management.
// Keep %LOCALAPPDATA%\KhmerAnimatorStudio\admin-keys\ed25519-private.pem strictly private and backed up!
import {
  LICENSE_PLANS,
  PUBLIC_KEY_PATH,
  generateLicenseToken,
  getMachineId,
  getPrivateKeyPath,
  initLicenseKeyPair,
  listIssuedLicenses,
  verifyLicenseToken,
} from '../lib/licensing.js';

function parseArgs(argv) {
  const pos = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      const k = argv[i].slice(2);
      flags[k] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : 'true';
    } else {
      pos.push(argv[i]);
    }
  }
  return { cmd: pos[0] || '', flags };
}

const { cmd, flags } = parseArgs(process.argv.slice(2));

if (cmd === 'init-keys') {
  const res = initLicenseKeyPair({ force: flags.force === 'true' });
  console.log(JSON.stringify(res, null, 2));
} else if (cmd === 'machine-id') {
  console.log(getMachineId());
} else if (cmd === 'generate') {
  const res = generateLicenseToken({
    machineId: flags.mid || flags['machine-id'] || '',
    name: flags.name || '',
    plan: flags.plan || '1m',
    notes: flags.notes || '',
  });
  console.log(JSON.stringify(res, null, 2));
} else if (cmd === 'verify') {
  const res = verifyLicenseToken({
    token: flags.key || flags.token || '',
    expectedName: flags.name || null,
    expectedMachineId: flags.mid || null,
    checkClock: false,
  });
  console.log(JSON.stringify(res, null, 2));
  if (!res.ok) process.exit(1);
} else if (cmd === 'list') {
  console.log(JSON.stringify(listIssuedLicenses(), null, 2));
} else {
  console.log(`Usage:
  node scripts/license-admin.mjs init-keys
  node scripts/license-admin.mjs machine-id
  node scripts/license-admin.mjs generate --mid KAS-XXXX-XXXX-XXXX-XXXX --name "User Name" --plan <${Object.keys(LICENSE_PLANS).join('|')}>
  node scripts/license-admin.mjs verify --key KAS1... --name "User Name" --mid KAS-XXXX-XXXX-XXXX-XXXX
  node scripts/license-admin.mjs list
Private key path: ${getPrivateKeyPath()}
Public key path:  ${PUBLIC_KEY_PATH}`);
}
