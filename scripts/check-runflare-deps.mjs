/**
 * Guard rails برای بیلد Runflare (بدون postinstall سنگین).
 * Usage: npm run check:runflare-deps
 */
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

const deps = { ...pkg.dependencies, ...(pkg.devDependencies || {}) };
const forbidden = ['mediasoup', 'mediasoup-client'];

const errors = [];
for (const name of forbidden) {
  if (deps[name]) errors.push(`${name} must not be a dependency (Runflare postinstall break)`);
}

if (pkg.dependencies?.['ffmpeg-static']) {
  errors.push('ffmpeg-static must be in optionalDependencies only (GitHub download 504)');
}

if (errors.length) {
  console.error('check:runflare-deps FAILED:\n', errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}

console.log('check:runflare-deps OK');
