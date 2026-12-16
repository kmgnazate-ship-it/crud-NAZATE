import {
  API_BASE_URL,
  fetchConTimeout,
  guardarTokens,
  limpiarTokens,
  obtenerAccessToken,
  obtenerUsuarioActual,
} from "../api/apiClient";

export async function iniciarSesion(username: string, password: string): Promise<void> {
  const res = await fetchConTimeout(`${API_BASE_URL}/api/auth/token/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: username.trim(), password }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Usuario o contraseña incorrectos.");
  }

  const data = await res.json();
  await guardarTokens(data.access, data.refresh, username.trim());
}

export async function registrarUsuario(
  username: string,
  email: string,
  password: string
): Promise<void> {
  const res = await fetchConTimeout(`${API_BASE_URL}/api/auth/registro/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: username.trim(),
      email: email.trim(),
      password,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const primerError =
      err.username?.[0] || err.email?.[0] || err.password?.[0] || err.detail || "Error al registrar.";
    throw new Error(primerError);
  }

  // Inicia sesión automáticamente tras registrar
  await iniciarSesion(username, password);
}

export async function cerrarSesion(): Promise<void> {
  await limpiarTokens();
}

export async function obtenerSesionActual(): Promise<boolean> {
  const token = await obtenerAccessToken();
  return Boolean(token);
}

export async function obtenerNombreUsuarioActual(): Promise<string> {
  return (await obtenerUsuarioActual()) || "Chef";
}