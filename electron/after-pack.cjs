const fs = require('node:fs');
const path = require('node:path');

exports.default = async function afterPack(context) {
  const root = context.packager.projectDir;
  const resources = path.join(context.appOutDir, 'resources');
  const pkgSrc = path.join(root, 'package.json');
  const appPkg = path.join(resources, 'app', 'package.json');
  const srvPkg = path.join(resources, 'app-server', 'package.json');

  if (!fs.existsSync(appPkg) && fs.existsSync(path.dirname(appPkg))) {
    const raw = JSON.parse(fs.readFileSync(pkgSrc, 'utf8'));
    delete raw.build;
    delete raw.devDependencies;
    fs.writeFileSync(appPkg, JSON.stringify(raw, null, 2));
  }
  if (!fs.existsSync(srvPkg) && fs.existsSync(path.dirname(srvPkg))) {
    const raw = JSON.parse(fs.readFileSync(pkgSrc, 'utf8'));
    delete raw.build;
    delete raw.devDependencies;
    fs.writeFileSync(srvPkg, JSON.stringify(raw, null, 2));
  }

  // Copy required runtime node_modules for server.js (electron-builder skips node_modules in extraResources)
  const runtimeDeps = ['@anthropic-ai', '@fontsource', 'mp4-muxer'];
  const dstMods = path.join(resources, 'app-server', 'node_modules');
  for (const dep of runtimeDeps) {
    const src = path.join(root, 'node_modules', dep);
    const dst = path.join(dstMods, dep);
    if (fs.existsSync(src) && !fs.existsSync(dst)) {
      fs.cpSync(src, dst, { recursive: true });
    }
  }
};
