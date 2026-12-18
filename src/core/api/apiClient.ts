import * as SecureStore from "expo-secure-store";
import { router } from "expo-router";
import { Platform } from "react-native";

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

export const SESION_EXPIRADA = "SESION_EXPIRADA";

// Render gratis tarda hasta ~1 minuto en despertar
const TIMEOUT_MS = 70000;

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
  timeoutMs = TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...opciones, signal: controller.signal });
  } catch (err: any) {
    if (err?.name === "AbortError") {
      throw new Error("El servidor est\u00e1 tardando en responder. Int\u00e9ntalo de nuevo en unos segundos.");
    }
    throw new Error("No hay conexi\u00f3n a internet. Revisa tu conexi\u00f3n e int\u00e9ntalo de nuevo.");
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

  if (!res.ok) return null;

  const data = await res.json();
  await setItem(KEY_ACCESS, data.access);
  if (data.refresh) {
    await setItem(KEY_REFRESH, data.refresh);
  }
  return data.access;
}

// Cierra la sesion y lleva al login sin mostrar alertas
async function cerrarSesionPorExpiracion(): Promise<never> {
  await limpiarTokens();
  router.replace("/login");
  throw new Error(SESION_EXPIRADA);
}

export function esSesionExpirada(error: unknown): boolean {
  return error instanceof Error && error.message === SESION_EXPIRADA;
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

  if (respuesta.status === 401) {
    const nuevoToken = token ? await refrescarAccessToken() : null;
    if (!nuevoToken) {
      return cerrarSesionPorExpiracion();
    }
    respuesta = await fetchConTimeout(`${API_BASE_URL}${ruta}`, {
      ...opciones,
      headers: construirHeaders(nuevoToken),
    });
    if (respuesta.status === 401) {
      return cerrarSesionPorExpiracion();
    }
  }

  return respuesta;
}

export function resolverUrlFoto(fotoUrl?: string | null): string | undefined {
  if (!fotoUrl) return undefined;
  if (fotoUrl.startsWith("http")) return fotoUrl;
  return `${API_BASE_URL}${fotoUrl}`;
}