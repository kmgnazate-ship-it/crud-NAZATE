import {
  API_BASE_URL,
  fetchConTimeout,
  guardarTokens,
  limpiarTokens,
  obtenerAccessToken,
  obtenerUsuarioActual,
} from "../api/apiClient";

// "Jerome", " JEROME " y "jerome" se tratan como el mismo usuario
function normalizarUsuario(username: string): string {
  return username.trim().toLowerCase();
}

export async function iniciarSesion(username: string, password: string): Promise<void> {
  const usuario = normalizarUsuario(username);
  const res = await fetchConTimeout(`${API_BASE_URL}/api/auth/token/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: usuario, password }),
  });

  if (!res.ok) {
    if (res.status === 401 || res.status === 400) {
      throw new Error("Usuario o contrase\u00f1a incorrectos. Revisa que est\u00e9n bien escritos.");
    }
    throw new Error("No se pudo iniciar sesi\u00f3n. Int\u00e9ntalo de nuevo en unos segundos.");
  }

  const data = await res.json();
  await guardarTokens(data.access, data.refresh, usuario);
}

export async function registrarUsuario(
  username: string,
  email: string,
  password: string
): Promise<void> {
  const usuario = normalizarUsuario(username);
  const res = await fetchConTimeout(`${API_BASE_URL}/api/auth/registro/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: usuario,
      email: email.trim().toLowerCase(),
      password,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const primerError =
      err.username?.[0] ||
      err.email?.[0] ||
      err.password?.[0] ||
      err.detail ||
      "No se pudo crear la cuenta. Int\u00e9ntalo de nuevo.";
    throw new Error(primerError);
  }

  // Inicia sesion automaticamente tras registrar
  await iniciarSesion(usuario, password);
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