import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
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
  const [verPassword, setVerPassword] = useState(false);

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
      Alert.alert("No se pudo ingresar", e.message ?? "Int\u00e9ntalo de nuevo.");
    } finally {
      setCargando(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <View style={styles.banderaBar}>
          <View style={[styles.franja, { flex: 2, backgroundColor: "#FFDD00" }]} />
          <View style={[styles.franja, { flex: 1, backgroundColor: "#034EA2" }]} />
          <View style={[styles.franja, { flex: 1, backgroundColor: "#ED1C24" }]} />
        </View>

        <Image
          source={{
            uri: "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80",
          }}
          style={styles.heroImg}
        />

        <View style={styles.inner}>
          <Text style={styles.paisTag}>🇪🇨 RECETARIO TRADICIONAL</Text>
          <Text style={styles.titulo}>Sabores del Ecuador</Text>
          <Text style={styles.subtitulo}>
            {esRegistro
              ? "Crea tu cuenta para guardar tus recetas típicas"
              : "Inicia sesión para gestionar tus recetas"}
          </Text>

          <Text style={styles.label}>Usuario</Text>
          <View style={styles.inputBox}>
            <Ionicons name="person-outline" size={18} color="#52796F" />
            <TextInput
              style={styles.input}
              placeholder="Ej. kevin"
              autoCapitalize="none"
              autoCorrect={false}
              value={username}
              onChangeText={setUsername}
            />
          </View>

          {esRegistro && (
            <>
              <Text style={styles.label}>Correo electrónico</Text>
              <View style={styles.inputBox}>
                <Ionicons name="mail-outline" size={18} color="#52796F" />
                <TextInput
                  style={styles.input}
                  placeholder="Ej. kevin@correo.com"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                />
              </View>
            </>
          )}

          <Text style={styles.label}>Contraseña</Text>
          <View style={styles.inputBox}>
            <Ionicons name="lock-closed-outline" size={18} color="#52796F" />
            <TextInput
              style={styles.input}
              placeholder="Mínimo 8 caracteres"
              secureTextEntry={!verPassword}
              autoCapitalize="none"
              autoCorrect={false}
              value={password}
              onChangeText={setPassword}
            />
            <Pressable onPress={() => setVerPassword(!verPassword)} hitSlop={10}>
              <Ionicons name={verPassword ? "eye-off-outline" : "eye-outline"} size={20} color="#52796F" />
            </Pressable>
          </View>

          <Pressable style={styles.boton} onPress={handleSubmit} disabled={cargando}>
            {cargando ? (
              <View style={{ alignItems: "center" }}><ActivityIndicator color="#FFF" /><Text style={{ color: "#FFF", fontSize: 12, marginTop: 4 }}>{"Conectando con el servidor\u2026"}</Text></View>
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
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: "center", padding: 20, backgroundColor: "#FAF9F6" },
  card: {
    backgroundColor: "#FFF",
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E5E2DC",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
  },
  banderaBar: { flexDirection: "row", height: 6, width: "100%" },
  franja: { height: "100%" },
  heroImg: { width: "100%", height: 130 },
  inner: { padding: 22 },
  paisTag: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
    color: "#B58300",
    textAlign: "center",
  },
  titulo: { fontSize: 25, fontWeight: "800", color: "#1B263B", textAlign: "center", marginTop: 2 },
  subtitulo: { fontSize: 14, color: "#52796F", textAlign: "center", marginBottom: 14, marginTop: 4 },
  label: { fontWeight: "700", marginTop: 12, marginBottom: 5, color: "#1B4332", fontSize: 13 },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FAF9F6",
    borderWidth: 1,
    borderColor: "#D8E2DC",
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  input: { flex: 1, paddingVertical: 11, paddingLeft: 8, fontSize: 15, color: "#1B263B" },
  boton: {
    backgroundColor: "#2D6A4F",
    padding: 15,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 22,
  },
  botonTexto: { color: "#FFF", fontWeight: "bold", fontSize: 16 },
  linkBtn: { marginTop: 16, alignItems: "center" },
  linkTexto: { color: "#2D6A4F", fontWeight: "700", fontSize: 14 },
});
