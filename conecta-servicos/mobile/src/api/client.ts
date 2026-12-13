import * as SecureStore from "expo-secure-store";

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://192.168.3.11:3333";
export type Me = { id: string; name: string; phone: string; avatarUrl: string | null; isContractor: boolean; isProvider: boolean };

let meCache: Me | null = null;
const ouvintesMe = new Set<(m: Me) => void>();
let aoExpirar: (() => void) | null = null;

export const definirAoExpirar = (fn: () => void) => { aoExpirar = fn; };

export async function api<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = await SecureStore.getItemAsync("token");
  const res = await fetch(API_URL + path, {
    method: options.method ?? "GET",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (res.status === 401 && token) {
    await clearToken();
    aoExpirar?.();
  }
  if (!res.ok) throw new Error(data?.error ?? "Erro na requisição");
  return data as T;
}

export async function getMe(): Promise<Me> {
  if (!meCache) meCache = await api<Me>("/auth/me");
  return meCache;
}

export function definirMe(m: Me) {
  meCache = m;
  ouvintesMe.forEach((f) => f(m));
}
export function aoMudarMe(fn: (m: Me) => void) {
  ouvintesMe.add(fn);
  return () => { ouvintesMe.delete(fn); };
}

export const urlImagem = (u: string) => (u.startsWith("http") ? u : API_URL + u);
export const saveToken = async (t: string) => { meCache = null; await SecureStore.setItemAsync("token", t); };
export const getToken = () => SecureStore.getItemAsync("token");
export const clearToken = async () => { meCache = null; await SecureStore.deleteItemAsync("token"); };