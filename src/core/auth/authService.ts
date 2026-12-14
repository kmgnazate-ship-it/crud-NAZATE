import { supabase } from "../supabase/supabaseClient";

export async function iniciarSesion(usuarioOCorreo: string, password: string): Promise<void> {
  const limpio = usuarioOCorreo.trim();
  const email = limpio.includes("@") ? limpio : `${limpio.toLowerCase()}@crudnazate.app`;

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    throw new Error(
      error.message === "Invalid login credentials"
        ? "Usuario o contraseña incorrectos"
        : error.message
    );
  }
}

export async function registrarUsuario(
  username: string,
  email: string,
  password: string
): Promise<void> {
  const correoFinal = email.trim() || `${username.trim().toLowerCase()}@crudnazate.app`;

  const { error } = await supabase.auth.signUp({
    email: correoFinal,
    password,
    options: {
      data: { username: username.trim() },
    },
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function cerrarSesion(): Promise<void> {
  await supabase.auth.signOut();
}

export async function obtenerSesionActual() {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export async function obtenerNombreUsuarioActual(): Promise<string> {
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return "Invitado";
  return (user.user_metadata?.username as string) || user.email?.split("@")[0] || "Chef";
}
