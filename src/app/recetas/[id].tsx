import { esSesionExpirada } from "../../core/api/apiClient";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { notificarLocal, solicitarPermiso, vibrarExito } from "../../core/perifericos/permisosTelefono";
import { actualizarReceta } from "../../modules/recetas/application/usecases/actualizarReceta";
import { eliminarReceta } from "../../modules/recetas/application/usecases/eliminarReceta";
import { obtenerReceta } from "../../modules/recetas/application/usecases/obtenerReceta";
import type { Coordenada } from "../../modules/recetas/domain/entities/Receta";
import { validarReceta, type ErroresReceta } from "../../modules/recetas/domain/rules/validarReceta";
import { RecetaRepositoryDjango } from "../../modules/recetas/infrastructure/repositories/RecetaRepositoryDjango";

const repo = new RecetaRepositoryDjango();

export default function EditarRecetaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [nombre, setNombre] = useState("");
  const [categoria, setCategoria] = useState("");
  const [tiempo, setTiempo] = useState("");
  const [ingredientes, setIngredientes] = useState("");
  const [fotoUri, setFotoUri] = useState<string>();
  const [coordenada, setCoordenada] = useState<Coordenada>({ latitud: 0, longitud: 0 });
  const [errores, setErrores] = useState<ErroresReceta>({});
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!id) return;
    obtenerReceta(repo, String(id))
      .then((r) => {
        if (!r) return router.back();
        setNombre(r.nombre);
        setCategoria(r.categoria);
        setTiempo(r.tiempo);
        setIngredientes(r.ingredientes);
        setFotoUri(r.foto);
        if (r.coordenada) setCoordenada(r.coordenada);
      })
      .catch((e: any) => Alert.alert("Error", e.message ?? "No se pudo cargar"))
      .finally(() => setCargando(false));
  }, [id]);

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

  const handleActualizar = async () => {
    const val = validarReceta({ nombre, categoria, tiempo, ingredientes });
    if (!val.valido) return setErrores(val.errores);

    try {
      setGuardando(true);
      await actualizarReceta(repo, String(id), {
        ...val.limpio,
        coordenada,
        fotoLocalUri: fotoUri,
      });
      await vibrarExito();
      await notificarLocal("Receta actualizada", `"${nombre.trim()}" se actualizó correctamente.`);
      router.back();
    } catch (e: any) {
      if (esSesionExpirada(e)) return;
      Alert.alert("Error", e.message ?? "No se pudo actualizar");
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminar = () => {
    Alert.alert(
      "Borrar receta",
      `¿Estás seguro de borrar "${nombre}"? Esta acción no se puede deshacer.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Sí, borrar",
          style: "destructive",
          onPress: async () => {
            try {
              setGuardando(true);
              await eliminarReceta(repo, String(id));
              await vibrarExito();
              await notificarLocal("Receta eliminada", `"${nombre.trim()}" fue borrada.`);
              router.replace("/");
            } catch (e: any) {
              if (esSesionExpirada(e)) return;
              Alert.alert("Error", e.message ?? "No se pudo eliminar la receta");
            } finally {
              setGuardando(false);
            }
          },
        },
      ]
    );
  };

  if (cargando) return <ActivityIndicator size="large" color="#1B4332" style={{ marginTop: 40 }} />;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.label}>Nombre</Text>
      <TextInput style={styles.input} value={nombre} onChangeText={setNombre} />
      {errores.nombre && <Text style={styles.error}>{errores.nombre}</Text>}

      <Text style={styles.label}>Categoría</Text>
      <TextInput style={styles.input} value={categoria} onChangeText={setCategoria} />
      {errores.categoria && <Text style={styles.error}>{errores.categoria}</Text>}

      <Text style={styles.label}>Tiempo</Text>
      <TextInput style={styles.input} value={tiempo} onChangeText={setTiempo} />
      {errores.tiempo && <Text style={styles.error}>{errores.tiempo}</Text>}

      <Text style={styles.label}>Ingredientes</Text>
      <TextInput style={[styles.input, styles.area]} multiline value={ingredientes} onChangeText={setIngredientes} />
      {errores.ingredientes && <Text style={styles.error}>{errores.ingredientes}</Text>}

      <View style={styles.fila}>
        <Pressable style={styles.btnSec} onPress={elegirGaleria}><Text style={styles.btnSecTxt}>🖼️ Cambiar foto</Text></Pressable>
        <Pressable style={styles.btnSec} onPress={usarGps}><Text style={styles.btnSecTxt}>📍 Actualizar GPS</Text></Pressable>
      </View>

      {fotoUri && <Image source={{ uri: fotoUri }} style={styles.preview} />}
      {(coordenada.latitud !== 0 || coordenada.longitud !== 0) && (
        <Text style={styles.gps}>GPS: {coordenada.latitud.toFixed(4)}, {coordenada.longitud.toFixed(4)}</Text>
      )}

      <Pressable style={styles.boton} onPress={handleActualizar} disabled={guardando}>
        <Text style={styles.botonTxt}>{guardando ? "Guardando..." : "Guardar Cambios"}</Text>
      </Pressable>

      <Pressable style={styles.botonBorrar} onPress={handleEliminar} disabled={guardando}>
        <Text style={styles.botonTxt}>🗑️ Borrar Receta</Text>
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
  fila: { flexDirection: "row", gap: 8, marginTop: 12 },
  btnSec: { flex: 1, backgroundColor: "#E9F5EE", borderWidth: 1, borderColor: "#52796F", padding: 10, borderRadius: 8, alignItems: "center" },
  btnSecTxt: { color: "#1B4332", fontWeight: "600", fontSize: 13 },
  preview: { width: "100%", height: 150, borderRadius: 8, marginTop: 10 },
  gps: { marginTop: 6, color: "#2D6A4F", fontWeight: "600", fontSize: 12 },
  boton: { backgroundColor: "#2D6A4F", padding: 14, borderRadius: 10, alignItems: "center", marginTop: 20 },
  botonBorrar: { backgroundColor: "#C1121F", padding: 14, borderRadius: 10, alignItems: "center", marginTop: 12 },
  botonTxt: { color: "#FFF", fontWeight: "bold", fontSize: 16 },
});
