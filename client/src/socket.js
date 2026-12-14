import { io } from 'socket.io-client';
import { API } from './api';

let socket = null;
const listeners = {}; // event -> Set of handlers

export function connectSocket(token) {
  if (socket) socket.disconnect();
  socket = io(API, { auth: { token } });
  socket.onAny((event, ...args) => (listeners[event] || []).forEach((fn) => fn(...args)));
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}

// subscribe from any component; returns an unsubscribe function
export function subscribe(event, fn) {
  (listeners[event] = listeners[event] || new Set()).add(fn);
  return () => listeners[event].delete(fn);
}
