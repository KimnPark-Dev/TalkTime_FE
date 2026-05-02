import { io } from 'socket.io-client';

// dev: VITE_API_URL 미설정 → '' (same-origin, Vite proxy가 /socket.io → localhost:3001 처리)
// prod: VITE_API_URL=https://talktimebe-production.up.railway.app
const socket = io(import.meta.env.VITE_API_URL ?? '', {
  autoConnect: false,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
});

export default socket;
