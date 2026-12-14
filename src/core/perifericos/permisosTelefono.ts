import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { Alert, Linking, PermissionsAndroid, Platform } from "react-native";

function mostrarAvisoPermiso(nombrePermiso: string) {
  Alert.alert(
    `Permiso de ${nombrePermiso} requerido`,
    `Esta aplicación requiere permiso de ${nombrePermiso.toLowerCase()} en este teléfono para usar esta función.`,
    [
      { text: "Cancelar", style: "cancel" },
      { text: "Abrir Ajustes", onPress: () => Linking.openSettings() },
    ]
  );
}

export async function solicitarPermisoCamara(): Promise<boolean> {
  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  if (status !== "granted") {
    mostrarAvisoPermiso("Cámara");
    return false;
  }
  return true;
}

export async function solicitarPermisoGaleria(): Promise<boolean> {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== "granted") {
    mostrarAvisoPermiso("Galería / Fotos");
    return false;
  }
  return true;
}

export async function solicitarPermisoGPS(): Promise<boolean> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== "granted") {
    mostrarAvisoPermiso("Ubicación (GPS)");
    return false;
  }
  return true;
}

export async function solicitarPermisoBluetooth(): Promise<boolean> {
  if (Platform.OS !== "android") {
    Alert.alert("Bluetooth", "Permiso de Bluetooth listo en este dispositivo.");
    return true;
  }

  const sdk = Number(Platform.Version);
  if (sdk >= 31) {
    const res = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
    ]);
    const concedido =
      res["android.permission.BLUETOOTH_SCAN"] === PermissionsAndroid.RESULTS.GRANTED &&
      res["android.permission.BLUETOOTH_CONNECT"] === PermissionsAndroid.RESULTS.GRANTED;

    if (!concedido) {
      mostrarAvisoPermiso("Bluetooth / Dispositivos cercanos");
      return false;
    }
    return true;
  } else {
    const res = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      {
        title: "Permiso de Bluetooth requerido",
        message: "Proyecto CRUD requiere permiso de Bluetooth / Ubicación en este teléfono.",
        buttonPositive: "Permitir",
        buttonNegative: "Denegar",
      }
    );
    if (res !== PermissionsAndroid.RESULTS.GRANTED) {
      mostrarAvisoPermiso("Bluetooth");
      return false;
    }
    return true;
  }
}
