import { io, Socket } from "socket.io-client";
import Constants from "expo-constants";

function getWsURL(): string {
  if (process.env.EXPO_PUBLIC_API_URL) {
    // Remove "/api" para obter a URL base do servidor
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/api$/, "");
  }

  const debuggerHost =
    Constants.expoConfig?.hostUri ?? Constants.manifest2?.extra?.expoGo?.debuggerHost;

  if (debuggerHost) {
    const ip = debuggerHost.split(":")[0];
    return `http://${ip}:3333`;
  }

  return "http://localhost:3333";
}

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(getWsURL(), { transports: ["websocket"] });
  }
  return socket;
}
