import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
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
import {
  solicitarPermisoCamara,
  solicitarPermisoGaleria,
  solicitarPermisoGPS,
} from "../../core/perifericos/permisosTelefono";
import type { Coordenada } from "../../modules/recetas/domain/entities/Receta";
import { validarReceta, type ErroresReceta } from "../../modules/recetas/domain/rules/validarReceta";
import { RecetaRepositorySupabase } from "../../modules/recetas/infrastructure/repositories/RecetaRepositorySupabase";

const repo = new RecetaRepositorySupabase();

export default function EditarRecetaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [nombre, setNombre] = useState("");
  const [categoria, setCategoria] = useState("");
  const [tiempo, setTiempo] = useState("");
  const [ingredientes, setIngredientes] = useState("");
  const [fotoUri, setFotoUri] = useState<string | undefined>(undefined);
  const [coordenada, setCoordenada] = useState<Coordenada>({ latitud: 0, longitud: 0 });
  const [errores, setErrores] = useState<ErroresReceta>({});
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    const cargarReceta = async () => {
      if (!id) return;
      try {
        const receta = await repo.obtenerPorId(String(id));
        if (!receta) {
          Alert.alert("No encontrada", "El registro ya no existe.");
          router.back();
          return;
        }
        setNombre(receta.nombre);
        setCategoria(receta.categoria);
        setTiempo(receta.tiempo);
        setIngredientes(receta.ingredientes);
        setFotoUri(receta.foto);
        if (receta.coordenada) setCoordenada(receta.coordenada);
      } catch (e: any) {
        Alert.alert("Error", e.message ?? "No se pudo cargar el registro");
      } finally {
        setCargando(false);
      }
    };
    cargarReceta();
  }, [id]);

  const tomarFoto = async () => {
    const ok = await solicitarPermisoCamara();
    if (!ok) return;
    const res = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.4 });
    if (!res.canceled && res.assets[0]) setFotoUri(res.assets[0].uri);
  };

  const elegirDeGaleria = async () => {
    const ok = await solicitarPermisoGaleria();
    if (!ok) return;
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.4 });
    if (!res.canceled && res.assets[0]) setFotoUri(res.assets[0].uri);
  };

  const obtenerUbicacion = async () => {
    const ok = await solicitarPermisoGPS();
    if (!ok) return;
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    setCoordenada({ latitud: pos.coords.latitude, longitud: pos.coords.longitude });
  };

  const handleActualizar = async () => {
    if (!id) return;
    const errs = validarReceta({ nombre, categoria, tiempo, ingredientes });
    if (Object.keys(errs).length > 0) {
      setErrores(errs);
      return;
    }

    try {
      setGuardando(true);
      await repo.actualizar({
        id: String(id),
        nombre: nombre.trim(),
        categoria: categoria.trim(),
        tiempo: tiempo.trim(),
        ingredientes: ingredientes.trim(),
        coordenada,
        foto: fotoUri,
      });
      router.back();
    } catch (e: any) {
      Alert.alert("Error", e.message ?? "No se pudo actualizar");
    } finally {
      setGuardando(false);
    }
  };

  if (cargando) {
    return (
      <View style={styles.centrado}>
        <ActivityIndicator size="large" color="#1B4332" />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.label}>Nombre</Text>
      <TextInput style={styles.input} value={nombre} onChangeText={setNombre} />
      {errores.nombre && <Text style={styles.error}>{errores.nombre}</Text>}

      <Text style={styles.label}>Categoría</Text>
      <TextInput style={styles.input} value={categoria} onChangeText={setCategoria} />
      {errores.categoria && <Text style={styles.error}>{errores.categoria}</Text>}

      <Text style={styles.label}>Tiempo de preparación</Text>
      <TextInput style={styles.input} value={tiempo} onChangeText={setTiempo} />
      {errores.tiempo && <Text style={styles.error}>{errores.tiempo}</Text>}

      <Text style={styles.label}>Descripción / Ingredientes</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        multiline
        numberOfLines={4}
        value={ingredientes}
        onChangeText={setIngredientes}
      />
      {errores.ingredientes && <Text style={styles.error}>{errores.ingredientes}</Text>}

      <Text style={styles.label}>Foto</Text>
      <View style={styles.filaBotones}>
        <Pressable style={styles.btnSecundario} onPress={tomarFoto}>
          <Text style={styles.btnSecundarioTexto}>📷 Cámara</Text>
        </Pressable>
        <Pressable style={styles.btnSecundario} onPress={elegirDeGaleria}>
          <Text style={styles.btnSecundarioTexto}>🖼️ Galería</Text>
        </Pressable>
      </View>
      {fotoUri && <Image source={{ uri: fotoUri }} style={styles.preview} />}

      <Text style={styles.label}>Ubicación GPS</Text>
      <Pressable style={styles.btnSecundario} onPress={obtenerUbicacion}>
        <Text style={styles.btnSecundarioTexto}>📍 Actualizar GPS</Text>
      </Pressable>
      {(coordenada.latitud !== 0 || coordenada.longitud !== 0) && (
        <Text style={styles.gpsTexto}>
          Lat: {coordenada.latitud.toFixed(5)} | Lon: {coordenada.longitud.toFixed(5)}
        </Text>
      )}

      <Pressable style={styles.boton} onPress={handleActualizar} disabled={guardando}>
        <Text style={styles.botonTexto}>
          {guardando ? "Actualizando..." : "Guardar Cambios"}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centrado: { flex: 1, justifyContent: "center", alignItems: "center" },
  container: { padding: 16, backgroundColor: "#F6F8F7", flexGrow: 1 },
  label: { fontWeight: "600", marginTop: 12, marginBottom: 4, color: "#1B4332" },
  input: {
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderColor: "#CCD5AE",
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
  },
  textArea: { height: 100, textAlignVertical: "top" },
  error: { color: "#C1121F", fontSize: 12, marginTop: 4 },
  filaBotones: { flexDirection: "row", gap: 10 },
  btnSecundario: {
    flex: 1,
    backgroundColor: "#E9F5EE",
    borderWidth: 1,
    borderColor: "#52796F",
    padding: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  btnSecundarioTexto: { color: "#1B4332", fontWeight: "600" },
  preview: { width: "100%", height: 180, borderRadius: 8, marginTop: 10 },
  gpsTexto: { marginTop: 6, color: "#2D6A4F", fontWeight: "600", fontSize: 13 },
  boton: {
    backgroundColor: "#2D6A4F",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 24,
  },
  botonTexto: { color: "#FFF", fontWeight: "bold", fontSize: 16 },
});