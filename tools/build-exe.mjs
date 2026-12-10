// Build FOUNDRY_GOD.exe (Node Single Executable Application) — run: node tools/build-exe.mjs <official-node.exe> <postject-api.js>
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const root = path.resolve(import.meta.dirname, '..');
const [nodeExe, postjectApi] = process.argv.slice(2);
if (!nodeExe || !postjectApi) { console.error('usage: node tools/build-exe.mjs <node.exe> <postject/dist/api.js>'); process.exit(1); }
const out = path.join(root, 'dist'); fs.mkdirSync(out, { recursive: true });
const assets = {};
const walk = (dir) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
  const p = path.join(dir, e.name);
  if (e.isDirectory()) walk(p); else assets[path.relative(path.join(root, 'public'), p).split(path.sep).join('/')] = p;
} };
walk(path.join(root, 'public'));
const blob = path.join(out, 'sea-prep.blob');
const cfg = path.join(out, 'sea-config.json');
fs.writeFileSync(cfg, JSON.stringify({ main: path.join(root, 'server.js'), output: blob, disableExperimentalSEAWarning: true, useCodeCache: false, assets }, null, 1));
execFileSync(nodeExe, ['--experimental-sea-config', cfg], { stdio: 'inherit' });
const exe = path.join(out, 'FOUNDRY_GOD.exe');
fs.copyFileSync(nodeExe, exe);
const { inject } = createRequire(import.meta.url)(path.resolve(postjectApi));
await inject(exe, 'NODE_SEA_BLOB', fs.readFileSync(blob), { sentinelFuse: 'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2' });
fs.rmSync(blob); fs.rmSync(cfg);
console.log(`built ${exe} (${Object.keys(assets).length} assets, ${(fs.statSync(exe).size / 1048576).toFixed(1)} MB)`);
