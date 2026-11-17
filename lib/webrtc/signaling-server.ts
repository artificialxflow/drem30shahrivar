import { Server as HTTPServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { parseAuthTokenFromCookieHeader } from '@/lib/auth/parseAuthTokenFromCookieHeader';
import { verifyJWT } from '@/lib/auth/jwtCore';

// Store active rooms and participants
const rooms = new Map<string, Set<string>>(); // roomId -> Set of socketIds
const participants = new Map<string, { roomId: string; userId: string; userName: string }>(); // socketId -> participant info

export function initializeSignalingServer(server: HTTPServer) {
  // Determine CORS origin based on environment
  const isDevelopment = process.env.NODE_ENV !== 'production';
  
  // Build allowed origins list - be more permissive in production
  const allowedOrigins: string[] = [];
  
  if (isDevelopment) {
    allowedOrigins.push('http://localhost:3000', 'http://127.0.0.1:3000');
  } else {
    // In production, add configured URL and common variations
    if (process.env.NEXT_PUBLIC_APP_URL) {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL.trim();
      allowedOrigins.push(appUrl);
      // Also add without trailing slash and with https
      if (appUrl.endsWith('/')) {
        allowedOrigins.push(appUrl.slice(0, -1));
      } else {
        allowedOrigins.push(appUrl + '/');
      }
      // Add http version if https
      if (appUrl.startsWith('https://')) {
        allowedOrigins.push(appUrl.replace('https://', 'http://'));
      }
    }
    // Always allow drem.ir in production
    allowedOrigins.push('https://drem.ir', 'http://drem.ir', 'https://www.drem.ir', 'http://www.drem.ir');
    // If no specific URL is set, allow all (fallback)
    if (allowedOrigins.length === 0) {
      allowedOrigins.push('*');
    }
  }

  const io = new SocketIOServer(server, {
    cors: {
      origin: (origin, callback) => {
        // Allow requests with no origin (like mobile apps or curl requests)
        if (!origin) {
          return callback(null, true);
        }
        
        // Check if wildcard is allowed
        if (allowedOrigins.includes('*')) {
          return callback(null, true);
        }
        
        // Exact match
        if (allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        
        // In development, allow any localhost origin
        if (isDevelopment && (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:'))) {
          return callback(null, true);
        }
        
        // In production, be more lenient - check if origin matches domain
        if (!isDevelopment) {
          const originUrl = new URL(origin);
          const originHost = originUrl.hostname;
          
          // Check if any allowed origin matches the hostname
          for (const allowed of allowedOrigins) {
            if (allowed === '*') continue;
            try {
              const allowedUrl = new URL(allowed);
              if (allowedUrl.hostname === originHost) {
                return callback(null, true);
              }
            } catch {
              // Ignore invalid URLs
            }
          }
        }
        
        callback(new Error('Not allowed by CORS'));
      },
      methods: ['GET', 'POST'],
      credentials: true,
    },
    path: '/api/webrtc/socket',
    allowEIO3: true, // Allow Engine.IO v3 clients
  });

  console.log('[Signaling] Server initialized on path: /api/webrtc/socket');
  console.log('[Signaling] CORS origins:', allowedOrigins);

  io.on('connection', (socket) => {
    console.log('[Signaling] Client connected:', socket.id);

    // Join room
    socket.on('join-room', ({ roomId, userId, userName }: { roomId: string; userId: string; userName: string }) => {
      console.log('[Signaling] Join room:', { socketId: socket.id, roomId, userId, userName });
      
      // Leave previous room if any
      const prevParticipant = participants.get(socket.id);
      if (prevParticipant) {
        leaveRoom(socket, prevParticipant.roomId);
      }

      // Join new room
      socket.join(roomId);
      
      if (!rooms.has(roomId)) {
        rooms.set(roomId, new Set());
      }
      rooms.get(roomId)!.add(socket.id);
      
      participants.set(socket.id, { roomId, userId, userName });

      // Notify others in the room
      const otherParticipants = Array.from(rooms.get(roomId) || [])
        .filter(id => id !== socket.id)
        .map(id => participants.get(id))
        .filter(Boolean);

      socket.emit('room-joined', {
        roomId,
        otherParticipants: otherParticipants,
      });

      // Notify others about new participant
      socket.to(roomId).emit('participant-joined', {
        socketId: socket.id,
        userId,
        userName,
      });
    });

    socket.on('join-exam-monitor', ({ examId, userId }: { examId: string; userId?: string }) => {
      void (async () => {
        if (!examId) return;
        const token = parseAuthTokenFromCookieHeader(socket.handshake.headers.cookie);
        const payload = token ? await verifyJWT(token) : null;
        if (!payload || payload.role !== 'admin') {
          socket.emit('exam-monitor-error', { error: 'دسترسی مانیتور فقط برای ادمین' });
          return;
        }
        socket.join(`exam-monitor:${examId}`);
        socket.emit('exam-monitor-joined', { examId, userId: userId || payload.userId });
      })();
    });

    // Handle WebRTC signaling
    socket.on('offer', ({ to, offer }: { to: string; offer: RTCSessionDescriptionInit }) => {
      console.log('[Signaling] Offer from', socket.id, 'to', to);
      socket.to(to).emit('offer', {
        from: socket.id,
        offer,
      });
    });

    socket.on('answer', ({ to, answer }: { to: string; answer: RTCSessionDescriptionInit }) => {
      console.log('[Signaling] Answer from', socket.id, 'to', to);
      socket.to(to).emit('answer', {
        from: socket.id,
        answer,
      });
    });

    socket.on('ice-candidate', ({ to, candidate }: { to: string; candidate: RTCIceCandidateInit }) => {
      socket.to(to).emit('ice-candidate', {
        from: socket.id,
        candidate,
      });
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log('[Signaling] Client disconnected:', socket.id);
      const participant = participants.get(socket.id);
      if (participant) {
        leaveRoom(socket, participant.roomId);
      }
      participants.delete(socket.id);
    });

    function leaveRoom(socket: Socket, roomId: string) {
      const room = rooms.get(roomId);
      if (room) {
        room.delete(socket.id);
        if (room.size === 0) {
          rooms.delete(roomId);
        } else {
          // Notify others about leaving participant
          socket.to(roomId).emit('participant-left', {
            socketId: socket.id,
          });
        }
      }
    }
  });

  return io;
}

