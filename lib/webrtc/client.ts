import Peer from 'simple-peer';
import { io, Socket } from 'socket.io-client';

export interface WebRTCPeer {
  peer: Peer.Instance;
  socketId: string;
  userId: string;
  userName: string;
  stream?: MediaStream;
}

interface ParticipantInfo {
  socketId: string;
  userId: string;
  userName: string;
}

interface SimplePeerSignalData {
  type?: string;
  candidate?: string | RTCIceCandidateInit;
  sdp?: string;
  sdpMLineIndex?: number | null;
  sdpMid?: string | null;
}

interface SimplePeerInstance extends Peer.Instance {
  _pc?: RTCPeerConnection;
}

export class WebRTCClient {
  private socket: Socket | null = null;
  private peers = new Map<string, WebRTCPeer>();
  private localStream: MediaStream | null = null;
  private screenStream: MediaStream | null = null;
  private roomId: string = '';
  private userId: string = '';
  private userName: string = '';
  private isScreenSharing: boolean = false;
  private connectionTimeout: NodeJS.Timeout | null = null; // Store timeout for cleanup
  private connectionReject: ((error: Error) => void) | null = null; // Store reject function for cleanup
  private isDisconnecting: boolean = false; // Track if disconnect was called

  // STUN servers
  private readonly stunServers = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ];

  constructor() {}

  async connect(roomId: string, userId: string, userName: string): Promise<void> {
    this.roomId = roomId;
    this.userId = userId;
    this.userName = userName;

    // Connect to signaling server
    // در production، از window.location.origin استفاده می‌کنیم
    // socket.io خودش wss را برای HTTPS اضافه می‌کند
    let signalingUrl: string;
    const configuredSignalingUrl = process.env.NEXT_PUBLIC_SIGNALING_URL || '';
    if (typeof window !== 'undefined') {
      // در client-side، از window.location.origin استفاده می‌کنیم
      signalingUrl = configuredSignalingUrl || window.location.origin;
      const isLocalhostConfig = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(configuredSignalingUrl);
      if (process.env.NODE_ENV === 'production' && isLocalhostConfig) {
        signalingUrl = window.location.origin;
        console.warn('[WebRTC] NEXT_PUBLIC_SIGNALING_URL points to localhost in production. Falling back to window.location.origin:', signalingUrl);
      }
      console.log('[Debug][H6] resolved signaling url in browser', {
        configuredSignalingUrl: configuredSignalingUrl || null,
        resolvedSignalingUrl: signalingUrl,
        nodeEnv: process.env.NODE_ENV || null,
        windowOrigin: window.location.origin,
        isLocalhostConfig,
      });
    } else {
      // در server-side (که نباید اتفاق بیفتد)
      signalingUrl = configuredSignalingUrl || 'http://localhost:3000';
    }
    
    console.log('[WebRTC] Connecting to signaling server:', signalingUrl);
    console.log('[WebRTC] Socket path: /api/webrtc/socket');
    
    // Check server health before connecting (optional, non-blocking)
    if (typeof window !== 'undefined') {
      fetch(`${signalingUrl}/api/webrtc/health`)
        .then(res => res.json())
        .then(health => {
          console.log('[WebRTC] Server health check:', health);
          if (!health.websocket?.available || !health.environment?.isServerActuallyRunning) {
            const note = health.websocket?.note || 'WebSocket server is not available';
            console.error('[WebRTC] ❌ WebSocket server is NOT running:', note);
            console.error('[WebRTC] 🔧 Solution: Ensure Runflare is using "npm start" (not "next start") to run server.ts');
          }
        })
        .catch((err) => {
          // Health check failed, but continue with connection attempt
          console.warn('[WebRTC] ⚠️ Could not check server health');
        });
    }
    
    const isProductionBrowser = typeof window !== 'undefined' && process.env.NODE_ENV === 'production';
    const socketTransports: Array<'polling' | 'websocket'> = isProductionBrowser ? ['polling'] : ['websocket', 'polling'];

    this.socket = io(signalingUrl, {
      path: '/api/webrtc/socket',
      transports: socketTransports,
      upgrade: !isProductionBrowser,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
      forceNew: false,
      withCredentials: true,
      autoConnect: true,
    });

    if (this.socket) {
      console.log('[Debug][H7-H8-H9] socket created with transport config', {
        url: signalingUrl,
        path: '/api/webrtc/socket',
        transports: socketTransports,
        upgrade: !isProductionBrowser,
      });
      this.socket.on('connect', () => {
        const transportName = (this.socket as unknown as { io?: { engine?: { transport?: { name?: string } } } })?.io?.engine?.transport?.name || 'unknown';
        console.log('[Debug][H7-H9] socket connected transport', { transportName });
      });
    }

    // Reset disconnect flag
    this.isDisconnecting = false;
    
    return new Promise((resolve, reject) => {
      if (!this.socket) {
        const error = new Error('Socket initialization failed');
        console.error('[WebRTC]', error);
        reject(error);
        return;
      }

      // Store reject function for cleanup
      this.connectionReject = reject;

      let roomJoined = false; // Track if room-joined was received
      let socketConnected = false; // Track if socket connected
      let timeoutFired = false; // Track if timeout already fired to prevent double rejection
      let resolved = false; // Track if promise was resolved

      // Timeout برای connection - check both socket connection AND room-joined
      this.connectionTimeout = setTimeout(() => {
        // Check if disconnected
        if (this.isDisconnecting) {
          return; // Don't fire timeout if disconnecting
        }
        
        // Check actual socket state, not just the flag
        const actuallyConnected = this.socket?.connected || false;
        
        if ((!socketConnected || !actuallyConnected) || !roomJoined) {
          if (timeoutFired || resolved) return; // Prevent double timeout or timeout after resolve
          timeoutFired = true;
          
          const error = new Error(
            `Connection timeout: Could not ${!socketConnected || !actuallyConnected ? 'connect to' : 'join room on'} signaling server at ${signalingUrl}/api/webrtc/socket. ` +
            `Socket connected: ${socketConnected}/${actuallyConnected}, Room joined: ${roomJoined}. ` +
            `Please check if the server is running and emitting 'room-joined' event.`
          );
          console.error('[WebRTC] ❌', error);
          console.error('[WebRTC] Make sure the server is running and the path is correct');
          this.socket?.disconnect();
          reject(error);
        }
      }, 20000); // 20 seconds timeout

      this.socket.on('connect', () => {
        // Check if disconnected
        if (this.isDisconnecting) {
          return; // Don't process connect if disconnecting
        }
        
        console.log('[WebRTC] ✅ Connected to signaling server, socket ID:', this.socket?.id);
        socketConnected = true;
        // Don't clear timeout here - wait for room-joined
        this.socket!.emit('join-room', { roomId, userId, userName });
      });

      this.socket.on('room-joined', ({ otherParticipants }: { otherParticipants: ParticipantInfo[] }) => {
        // Check if disconnected
        if (this.isDisconnecting) {
          return; // Don't process room-joined if disconnecting
        }
        
        console.log('[WebRTC] ✅ Room joined, other participants:', otherParticipants);
        
        if (timeoutFired || resolved) {
          // Timeout already fired or already resolved, don't resolve again
          console.warn('[WebRTC] ⚠️ room-joined received but timeout already fired or already resolved');
          return;
        }
        
        resolved = true; // Mark as resolved
        roomJoined = true; // Mark room as joined
        if (this.connectionTimeout) {
          clearTimeout(this.connectionTimeout); // Now clear the timeout
          this.connectionTimeout = null;
        }
        this.connectionReject = null; // Clear reject function
        
        // Create peer connections for existing participants
        otherParticipants.forEach((participant: ParticipantInfo) => {
          this.createPeer(participant.socketId, participant.userId, participant.userName, false);
        });

        resolve();
      });

      this.socket.on('participant-joined', ({ socketId, userId, userName }: { socketId: string; userId: string; userName: string }) => {
        console.log('[WebRTC] Participant joined:', { socketId, userId, userName });
        this.createPeer(socketId, userId, userName, true);
      });

      this.socket.on('participant-left', ({ socketId }: { socketId: string }) => {
        console.log('[WebRTC] Participant left:', socketId);
        this.removePeer(socketId);
      });

      this.socket.on('offer', ({ from, offer }: { from: string; offer: RTCSessionDescriptionInit }) => {
        const peerData = this.peers.get(from);
        if (peerData && peerData.peer) {
          peerData.peer.signal(offer);
        }
      });

      this.socket.on('answer', ({ from, answer }: { from: string; answer: RTCSessionDescriptionInit }) => {
        const peerData = this.peers.get(from);
        if (peerData && peerData.peer) {
          peerData.peer.signal(answer);
        }
      });

      this.socket.on('ice-candidate', ({ from, candidate }: { from: string; candidate: SimplePeerSignalData }) => {
        const peerData = this.peers.get(from);
        if (peerData && peerData.peer && candidate) {
          // Simple Peer expects the candidate in the format it emits
          // Pass the candidate directly as Simple Peer handles the conversion
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          peerData.peer.signal(candidate as any);
        }
      });

      this.socket.on('connect_error', (error: Error & { type?: string; description?: unknown; context?: unknown }) => {
        const transportName = (this.socket as unknown as { io?: { engine?: { transport?: { name?: string } } } })?.io?.engine?.transport?.name || 'unknown';
        const rawDescription = error?.description;
        const errorDescription = rawDescription && typeof rawDescription === 'object'
          ? {
              type: (rawDescription as { type?: string }).type || 'unknown-event',
              targetUrl: ((rawDescription as { target?: { url?: string } | null }).target)?.url || null,
              readyState: ((rawDescription as { target?: { readyState?: number } | null }).target)?.readyState ?? null,
            }
          : rawDescription || null;
        console.error('[Debug][H7-H8-H9] socket connect_error details', {
          transportName,
          errorMessage: error?.message || 'unknown',
          errorType: error?.type || 'unknown',
          errorDescription,
        });
        console.error('[WebRTC] ❌ Connection error:', error);
        console.error('[WebRTC] Error details:', {
          message: error?.message || 'Unknown error',
          type: error?.type || 'unknown',
          description: error?.description || 'No description',
          context: error?.context || 'No context',
        });
        console.error('[WebRTC] 🔍 Troubleshooting:');
        console.error('[WebRTC]   1. Check if server.ts is running: npm start or npm run dev');
        console.error('[WebRTC]   2. Verify WebSocket endpoint is accessible:', `${signalingUrl}/api/webrtc/socket`);
        console.error('[WebRTC]   3. Check server health:', `${signalingUrl}/api/webrtc/health`);
        console.error('[WebRTC]   4. Ensure reverse proxy (nginx) is configured for WebSocket upgrade');
        if (this.connectionTimeout) {
          clearTimeout(this.connectionTimeout);
          this.connectionTimeout = null;
        }
        
        // پیام خطای واضح‌تر با راهنمایی
        const errorMessage = error?.message || 'websocket error';
        const detailedError = new Error(
          `${errorMessage}. Server may not be running. ` +
          `Check: ${signalingUrl}/api/webrtc/health and ensure server.ts is started.`
        );
        reject(detailedError);
      });

      this.socket.on('disconnect', (reason) => {
        console.log('[WebRTC] Disconnected from signaling server, reason:', reason);
        if (reason === 'io server disconnect') {
          // Server disconnected the client, try to reconnect
          console.log('[WebRTC] Server disconnected, will try to reconnect...');
        }
      });

      this.socket.on('reconnect', (attemptNumber) => {
        console.log('[WebRTC] ✅ Reconnected to signaling server after', attemptNumber, 'attempts');
        if (this.socket) {
          this.socket.emit('join-room', { roomId, userId, userName });
        }
      });

      this.socket.on('reconnect_error', (error) => {
        console.error('[WebRTC] ❌ Reconnection error:', error);
      });

      this.socket.on('reconnect_failed', () => {
        console.error('[WebRTC] ❌ Reconnection failed after all attempts');
      });
    });
  }

  async getLocalStream(video: boolean = true, audio: boolean = true): Promise<MediaStream> {
    if (this.localStream) {
      return this.localStream;
    }

    const constraints = {
      video: video ? { width: { ideal: 1280 }, height: { ideal: 720 } } : false,
      audio: audio ? { echoCancellation: true, noiseSuppression: true, autoGainControl: true } : false,
    };

    let lastError: Error | null = null;
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia(constraints);
    } catch (err: unknown) {
      const e = err as Error;
      lastError = e;
      if (e.name === 'NotFoundError' && video && audio) {
        try {
          this.localStream = await navigator.mediaDevices.getUserMedia({ video: false, audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
        } catch (audioErr) {
          try {
            this.localStream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
          } catch (videoErr) {
            throw lastError;
          }
        }
      } else {
        throw err;
      }
    }

    // Update all peers with new stream
    this.peers.forEach((peerData) => {
      if (peerData.peer && this.localStream) {
        this.localStream.getTracks().forEach((track) => {
          const pc = (peerData.peer as SimplePeerInstance)._pc as RTCPeerConnection | undefined;
          const sender = pc?.getSenders().find((s: RTCRtpSender) => 
            s.track && s.track.kind === track.kind
          );
          if (sender) {
            sender.replaceTrack(track);
          }
        });
      }
    });

    return this.localStream;
  }

  async startScreenShare(): Promise<MediaStream> {
    if (this.screenStream) {
      return this.screenStream;
    }

    this.screenStream = await navigator.mediaDevices.getDisplayMedia({
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: true,
    });

    this.isScreenSharing = true;

    // Replace video track in all peers
    const videoTrack = this.screenStream.getVideoTracks()[0];
    if (videoTrack) {
      this.peers.forEach((peerData) => {
        if (peerData.peer) {
          const pc = (peerData.peer as SimplePeerInstance)._pc as RTCPeerConnection | undefined;
          const sender = pc?.getSenders().find((s: RTCRtpSender) => 
            s.track && s.track.kind === 'video'
          );
          if (sender && videoTrack) {
            sender.replaceTrack(videoTrack);
            this.applyVideoSenderLimits(peerData.peer);
          }
        }
      });
    }

    // Handle screen share stop
    videoTrack?.addEventListener('ended', () => {
      this.stopScreenShare();
    });

    return this.screenStream;
  }

  stopScreenShare(): void {
    if (this.screenStream) {
      this.screenStream.getTracks().forEach(track => track.stop());
      this.screenStream = null;
      this.isScreenSharing = false;

      // Restore local video track
      if (this.localStream) {
        const videoTrack = this.localStream.getVideoTracks()[0];
        if (videoTrack) {
          this.peers.forEach((peerData) => {
            if (peerData.peer) {
              const pc = (peerData.peer as SimplePeerInstance)._pc as RTCPeerConnection | undefined;
              const sender = pc?.getSenders().find((s: RTCRtpSender) => 
                s.track && s.track.kind === 'video'
              );
              if (sender && videoTrack) {
                sender.replaceTrack(videoTrack);
                this.applyVideoSenderLimits(peerData.peer);
              }
            }
          });
        }
      }
    }
  }

  setAudioEnabled(enabled: boolean): void {
    if (this.localStream) {
      this.localStream.getAudioTracks().forEach(track => {
        track.enabled = enabled;
      });
    }
  }

  setVideoEnabled(enabled: boolean): void {
    if (this.localStream) {
      this.localStream.getVideoTracks().forEach(track => {
        track.enabled = enabled;
      });
    }
  }

  private applyVideoSenderLimits(peer: Peer.Instance): void {
    const pc = (peer as SimplePeerInstance)._pc as RTCPeerConnection | undefined;
    if (!pc) return;

    pc.getSenders().forEach((sender) => {
      if (sender.track?.kind !== 'video') return;
      const params = sender.getParameters();
      if (!params.encodings || params.encodings.length === 0) {
        params.encodings = [{}];
      }
      params.encodings[0].maxBitrate = 1200000;
      params.encodings[0].maxFramerate = 20;
      sender.setParameters(params).catch((error) => {
        console.warn('[WebRTC] Could not apply video sender limits:', error);
      });
    });
  }

  private createPeer(socketId: string, userId: string, userName: string, initiator: boolean): void {
    if (this.peers.has(socketId)) {
      return;
    }

    const peer = new Peer({
      initiator,
      trickle: true,
      config: {
        iceServers: this.stunServers,
      },
      stream: this.localStream || undefined,
    });

    peer.on('signal', (data) => {
      if (!this.socket) return;

      if (data.type === 'offer') {
        this.socket.emit('offer', { to: socketId, offer: data });
      } else if (data.type === 'answer') {
        this.socket.emit('answer', { to: socketId, answer: data });
      } else if ((data as SimplePeerSignalData).candidate) {
        this.socket.emit('ice-candidate', { to: socketId, candidate: data as SimplePeerSignalData });
      }
    });

    peer.on('connect', () => {
      this.applyVideoSenderLimits(peer);
    });

    peer.on('stream', (stream) => {
      console.log('[WebRTC] Received stream from', socketId);
      const peerData = this.peers.get(socketId);
      if (peerData) {
        peerData.stream = stream;
        // Trigger stream update event
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('webrtc-stream', {
            detail: { socketId, stream, userId, userName },
          }));
        }
      }
    });

    peer.on('error', (error) => {
      console.error('[WebRTC] Peer error:', error);
    });

    peer.on('close', () => {
      console.log('[WebRTC] Peer closed:', socketId);
      this.removePeer(socketId);
    });

    this.peers.set(socketId, {
      peer,
      socketId,
      userId,
      userName,
    });
  }

  private removePeer(socketId: string): void {
    const peerData = this.peers.get(socketId);
    if (peerData) {
      if (peerData.peer) {
        peerData.peer.destroy();
      }
      if (peerData.stream) {
        peerData.stream.getTracks().forEach(track => track.stop());
      }
      this.peers.delete(socketId);

      // Trigger peer removed event
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('webrtc-peer-removed', {
          detail: { socketId },
        }));
      }
    }
  }

  getPeers(): Map<string, WebRTCPeer> {
    return this.peers;
  }

  getLocalStreamValue(): MediaStream | null {
    return this.localStream;
  }

  getScreenStreamValue(): MediaStream | null {
    return this.screenStream;
  }

  isScreenSharingActive(): boolean {
    return this.isScreenSharing;
  }

  disconnect(): void {
    // Mark as disconnecting to prevent handlers from executing
    this.isDisconnecting = true;
    
    // Clear connection timeout
    if (this.connectionTimeout) {
      clearTimeout(this.connectionTimeout);
      this.connectionTimeout = null;
    }
    
    // Reject pending connection promise if exists
    if (this.connectionReject) {
      const error = new Error('Connection cancelled: Client disconnected');
      this.connectionReject(error);
      this.connectionReject = null;
    }
    
    // Stop all streams
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
      this.localStream = null;
    }
    if (this.screenStream) {
      this.screenStream.getTracks().forEach(track => track.stop());
      this.screenStream = null;
    }

    // Close all peers
    this.peers.forEach((peerData) => {
      if (peerData.peer) {
        peerData.peer.destroy();
      }
      if (peerData.stream) {
        peerData.stream.getTracks().forEach(track => track.stop());
      }
    });
    this.peers.clear();

    // Disconnect socket
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }
}

