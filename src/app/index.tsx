import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  cerrarSesion,
  obtenerNombreUsuarioActual,
  obtenerSesionActual,
} from "../core/auth/authService";
import { eliminarReceta } from "../modules/recetas/application/usecases/eliminarReceta";
import { listarRecetas } from "../modules/recetas/application/usecases/listarRecetas";
import type { Receta } from "../modules/recetas/domain/entities/Receta";
import { RecetaRepositorySupabase } from "../modules/recetas/infrastructure/repositories/RecetaRepositorySupabase";

const repo = new RecetaRepositorySupabase();

export default function ListaRecetasScreen() {
  const [recetas, setRecetas] = useState<Receta[]>([]);
  const [usuario, setUsuario] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [enviandoBtId, setEnviandoBtId] = useState<string | null>(null);

  const cargar = async () => {
    try {
      setCargando(true);
      const sesion = await obtenerSesionActual();
      if (!sesion) {
        router.replace("/login");
        return;
      }
      setUsuario(await obtenerNombreUsuarioActual());
      const data = await listarRecetas(repo);
      setRecetas(data);
    } catch (e: any) {
      Alert.alert("Error", e.message ?? "No se pudieron cargar las recetas");
    } finally {
      setCargando(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [])
  );

  const handleSalir = async () => {
    await cerrarSesion();
    router.replace("/login");
  };

  const compartirPorBluetooth = async (receta: Receta) => {
    if (enviandoBtId) return;
    try {
      setEnviandoBtId(receta.id);
      const gpsTexto =
        receta.coordenada &&
        (receta.coordenada.latitud !== 0 || receta.coordenada.longitud !== 0)
          ? `\nUbicación: ${receta.coordenada.latitud.toFixed(5)}, ${receta.coordenada.longitud.toFixed(5)}`
          : "";
      const texto = `Receta: ${receta.nombre}\nCategoría: ${receta.categoria}\nTiempo: ${receta.tiempo}\nIngredientes: ${receta.ingredientes}${gpsTexto}`;

      await Share.share({
        title: `Compartir ${receta.nombre}`,
        message: texto,
      });
    } catch (e: any) {
      Alert.alert("Error", e.message ?? "No se pudo abrir compartir por Bluetooth");
    } finally {
      setEnviandoBtId(null);
    }
  };

  const confirmarEliminar = (receta: Receta) => {
    Alert.alert(
      "Eliminar receta",
      `¿Seguro que deseas eliminar "${receta.nombre}"?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            try {
              await eliminarReceta(repo, receta.id);
              await cargar();
            } catch (e: any) {
              Alert.alert("Error", e.message ?? "No se pudo eliminar");
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.saludo}>Chef: {usuario ?? "Invitado"}</Text>
        <Pressable onPress={handleSalir} style={styles.btnSalir}>
          <Text style={styles.btnSalirTexto}>Cerrar sesión</Text>
        </Pressable>
      </View>

      <Pressable
        style={styles.botonAgregar}
        onPress={() => router.push("/recetas/crear")}
      >
        <Text style={styles.botonAgregarTexto}>+ Agregar Receta</Text>
      </Pressable>

      {cargando ? (
        <ActivityIndicator size="large" color="#1B4332" style={{ marginTop: 32 }} />
      ) : (
        <FlatList
          data={recetas}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            <Text style={styles.vacio}>No hay recetas registradas todavía.</Text>
          }
          renderItem={({ item }) => {
            const cargandoBt = enviandoBtId === item.id;
            return (
              <View style={styles.card}>
                {item.foto && (
                  <Image source={{ uri: item.foto }} style={styles.fotoCard} />
                )}
                <Text style={styles.nombre}>{item.nombre}</Text>
                <Text style={styles.meta}>
                  {item.categoria} • {item.tiempo}
                </Text>
                {item.coordenada &&
                  (item.coordenada.latitud !== 0 ||
                    item.coordenada.longitud !== 0) && (
                    <Text style={styles.gps}>
                      📍 GPS: {item.coordenada.latitud.toFixed(4)},{" "}
                      {item.coordenada.longitud.toFixed(4)}
                    </Text>
                  )}
                <Text style={styles.ingredientes} numberOfLines={2}>
                  {item.ingredientes}
                </Text>

                <View style={styles.acciones}>
                  <Pressable
                    style={styles.btnEditar}
                    onPress={() => router.push(`/recetas/${item.id}`)}
                  >
                    <Text style={styles.btnTexto}>Editar</Text>
                  </Pressable>

                  <Pressable
                    style={styles.btnEliminar}
                    onPress={() => confirmarEliminar(item)}
                  >
                    <Text style={styles.btnTexto}>Eliminar</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => compartirPorBluetooth(item)}
                    disabled={cargandoBt}
                    hitSlop={12}
                    style={({ pressed }) => [
                      styles.btnBluetooth,
                      { opacity: pressed || cargandoBt ? 0.6 : 1 },
                    ]}
                  >
                    {cargandoBt ? (
                      <ActivityIndicator size="small" color="#1B4332" />
                    ) : (
                      <>
                        <Ionicons name="bluetooth" size={18} color="#1B4332" />
                        <Text style={styles.btnBluetoothTexto}>Bluetooth</Text>
                      </>
                    )}
                  </Pressable>
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#F6F8F7" },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  saludo: { fontSize: 15, fontWeight: "700", color: "#1B4332" },
  btnSalir: {
    backgroundColor: "#E0E6E3",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  btnSalirTexto: { color: "#1B4332", fontWeight: "600", fontSize: 13 },
  botonAgregar: {
    backgroundColor: "#2D6A4F",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 14,
  },
  botonAgregarTexto: { color: "#FFF", fontWeight: "bold", fontSize: 16 },
  vacio: { textAlign: "center", marginTop: 40, color: "#666", fontSize: 15 },
  card: {
    backgroundColor: "#FFF",
    padding: 14,
    borderRadius: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E0E6E3",
  },
  fotoCard: { width: "100%", height: 160, borderRadius: 8, marginBottom: 10 },
  nombre: { fontSize: 18, fontWeight: "bold", color: "#1B4332" },
  meta: { fontSize: 13, color: "#52796F", marginVertical: 4 },
  gps: { fontSize: 12, color: "#2D6A4F", marginBottom: 4 },
  ingredientes: { fontSize: 14, color: "#333" },
  acciones: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 12 },
  btnEditar: {
    backgroundColor: "#40916C",
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 6,
  },
  btnEliminar: {
    backgroundColor: "#C1121F",
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 6,
  },
  btnBluetooth: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#E9F5EE",
    borderWidth: 1,
    borderColor: "#52796F",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    marginLeft: "auto",
  },
  btnBluetoothTexto: { color: "#1B4332", fontWeight: "600", fontSize: 13 },
  btnTexto: { color: "#FFF", fontWeight: "600" },
});