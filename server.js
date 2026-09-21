// Node entrypoint for production deploy.
// Launches the TypeScript custom server via tsx CLI (avoids tsx/register export issues).
const { spawnSync } = require('child_process');
const path = require('path');

const script = path.join(__dirname, 'server.ts');
const result = spawnSync('npx', ['tsx', script], {
  stdio: 'inherit',
  env: { ...process.env, NODE_ENV: process.env.NODE_ENV || 'production' },
  cwd: __dirname,
});

process.exit(result.status ?? 1);
