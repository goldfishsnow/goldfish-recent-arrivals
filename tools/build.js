'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const src = path.join(ROOT, 'src/plugin.js');
execFileSync(process.execPath, ['--check', src], { stdio: 'inherit' });
const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gra-build-'));
const out = path.join(outDir, 'main.js');
fs.copyFileSync(src, out);
execFileSync(process.execPath, ['--check', out], { stdio: 'inherit' });
const hash = crypto.createHash('sha256').update(fs.readFileSync(out)).digest('hex');
console.log(JSON.stringify({ out, sha256: hash }, null, 2));
