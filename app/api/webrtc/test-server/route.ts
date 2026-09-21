import { NextResponse } from 'next/server';
import { getServerRunning } from '@/lib/webrtc/server-state';

/**
 * Simple test endpoint to check if server.ts is running
 * This bypasses any Next.js caching issues
 */
export async function GET() {
  const isRunning = getServerRunning();
  const globalState = typeof globalThis !== 'undefined' 
    ? (globalThis as any).__webrtcServerState 
    : null;
  
  return NextResponse.json({
    timestamp: new Date().toISOString(),
    serverRunning: isRunning,
    globalStateExists: !!globalState,
    globalStateValue: globalState ? {
      isServerRunning: globalState.isServerRunning,
      hasSocketIo: !!globalState.socketIoServer,
    } : null,
    nodeEnv: process.env.NODE_ENV,
    processId: process.pid,
    message: isRunning 
      ? '✅ server.ts is running!' 
      : '❌ server.ts is NOT running. Check Runflare logs for npm start errors.',
  });
}
