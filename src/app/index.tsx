import { esSesionExpirada } from "../core/api/apiClient";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { cerrarSesion, obtenerNombreUsuarioActual } from "../core/auth/authService";
import { notificarLocal, vibrarExito } from "../core/perifericos/permisosTelefono";
import { eliminarReceta } from "../modules/recetas/application/usecases/eliminarReceta";
import { listarRecetas } from "../modules/recetas/application/usecases/listarRecetas";
import type { Receta } from "../modules/recetas/domain/entities/Receta";
import { RecetaRepositoryDjango } from "../modules/recetas/infrastructure/repositories/RecetaRepositoryDjango";

const repo = new RecetaRepositoryDjango();
const FAVORITAS_KEY = "recetas_favoritas_ids";

const PLATOS_ECUADOR = [
  {
    id: "encebollado",
    nombre: "Encebollado",
    region: "Costa - Guayas",
    tiempo: "45 min",
    imagen: "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "fritada",
    nombre: "Fritada Serrana",
    region: "Sierra - Imbabura",
    tiempo: "60 min",
    imagen: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "ceviche",
    nombre: "Ceviche de Camaron",
    region: "Costa - Manabi",
    tiempo: "30 min",
    imagen: "https://images.unsplash.com/photo-1535399831218-d5bd36d1a6b3?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "locro",
    nombre: "Locro de Papa",
    region: "Sierra - Pichincha",
    tiempo: "40 min",
    imagen: "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=800&q=80",
  },
];

const FILTROS_RAPIDOS = [
  { key: "todas", label: "Todas", icono: "restaurant-outline" as const },
  { key: "favoritas", label: "Favoritas", icono: "star" as const },
  { key: "sopa", label: "Sopas", icono: "flame-outline" as const },
  { key: "fuerte", label: "Platos Fuertes", icono: "nutrition-outline" as const },
  { key: "mariscos", label: "Mariscos", icono: "water-outline" as const },
];

function obtenerImagenRespaldo(receta: Receta): string {
  const texto = `${receta.nombre} ${receta.categoria}`.toLowerCase();
  if (texto.includes("encebollado") || texto.includes("ceviche") || texto.includes("camar") || texto.includes("marisco")) {
    return PLATOS_ECUADOR[2].imagen;
  }
  if (texto.includes("fritada") || texto.includes("hornado") || texto.includes("seco") || texto.includes("carne")) {
    return PLATOS_ECUADOR[1].imagen;
  }
  if (texto.includes("locro") || texto.includes("sopa") || texto.includes("caldo")) {
    return PLATOS_ECUADOR[3].imagen;
  }
  return PLATOS_ECUADOR[0].imagen;
}
export default function InicioScreen() {
  const [usuario, setUsuario] = useState("Chef");
  const [recetas, setRecetas] = useState<Receta[]>([]);
  const [favoritas, setFavoritas] = useState<string[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [filtroActivo, setFiltroActivo] = useState("todas");
  const [cargando, setCargando] = useState(true);

  const cargarDatos = useCallback(async () => {
    try {
      setCargando(true);
      const nombreUser = await obtenerNombreUsuarioActual();
      if (!nombreUser) {
        router.replace("/login");
        return;
      }
      setUsuario(nombreUser);

      const favRaw = await SecureStore.getItemAsync(FAVORITAS_KEY);
      if (favRaw) setFavoritas(JSON.parse(favRaw));

      const lista = await listarRecetas(repo);
      setRecetas(lista);
    } catch (e: any) {
      if (esSesionExpirada(e)) return;
      Alert.alert("Error", e.message ?? "No se pudieron cargar las recetas");
    } finally {
      setCargando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      cargarDatos();
    }, [cargarDatos])
  );

  const recetasFiltradas = useMemo(() => {
    return recetas.filter((r) => {
      const q = busqueda.trim().toLowerCase();
      const coincideTexto =
        !q ||
        r.nombre.toLowerCase().includes(q) ||
        r.categoria.toLowerCase().includes(q) ||
        r.ingredientes.toLowerCase().includes(q);

      if (!coincideTexto) return false;

      if (filtroActivo === "favoritas") return favoritas.includes(r.id);
      if (filtroActivo === "sopa") {
        return Boolean(`${r.nombre} ${r.categoria}`.toLowerCase().match(/sopa|locro|caldo|encebollado/));
      }
      if (filtroActivo === "fuerte") {
        return Boolean(`${r.nombre} ${r.categoria}`.toLowerCase().match(/fritada|hornado|seco|fuerte|arroz/));
      }
      if (filtroActivo === "mariscos") {
        return Boolean(`${r.nombre} ${r.categoria}`.toLowerCase().match(/ceviche|camar|pescado|marisco|encebollado/));
      }
      return true;
    });
  }, [recetas, busqueda, filtroActivo, favoritas]);

  const toggleFavorita = async (receta: Receta) => {
    const esFav = favoritas.includes(receta.id);
    const nuevas = esFav
      ? favoritas.filter((id) => id !== receta.id)
      : [...favoritas, receta.id];
    setFavoritas(nuevas);
    await SecureStore.setItemAsync(FAVORITAS_KEY, JSON.stringify(nuevas));
    await vibrarExito();
  };

  const compartirReceta = async (receta: Receta) => {
    try {
      await Share.share({
        message:
          `Sabores del Ecuador - ${receta.nombre}\n` +
          `Categoria: ${receta.categoria}\n` +
          `Tiempo: ${receta.tiempo}\n` +
          `Ingredientes:\n${receta.ingredientes}`,
      });
    } catch {}
  };

  const confirmarEliminar = (receta: Receta) => {
    Alert.alert(
      "Borrar receta",
      `¿Seguro que deseas borrar "${receta.nombre}"?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Borrar",
          style: "destructive",
          onPress: async () => {
            try {
              await eliminarReceta(repo, receta.id);
              await vibrarExito();
              await notificarLocal("Receta eliminada", `"${receta.nombre}" fue borrada.`);
              cargarDatos();
            } catch (e: any) {
              if (esSesionExpirada(e)) return;
              Alert.alert("Error", e.message ?? "No se pudo borrar");
            }
          },
        },
      ]
    );
  };

  const handleCerrarSesion = async () => {
    await cerrarSesion();
    router.replace("/login");
  };

  return (
    <View style={styles.container}>
      <View style={styles.banderaBar}>
        <View style={[styles.franja, { flex: 2, backgroundColor: "#FFDD00" }]} />
        <View style={[styles.franja, { flex: 1, backgroundColor: "#034EA2" }]} />
        <View style={[styles.franja, { flex: 1, backgroundColor: "#ED1C24" }]} />
      </View>

      {cargando ? (
        <ActivityIndicator size="large" color="#1B4332" style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={recetasFiltradas}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 90 }}
          ListHeaderComponent={
            <View>
              <View style={styles.headerRow}>
                <View>
                  <Text style={styles.paisTag}>GASTRONOMIA DEL ECUADOR</Text>
                  <Text style={styles.saludo}>¡Hola, {usuario}!</Text>
                </View>
                <Pressable style={styles.btnSalir} onPress={handleCerrarSesion}>
                  <Ionicons name="log-out-outline" size={18} color="#1B4332" />
                  <Text style={styles.btnSalirTxt}>Salir</Text>
                </Pressable>
              </View>

              <View style={styles.searchBox}>
                <Ionicons name="search-outline" size={20} color="#6C757D" />
                <TextInput
                  style={styles.searchInput}
                  placeholder="¿Qué plato ecuatoriano buscas hoy?"
                  placeholderTextColor="#8D99AE"
                  value={busqueda}
                  onChangeText={setBusqueda}
                />
                {busqueda.length > 0 && (
                  <Pressable onPress={() => setBusqueda("")}>
                    <Ionicons name="close-circle" size={18} color="#8D99AE" />
                  </Pressable>
                )}
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filtrosRow}
              >
                {FILTROS_RAPIDOS.map((f) => {
                  const activo = filtroActivo === f.key;
                  return (
                    <Pressable
                      key={f.key}
                      style={styles.filtroItem}
                      onPress={() => setFiltroActivo(f.key)}
                    >
                      <View style={[styles.filtroCirculo, activo && styles.filtroCirculoActivo]}>
                        <Ionicons
                          name={f.icono}
                          size={22}
                          color={activo ? "#FFF" : f.key === "favoritas" ? "#F4A261" : "#1B4332"}
                        />
                      </View>
                      <Text style={[styles.filtroTxt, activo && styles.filtroTxtActivo]}>
                        {f.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Text style={styles.seccionTitulo}>Platos Tradicionales del Ecuador</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.vitrinaRow}
              >
                {PLATOS_ECUADOR.map((plato) => (
                  <Pressable
                    key={plato.id}
                    style={styles.vitrinaCard}
                    onPress={() => setBusqueda(plato.nombre)}
                  >
                    <Image source={{ uri: plato.imagen }} style={styles.vitrinaImg} />
                    <View style={styles.vitrinaOverlay}>
                      <Text style={styles.vitrinaRegion}>{plato.region}</Text>
                      <Text style={styles.vitrinaNombre}>{plato.nombre}</Text>
                    </View>
                  </Pressable>
                ))}
              </ScrollView>

              <View style={styles.misRecetasHeader}>
                <Text style={styles.seccionTitulo}>
                  Mis Recetas ({recetasFiltradas.length})
                </Text>
                <Pressable
                  style={styles.btnNuevaInline}
                  onPress={() => router.push("/recetas/crear")}
                >
                  <Ionicons name="add-circle" size={18} color="#FFF" />
                  <Text style={styles.btnNuevaInlineTxt}>Nueva</Text>
                </Pressable>
              </View>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.vacioBox}>
              <Ionicons name="restaurant-outline" size={40} color="#95D5B2" />
              <Text style={styles.vacio}>
                {busqueda || filtroActivo !== "todas"
                  ? "No encontramos recetas con ese filtro."
                  : "Aún no tienes recetas guardadas. ¡Crea tu primer plato ecuatoriano!"}
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const esFav = favoritas.includes(item.id);
            const imagenMostrar = item.foto || obtenerImagenRespaldo(item);

            return (
              <View style={styles.card}>
                <Pressable onPress={() => router.push(`/recetas/${item.id}`)}>
                  <Image source={{ uri: imagenMostrar }} style={styles.cardImg} />
                  <View style={styles.badgeCategoria}>
                    <Text style={styles.badgeCategoriaTxt}>{item.categoria}</Text>
                  </View>
                </Pressable>

                <Pressable
                  style={styles.btnEstrella}
                  onPress={() => toggleFavorita(item)}
                  hitSlop={8}
                >
                  <Ionicons
                    name={esFav ? "star" : "star-outline"}
                    size={22}
                    color={esFav ? "#FFB703" : "#1B4332"}
                  />
                </Pressable>

                <View style={styles.cardBody}>
                  <Pressable onPress={() => router.push(`/recetas/${item.id}`)}>
                    <Text style={styles.cardTitulo}>{item.nombre}</Text>
                    <View style={styles.metaRow}>
                      <Ionicons name="time-outline" size={15} color="#2D6A4F" />
                      <Text style={styles.metaTxt}>{item.tiempo}</Text>
                      <Text style={styles.metaDot}>•</Text>
                      <Ionicons name="list-outline" size={15} color="#2D6A4F" />
                      <Text style={styles.metaTxt} numberOfLines={1}>
                        {item.ingredientes}
                      </Text>
                    </View>
                  </Pressable>

                  <View style={styles.accionesRow}>
                    <Pressable
                      style={styles.accionBtn}
                      onPress={() => compartirReceta(item)}
                    >
                      <Ionicons name="share-social-outline" size={18} color="#034EA2" />
                      <Text style={[styles.accionTxt, { color: "#034EA2" }]}>Compartir</Text>
                    </Pressable>

                    <Pressable
                      style={styles.accionBtn}
                      onPress={() => router.push(`/recetas/${item.id}`)}
                    >
                      <Ionicons name="create-outline" size={18} color="#1B4332" />
                      <Text style={styles.accionTxt}>Editar</Text>
                    </Pressable>

                    <Pressable
                      style={styles.accionBtn}
                      onPress={() => confirmarEliminar(item)}
                    >
                      <Ionicons name="trash-outline" size={18} color="#C1121F" />
                      <Text style={[styles.accionTxt, { color: "#C1121F" }]}>Borrar</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            );
          }}
        />
      )}

      <Pressable
        style={styles.fab}
        onPress={() => router.push("/recetas/crear")}
      >
        <Ionicons name="add" size={30} color="#FFF" />
      </Pressable>
    </View>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAF9F6" },
  banderaBar: { flexDirection: "row", height: 6, width: "100%" },
  franja: { height: "100%" },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 10,
  },
  paisTag: { fontSize: 11, fontWeight: "800", letterSpacing: 1, color: "#B58300" },
  saludo: { fontSize: 26, fontWeight: "800", color: "#1B263B", letterSpacing: -0.5 },
  btnSalir: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#EFECE6",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  btnSalirTxt: { color: "#1B4332", fontWeight: "700", fontSize: 13 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    marginHorizontal: 18,
    marginTop: 4,
    paddingHorizontal: 14,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#E5E2DC",
    elevation: 2,
  },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 15, color: "#1B263B" },
  filtrosRow: { paddingHorizontal: 18, paddingVertical: 14, gap: 14 },
  filtroItem: { alignItems: "center", width: 72 },
  filtroCirculo: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E5E2DC",
    elevation: 1,
  },
  filtroCirculoActivo: { backgroundColor: "#1B4332", borderColor: "#1B4332" },
  filtroTxt: { marginTop: 6, fontSize: 12, fontWeight: "600", color: "#495057", textAlign: "center" },
  filtroTxtActivo: { color: "#1B4332", fontWeight: "800" },
  seccionTitulo: {
    fontSize: 19,
    fontWeight: "800",
    color: "#1B263B",
    paddingHorizontal: 18,
    marginBottom: 10,
    letterSpacing: -0.3,
  },
  vitrinaRow: { paddingHorizontal: 18, gap: 12, marginBottom: 18 },
  vitrinaCard: { width: 170, height: 115, borderRadius: 16, overflow: "hidden", backgroundColor: "#DDD" },
  vitrinaImg: { width: "100%", height: "100%" },
  vitrinaOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 10,
    backgroundColor: "rgba(0,0,0,0.48)",
  },
  vitrinaRegion: { color: "#FFDD00", fontSize: 10, fontWeight: "700" },
  vitrinaNombre: { color: "#FFF", fontSize: 14, fontWeight: "800" },
  misRecetasHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingRight: 18,
    marginBottom: 4,
  },
  btnNuevaInline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#2D6A4F",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  btnNuevaInlineTxt: { color: "#FFF", fontWeight: "700", fontSize: 13 },
  vacioBox: { alignItems: "center", padding: 36 },
  vacio: { textAlign: "center", color: "#52796F", marginTop: 10, fontSize: 15, lineHeight: 21 },
  card: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 18,
    marginBottom: 16,
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#EAE7E1",
    elevation: 3,
  },
  cardImg: { width: "100%", height: 170 },
  badgeCategoria: {
    position: "absolute",
    top: 12,
    left: 12,
    backgroundColor: "rgba(27, 67, 50, 0.9)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeCategoriaTxt: { color: "#FFF", fontSize: 11, fontWeight: "700" },
  btnEstrella: {
    position: "absolute",
    top: 10,
    right: 12,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.94)",
    alignItems: "center",
    justifyContent: "center",
    elevation: 3,
  },
  cardBody: { padding: 14 },
  cardTitulo: { fontSize: 18, fontWeight: "800", color: "#1B263B", letterSpacing: -0.2 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 6 },
  metaTxt: { fontSize: 13, color: "#52796F", fontWeight: "600", flexShrink: 1 },
  metaDot: { color: "#ADB5BD", marginHorizontal: 2 },
  accionesRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#F1EFEA",
    marginTop: 12,
    paddingTop: 10,
  },
  accionBtn: { flexDirection: "row", alignItems: "center", gap: 5, paddingVertical: 4, paddingHorizontal: 8 },
  accionTxt: { fontSize: 13, fontWeight: "700", color: "#1B4332" },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 22,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#2D6A4F",
    alignItems: "center",
    justifyContent: "center",
    elevation: 6,
  },
});
