const { execFileSync } = require('node:child_process');
const { readFileSync, writeFileSync } = require('node:fs');
const path = require('node:path');

const { version } = JSON.parse(readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
let sha;
try {
  sha = execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], {
    cwd: __dirname, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
} catch (error) {
  if (error.code !== 'ENOENT' && error.status !== 128) throw error;
  sha = (process.env.GIT_SHA || process.env.VITE_GIT_COMMIT || '').slice(0, 7);
}
if (!/^[a-f0-9]{7}$/i.test(sha)) throw new Error('El build requiere un SHA Git válido o GIT_SHA/VITE_GIT_COMMIT.');
const fecha = new Date().toISOString();
writeFileSync(path.join(__dirname, 'public/version.json'), `${JSON.stringify({ version, sha, fecha, commit: sha, builtAt: fecha }, null, 2)}\n`);
