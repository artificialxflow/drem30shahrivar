/**
 * Shared state to track if the custom server (server.ts) is running
 * This allows API routes to check if Socket.IO server is actually initialized
 * Uses global object to ensure state is shared across module boundaries
 */

declare global {
  // eslint-disable-next-line no-var
  var __webrtcServerState: {
    isServerRunning: boolean;
    socketIoServer: any;
  } | undefined;
}

function getGlobalState() {
  if (typeof globalThis !== 'undefined') {
    if (!globalThis.__webrtcServerState) {
      globalThis.__webrtcServerState = {
        isServerRunning: false,
        socketIoServer: null,
      };
    }
    return globalThis.__webrtcServerState;
  }
  // Fallback for environments without globalThis
  if (typeof global !== 'undefined') {
    if (!(global as any).__webrtcServerState) {
      (global as any).__webrtcServerState = {
        isServerRunning: false,
        socketIoServer: null,
      };
    }
    return (global as any).__webrtcServerState;
  }
  // Last resort: module-level state (won't work across workers but better than nothing)
  if (!(globalThis as any).__webrtcServerState) {
    (globalThis as any).__webrtcServerState = {
      isServerRunning: false,
      socketIoServer: null,
    };
  }
  return (globalThis as any).__webrtcServerState;
}

export function setServerRunning(io: any) {
  const state = getGlobalState();
  state.isServerRunning = true;
  state.socketIoServer = io;
}

export function getServerRunning(): boolean {
  const state = getGlobalState();
  return state.isServerRunning;
}

export function getSocketIoServer(): any {
  const state = getGlobalState();
  return state.socketIoServer;
}
