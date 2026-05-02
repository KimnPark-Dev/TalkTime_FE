import { io } from 'socket.io-client';

// Vite proxy 를 통해 같은 origin → 서버로 전달
const socket = io({
  autoConnect: false,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
});

export default socket;
