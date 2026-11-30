import * as SecureStore from "expo-secure-store";

// Em celular físico use o IP da máquina (ex.: http://192.168.0.10:3333)
export const API_URL = "http://192.168.0.8:3333";

export type Me = { id: string; name: string; isContractor: boolean; isProvider: boolean };

let meCache: Me | null = null;
let aoExpirar: (() => void) | null = null;

// chamado pelo App: o que fazer quando o token vence (volta para o Welcome)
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

// usuário logado (guardado em memória até sair/entrar de novo)
export async function getMe(): Promise<Me> {
  if (!meCache) meCache = await api<Me>("/auth/me");
  return meCache;
}

// fotos enviadas pelo app ficam no servidor como "/uploads/arquivo.jpg"
export const urlImagem = (u: string) => (u.startsWith("http") ? u : API_URL + u);

export const saveToken = async (t: string) => { meCache = null; await SecureStore.setItemAsync("token", t); };
export const getToken = () => SecureStore.getItemAsync("token");
export const clearToken = async () => { meCache = null; await SecureStore.deleteItemAsync("token"); };