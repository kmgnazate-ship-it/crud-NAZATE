import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { notificarLocal, solicitarPermiso, vibrarExito } from "../../core/perifericos/permisosTelefono";
import { crearReceta } from "../../modules/recetas/application/usecases/crearReceta";
import type { Coordenada } from "../../modules/recetas/domain/entities/Receta";
import type { ErroresReceta } from "../../modules/recetas/domain/rules/validarReceta";
import { RecetaRepositoryDjango } from "../../modules/recetas/infrastructure/repositories/RecetaRepositoryDjango";

const repo = new RecetaRepositoryDjango();

export default function CrearRecetaScreen() {
  const [nombre, setNombre] = useState("");
  const [categoria, setCategoria] = useState("");
  const [tiempo, setTiempo] = useState("");
  const [ingredientes, setIngredientes] = useState("");
  const [fotoUri, setFotoUri] = useState<string>();
  const [coordenada, setCoordenada] = useState<Coordenada>({ latitud: 0, longitud: 0 });
  const [errores, setErrores] = useState<ErroresReceta>({});
  const [guardando, setGuardando] = useState(false);

  const tomarFoto = async () => {
    if (!(await solicitarPermiso("camara"))) return;
    const res = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.5 });
    if (!res.canceled && res.assets[0]) setFotoUri(res.assets[0].uri);
  };

  const elegirGaleria = async () => {
    if (!(await solicitarPermiso("galeria"))) return;
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.5 });
    if (!res.canceled && res.assets[0]) setFotoUri(res.assets[0].uri);
  };

  const usarGps = async () => {
    if (!(await solicitarPermiso("gps"))) return;
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    setCoordenada({ latitud: pos.coords.latitude, longitud: pos.coords.longitude });
    await vibrarExito();
  };

  const handleGuardar = async () => {
    try {
      setGuardando(true);
      const res = await crearReceta(repo, { nombre, categoria, tiempo, ingredientes, coordenada, fotoLocalUri: fotoUri });
      if (!res.ok) return setErrores(res.errores);
      await vibrarExito();
      await notificarLocal("Receta guardada", `"${nombre.trim()}" registrada correctamente.`);
      router.back();
    } catch (e: any) {
      Alert.alert("Error", e.message ?? "No se pudo guardar");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.label}>Nombre</Text>
      <TextInput style={styles.input} placeholder="Ej. Encebollado" value={nombre} onChangeText={setNombre} />
      {errores.nombre && <Text style={styles.error}>{errores.nombre}</Text>}

      <Text style={styles.label}>Categoría</Text>
      <TextInput style={styles.input} placeholder="Ej. Sopa, Postre" value={categoria} onChangeText={setCategoria} />
      {errores.categoria && <Text style={styles.error}>{errores.categoria}</Text>}

      <Text style={styles.label}>Tiempo</Text>
      <TextInput style={styles.input} placeholder="Ej. 30 min" value={tiempo} onChangeText={setTiempo} />
      {errores.tiempo && <Text style={styles.error}>{errores.tiempo}</Text>}

      <Text style={styles.label}>Ingredientes</Text>
      <TextInput style={[styles.input, styles.area]} multiline value={ingredientes} onChangeText={setIngredientes} />
      {errores.ingredientes && <Text style={styles.error}>{errores.ingredientes}</Text>}

      <Text style={styles.label}>Foto y GPS</Text>
      <View style={styles.fila}>
        <Pressable style={styles.btnSec} onPress={tomarFoto}><Text style={styles.btnSecTxt}>📷 Cámara</Text></Pressable>
        <Pressable style={styles.btnSec} onPress={elegirGaleria}><Text style={styles.btnSecTxt}>🖼️ Galería</Text></Pressable>
        <Pressable style={styles.btnSec} onPress={usarGps}><Text style={styles.btnSecTxt}>📍 GPS</Text></Pressable>
      </View>

      {fotoUri && <Image source={{ uri: fotoUri }} style={styles.preview} />}
      {(coordenada.latitud !== 0 || coordenada.longitud !== 0) && (
        <Text style={styles.gps}>GPS: {coordenada.latitud.toFixed(4)}, {coordenada.longitud.toFixed(4)}</Text>
      )}

      <Pressable style={styles.boton} onPress={handleGuardar} disabled={guardando}>
        <Text style={styles.botonTxt}>{guardando ? "Guardando..." : "Guardar Receta"}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: "#F6F8F7", flexGrow: 1 },
  label: { fontWeight: "600", marginTop: 10, marginBottom: 4, color: "#1B4332" },
  input: { backgroundColor: "#FFF", borderWidth: 1, borderColor: "#CCD5AE", borderRadius: 8, padding: 10 },
  area: { height: 80, textAlignVertical: "top" },
  error: { color: "#C1121F", fontSize: 12 },
  fila: { flexDirection: "row", gap: 8 },
  btnSec: { flex: 1, backgroundColor: "#E9F5EE", borderWidth: 1, borderColor: "#52796F", padding: 10, borderRadius: 8, alignItems: "center" },
  btnSecTxt: { color: "#1B4332", fontWeight: "600", fontSize: 13 },
  preview: { width: "100%", height: 150, borderRadius: 8, marginTop: 10 },
  gps: { marginTop: 6, color: "#2D6A4F", fontWeight: "600", fontSize: 12 },
  boton: { backgroundColor: "#2D6A4F", padding: 14, borderRadius: 10, alignItems: "center", marginTop: 20 },
  botonTxt: { color: "#FFF", fontWeight: "bold", fontSize: 16 },
});
