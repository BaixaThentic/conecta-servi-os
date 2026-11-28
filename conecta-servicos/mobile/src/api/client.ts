import * as SecureStore from "expo-secure-store";

// Em celular físico use o IP da máquina (ex.: http://192.168.0.10:3333)
export const API_URL = "http://localhost:3333";

export async function api<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = await SecureStore.getItemAsync("token");
  const res = await fetch(API_URL + path, {
    method: options.method ?? "GET",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Erro na requisição");
  return data as T;
}

export const saveToken = (t: string) => SecureStore.setItemAsync("token", t);
