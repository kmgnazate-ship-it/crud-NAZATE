import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { router } from "expo-router";
import { useState } from "react";
import {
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
  solicitarPermisoBluetooth,
  solicitarPermisoCamara,
  solicitarPermisoGaleria,
  solicitarPermisoGPS,
} from "../../core/perifericos/permisosTelefono";
import { crearReceta } from "../../modules/recetas/application/usecases/crearReceta";
import type { Coordenada } from "../../modules/recetas/domain/entities/Receta";
import type { ErroresReceta } from "../../modules/recetas/domain/rules/validarReceta";
import { RecetaRepositorySupabase } from "../../modules/recetas/infrastructure/repositories/RecetaRepositorySupabase";

const repo = new RecetaRepositorySupabase();

export default function CrearRecetaScreen() {
  const [nombre, setNombre] = useState("");
  const [categoria, setCategoria] = useState("");
  const [tiempo, setTiempo] = useState("");
  const [ingredientes, setIngredientes] = useState("");
  const [fotoUri, setFotoUri] = useState<string | undefined>(undefined);
  const [coordenada, setCoordenada] = useState<Coordenada>({ latitud: 0, longitud: 0 });
  const [bluetoothActivo, setBluetoothActivo] = useState(false);
  const [errores, setErrores] = useState<ErroresReceta>({});
  const [guardando, setGuardando] = useState(false);

  const tomarFoto = async () => {
    const ok = await solicitarPermisoCamara();
    if (!ok) return;

    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      quality: 0.4,
    });
    if (!res.canceled && res.assets[0]) {
      setFotoUri(res.assets[0].uri);
    }
  };

  const elegirDeGaleria = async () => {
    const ok = await solicitarPermisoGaleria();
    if (!ok) return;

    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.4,
    });
    if (!res.canceled && res.assets[0]) {
      setFotoUri(res.assets[0].uri);
    }
  };

  const obtenerUbicacion = async () => {
    const ok = await solicitarPermisoGPS();
    if (!ok) return;

    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    setCoordenada({
      latitud: pos.coords.latitude,
      longitud: pos.coords.longitude,
    });
  };

  const verificarBluetooth = async () => {
    const ok = await solicitarPermisoBluetooth();
    if (ok) {
      setBluetoothActivo(true);
      Alert.alert("Bluetooth permitido", "Permiso de Bluetooth concedido en este teléfono.");
    }
  };

  const handleGuardar = async () => {
    try {
      setGuardando(true);
      const res = await crearReceta(repo, {
        nombre,
        categoria,
        tiempo,
        ingredientes,
        coordenada,
        fotoLocalUri: fotoUri,
      });

      if (!res.ok) {
        setErrores(res.errores);
        return;
      }

      router.back();
    } catch (e: any) {
      Alert.alert("Error", e.message ?? "No se pudo guardar el registro");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.label}>Nombre</Text>
      <TextInput
        style={styles.input}
        placeholder="Ej. Encebollado, Locro de papa"
        value={nombre}
        onChangeText={setNombre}
      />
      {errores.nombre && <Text style={styles.error}>{errores.nombre}</Text>}

      <Text style={styles.label}>Categoría</Text>
      <TextInput
        style={styles.input}
        placeholder="Ej. Sopa, Plato fuerte, Postre"
        value={categoria}
        onChangeText={setCategoria}
      />
      {errores.categoria && <Text style={styles.error}>{errores.categoria}</Text>}

      <Text style={styles.label}>Tiempo de preparación</Text>
      <TextInput
        style={styles.input}
        placeholder="Ej. 45 minutos"
        value={tiempo}
        onChangeText={setTiempo}
      />
      {errores.tiempo && <Text style={styles.error}>{errores.tiempo}</Text>}

      <Text style={styles.label}>Descripción / Ingredientes</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Escribe los detalles principales..."
        multiline
        numberOfLines={4}
        value={ingredientes}
        onChangeText={setIngredientes}
      />
      {errores.ingredientes && <Text style={styles.error}>{errores.ingredientes}</Text>}

      <Text style={styles.label}>Cámara y Galería</Text>
      <View style={styles.filaBotones}>
        <Pressable style={styles.btnSecundario} onPress={tomarFoto}>
          <Text style={styles.btnSecundarioTexto}>📷 Cámara</Text>
        </Pressable>
        <Pressable style={styles.btnSecundario} onPress={elegirDeGaleria}>
          <Text style={styles.btnSecundarioTexto}>🖼️ Galería</Text>
        </Pressable>
      </View>
      {fotoUri && <Image source={{ uri: fotoUri }} style={styles.preview} />}

      <Text style={styles.label}>Sensores del Teléfono (Bajo consumo)</Text>
      <View style={styles.filaBotones}>
        <Pressable style={styles.btnSecundario} onPress={obtenerUbicacion}>
          <Text style={styles.btnSecundarioTexto}>📍 GPS</Text>
        </Pressable>
        <Pressable style={styles.btnSecundario} onPress={verificarBluetooth}>
          <Text style={styles.btnSecundarioTexto}>
            {bluetoothActivo ? "🔵 BT Listo" : "🔵 Bluetooth"}
          </Text>
        </Pressable>
      </View>
      {(coordenada.latitud !== 0 || coordenada.longitud !== 0) && (
        <Text style={styles.gpsTexto}>
          Lat: {coordenada.latitud.toFixed(5)} | Lon: {coordenada.longitud.toFixed(5)}
        </Text>
      )}

      <Pressable style={styles.boton} onPress={handleGuardar} disabled={guardando}>
        <Text style={styles.botonTexto}>
          {guardando ? "Guardando..." : "Guardar Registro"}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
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

