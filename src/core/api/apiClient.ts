import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

const KEY_ACCESS = "proyecto_crud_access";
const KEY_REFRESH = "proyecto_crud_refresh";
const KEY_USER = "proyecto_crud_user";

async function setItem(key: string, value: string) {
  if (Platform.OS === "web") {
    localStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    return localStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function deleteItem(key: string) {
  if (Platform.OS === "web") {
    localStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export async function fetchConTimeout(
  url: string,
  opciones: RequestInit = {},
  timeoutMs = 6000
): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...opciones, signal: controller.signal });
  } catch (err: any) {
    if (err.name === "AbortError") {
      throw new Error(
        `El servidor (${API_BASE_URL}) no responde. Verifica que Django esté encendido en 0.0.0.0:8000.`
      );
    }
    throw new Error(`Sin conexión con ${API_BASE_URL}. Verifica que Django esté corriendo.`);
  } finally {
    clearTimeout(id);
  }
}

export async function guardarTokens(access: string, refresh: string, username?: string) {
  await setItem(KEY_ACCESS, access);
  await setItem(KEY_REFRESH, refresh);
  if (username) {
    await setItem(KEY_USER, username);
  }
}

export async function obtenerAccessToken(): Promise<string | null> {
  return getItem(KEY_ACCESS);
}

export async function obtenerUsuarioActual(): Promise<string | null> {
  return getItem(KEY_USER);
}

export async function limpiarTokens() {
  await deleteItem(KEY_ACCESS);
  await deleteItem(KEY_REFRESH);
  await deleteItem(KEY_USER);
}

async function refrescarAccessToken(): Promise<string | null> {
  const refresh = await getItem(KEY_REFRESH);
  if (!refresh) return null;

  const res = await fetchConTimeout(`${API_BASE_URL}/api/auth/token/refrescar/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh }),
  });

  if (!res.ok) {
    await limpiarTokens();
    return null;
  }

  const data = await res.json();
  await setItem(KEY_ACCESS, data.access);
  if (data.refresh) {
    await setItem(KEY_REFRESH, data.refresh);
  }
  return data.access;
}

export async function apiFetch(ruta: string, opciones: RequestInit = {}): Promise<Response> {
  const token = await obtenerAccessToken();
  const esFormData = opciones.body instanceof FormData;

  const construirHeaders = (tk: string | null): Record<string, string> => {
    const headers: Record<string, string> = {
      ...(opciones.headers as Record<string, string>),
    };
    if (!esFormData && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }
    if (tk) {
      headers["Authorization"] = `Bearer ${tk}`;
    }
    return headers;
  };

  let respuesta = await fetchConTimeout(`${API_BASE_URL}${ruta}`, {
    ...opciones,
    headers: construirHeaders(token),
  });

  if (respuesta.status === 401 && token) {
    const nuevoToken = await refrescarAccessToken();
    if (nuevoToken) {
      respuesta = await fetchConTimeout(`${API_BASE_URL}${ruta}`, {
        ...opciones,
        headers: construirHeaders(nuevoToken),
      });
    }
  }

  return respuesta;
}

export function resolverUrlFoto(fotoUrl?: string | null): string | undefined {
  if (!fotoUrl) return undefined;
  if (fotoUrl.startsWith("http")) return fotoUrl;
  return `${API_BASE_URL}${fotoUrl}`;
}
