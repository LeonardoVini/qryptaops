import axios from "axios";
import Constants from "expo-constants";

function getBaseURL(): string {
  // 1. Se definido explicitamente no .env, usa ele
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }

  // 2. Em dev, extrai o IP do dev server do Expo automaticamente
  const debuggerHost =
    Constants.expoConfig?.hostUri ?? Constants.manifest2?.extra?.expoGo?.debuggerHost;

  if (debuggerHost) {
    const ip = debuggerHost.split(":")[0];
    return `http://${ip}:3333/api`;
  }

  // 3. Fallback
  return "http://localhost:3333/api";
}

export const api = axios.create({ baseURL: getBaseURL() });
