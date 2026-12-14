import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { iniciarSesion, registrarUsuario } from "../core/auth/authService";

export default function LoginScreen() {
  const [esRegistro, setEsRegistro] = useState(false);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [cargando, setCargando] = useState(false);

  const handleSubmit = async () => {
    if (!username.trim() || !password) {
      Alert.alert("Campos incompletos", "Ingresa tu usuario y contraseña.");
      return;
    }
    if (esRegistro && !email.trim()) {
      Alert.alert("Campo requerido", "Ingresa tu correo electrónico.");
      return;
    }

    try {
      setCargando(true);
      if (esRegistro) {
        await registrarUsuario(username, email, password);
      } else {
        await iniciarSesion(username, password);
      }
      router.replace("/");
    } catch (e: any) {
      Alert.alert("Error de conexión o acceso", e.message ?? "No se pudo conectar con el servidor");
    } finally {
      setCargando(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <Text style={styles.titulo}>Proyecto CRUD</Text>
        <Text style={styles.subtitulo}>
          {esRegistro ? "Crea tu cuenta para continuar" : "Inicia sesión para gestionar tus registros"}
        </Text>

        <Text style={styles.label}>Usuario</Text>
        <TextInput
          style={styles.input}
          placeholder="Ej. kevin"
          autoCapitalize="none"
          value={username}
          onChangeText={setUsername}
        />

        {esRegistro && (
          <>
            <Text style={styles.label}>Correo electrónico</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej. kevin@correo.com"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />
          </>
        )}

        <Text style={styles.label}>Contraseña</Text>
        <TextInput
          style={styles.input}
          placeholder="Mínimo 8 caracteres"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <Pressable style={styles.boton} onPress={handleSubmit} disabled={cargando}>
          {cargando ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.botonTexto}>
              {esRegistro ? "Registrarme e ingresar" : "Iniciar Sesión"}
            </Text>
          )}
        </Pressable>

        <Pressable style={styles.linkBtn} onPress={() => setEsRegistro(!esRegistro)}>
          <Text style={styles.linkTexto}>
            {esRegistro
              ? "¿Ya tienes cuenta? Inicia sesión aquí"
              : "¿No tienes cuenta? Regístrate gratis"}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: "center", padding: 20, backgroundColor: "#F6F8F7" },
  card: {
    backgroundColor: "#FFF",
    padding: 22,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E0E6E3",
  },
  titulo: { fontSize: 24, fontWeight: "bold", color: "#1B4332", textAlign: "center" },
  subtitulo: { fontSize: 14, color: "#52796F", textAlign: "center", marginBottom: 18, marginTop: 4 },
  label: { fontWeight: "600", marginTop: 12, marginBottom: 4, color: "#1B4332" },
  input: {
    backgroundColor: "#F9FBF9",
    borderWidth: 1,
    borderColor: "#CCD5AE",
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
  },
  boton: {
    backgroundColor: "#2D6A4F",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 22,
  },
  botonTexto: { color: "#FFF", fontWeight: "bold", fontSize: 16 },
  linkBtn: { marginTop: 16, alignItems: "center" },
  linkTexto: { color: "#2D6A4F", fontWeight: "600", fontSize: 14 },
});
