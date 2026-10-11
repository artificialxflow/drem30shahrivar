import { createServer } from 'http';
import { parse } from 'url';
import next from 'next';
import { initializeSignalingServer } from './lib/webrtc/signaling-server';
import { setServerRunning } from './lib/webrtc/server-state';
import { logProductionEnvWarnings } from './lib/env/productionWarnings';

logProductionEnvWarnings();

// Critical: Log immediately to verify server.ts is being executed
console.log('[Server] ========================================');
console.log('[Server] server.ts is starting...');
console.log('[Server] NODE_ENV:', process.env.NODE_ENV);
console.log('[Server] HOSTNAME:', process.env.HOSTNAME);
console.log('[Server] PORT:', process.env.PORT);
console.log('[Server] ========================================');
console.log('[Debug][H1-H2-H4] server startup env snapshot', {
  nodeEnv: process.env.NODE_ENV || null,
  hostname: process.env.HOSTNAME || null,
  port: process.env.PORT || null,
  pid: process.pid,
});

const dev = process.env.NODE_ENV !== 'production';
const hostname = process.env.HOSTNAME || 'localhost';
const port = parseInt(process.env.PORT || '3000', 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  console.log('[Server] Next.js app prepared successfully');
  console.log('[Debug][H1-H4] next app prepared', { dev, hostname, port });
  const server = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url!, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('Error occurred handling', req.url, err);
      res.statusCode = 500;
      res.end('internal server error');
    }
  });

  console.log('[Server] HTTP server created');

  // Initialize Socket.IO signaling server
  try {
    const io = initializeSignalingServer(server);
    setServerRunning(io);
    console.log('[Server] ========================================');
    console.log('[Server] ✅ Signaling server initialized successfully');
    console.log('[Server] Socket.IO server is ready');
    console.log('[Server] ========================================');
  } catch (error) {
    console.error('[Server] ❌ Failed to initialize signaling server:', error);
    console.error('[Server] Error details:', error instanceof Error ? error.stack : String(error));
    console.error('[Debug][H5] signaling init failed', {
      errorMessage: error instanceof Error ? error.message : String(error),
    });
  }

  server
    .once('error', (err) => {
      console.error('[Server] Server error:', err);
      process.exit(1);
    })
    .listen(port, () => {
      console.log('[Server] ========================================');
      console.log(`[Server] ✅ Server is listening on http://${hostname}:${port}`);
      console.log(`[Server] ✅ WebSocket endpoint: http://${hostname}:${port}/api/webrtc/socket`);
      console.log('[Server] ========================================');
      console.log(`> Ready on http://${hostname}:${port}`);
      console.log('[Debug][H1-H4] server listen success', { hostname, port });
    });
}).catch((error) => {
  console.error('[Server] ❌ Failed to prepare Next.js app:', error);
  console.error('[Server] Error details:', error instanceof Error ? error.stack : String(error));
  console.error('[Debug][H1] next app prepare failed', {
    errorMessage: error instanceof Error ? error.message : String(error),
  });
  process.exit(1);
});

