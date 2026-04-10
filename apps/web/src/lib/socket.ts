import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    const raw = import.meta.env.VITE_WS_URL ?? "http://localhost:3333";
    // socket.io-client precisa de http(s)://, não ws(s)://
    const url = raw.replace(/^ws(s?):\/\//, "http$1://");

    socket = io(url, { transports: ["websocket"] });
  }
  return socket;
}
