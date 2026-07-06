import { io, Socket } from 'socket.io-client';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';
const SOCKET_URL = API_BASE_URL.replace(/\/api\/v1\/?$/, '');

let socket: Socket | null = null;

// One shared connection per app session, authenticated with the same JWT
// used for REST calls — matches RealtimeGateway's handshake.auth.token check.
export function connectSocket(token: string): Socket {
  if (socket) {
    return socket;
  }
  socket = io(SOCKET_URL, { auth: { token } });
  return socket;
}
