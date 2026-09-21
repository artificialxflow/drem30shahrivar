import { NextResponse } from 'next/server';
import { getServerRunning, getSocketIoServer } from '@/lib/webrtc/server-state';

/**
 * Health check endpoint for WebSocket server
 * This helps diagnose if the custom server is running
 */
export async function GET() {
  // Check if we're in a serverless environment
  const isServerless = process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.AZURE_FUNCTIONS_ENVIRONMENT;
  
  // Check if custom server should be running
  const hasCustomServer = !isServerless;
  
  // Check if server.ts is actually running by checking the shared state
  const isServerActuallyRunning = getServerRunning();
  const socketIoServer = getSocketIoServer();
  
  const response = {
    status: isServerActuallyRunning ? 'ok' : 'error',
    websocket: {
      available: isServerActuallyRunning,
      endpoint: '/api/webrtc/socket',
      note: isServerActuallyRunning
        ? 'Custom server (server.ts) is running and Socket.IO is initialized.'
        : hasCustomServer
        ? '⚠️ Custom server (server.ts) is NOT running! Use "npm start" instead of "next start".'
        : 'Serverless environment detected. WebSocket requires a custom server on a VPS/dedicated server.',
    },
    environment: {
      nodeEnv: process.env.NODE_ENV || 'not set',
      isServerless,
      hasCustomServer,
      isServerActuallyRunning,
      socketIoInitialized: !!socketIoServer,
      hostname: process.env.HOSTNAME || 'not set',
      port: process.env.PORT || 'not set',
    },
  };

  return NextResponse.json(response);
}

