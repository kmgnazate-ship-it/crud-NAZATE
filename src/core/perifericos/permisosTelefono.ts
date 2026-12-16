import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import * as Notifications from "expo-notifications";
import { Alert, Linking } from "react-native";

export type TipoPermiso = "camara" | "galeria" | "gps" | "notificaciones";

const MENSAJE_PREVIO: Record<TipoPermiso, { titulo: string; detalle: string }> = {
  camara: {
    titulo: "Habilitar Cámara",
    detalle: "Para habilitar esta opción y tomar fotos de tus platos, debes aceptar el permiso de cámara. Si no aceptas, se cerrará esta acción.",
  },
  galeria: {
    titulo: "Habilitar Galería",
    detalle: "Para habilitar esta opción y elegir una foto de tu galería, debes aceptar el permiso de fotos. Si no aceptas, se cerrará esta acción.",
  },
  gps: {
    titulo: "Habilitar Ubicación GPS",
    detalle: "Para habilitar esta opción y guardar dónde preparaste la receta, debes aceptar el permiso de ubicación. Si no aceptas, se cerrará esta acción.",
  },
  notificaciones: {
    titulo: "Habilitar Notificaciones",
    detalle: "Para habilitar avisos cuando guardes o elimines recetas, acepta el permiso de notificaciones.",
  },
};

function confirmarAntesDeSolicitar(tipo: TipoPermiso): Promise<boolean> {
  const info = MENSAJE_PREVIO[tipo];
  return new Promise((resolve) => {
    Alert.alert(
      info.titulo,
      info.detalle,
      [
        {
          text: "No aceptar",
          style: "cancel",
          onPress: () => resolve(false),
        },
        {
          text: "Aceptar",
          onPress: () => resolve(true),
        },
      ],
      { cancelable: false }
    );
  });
}

export async function solicitarPermiso(tipo: TipoPermiso): Promise<boolean> {
  try {
    // 1. Mostrar siempre aviso previo claro antes de abrir Galería, Cámara o GPS
    const usuarioAceptoAviso = await confirmarAntesDeSolicitar(tipo);
    if (!usuarioAceptoAviso) {
      return false;
    }

    // 2. Solicitar el permiso nativo del sistema
    let status: string = "denied";
    let canAskAgain = true;

    if (tipo === "camara") {
      const res = await ImagePicker.requestCameraPermissionsAsync();
      status = res.status;
      canAskAgain = res.canAskAgain;
    } else if (tipo === "galeria") {
      const res = await ImagePicker.requestMediaLibraryPermissionsAsync();
      status = res.status;
      canAskAgain = res.canAskAgain;
    } else if (tipo === "gps") {
      const res = await Location.requestForegroundPermissionsAsync();
      status = res.status;
      canAskAgain = res.canAskAgain;
    } else if (tipo === "notificaciones") {
      const res = await Notifications.requestPermissionsAsync();
      status = res.status;
      canAskAgain = res.canAskAgain;
    }

    if (status === "granted") return true;

    // 3. Si el sistema denegó o bloqueó el permiso, avisar y cerrar la acción sin errores
    if (!canAskAgain) {
      Alert.alert(
        "Opción cerrada",
        "El permiso está bloqueado en los ajustes del teléfono. Puedes habilitarlo en Ajustes si deseas usar esta función.",
        [
          { text: "Cerrar", style: "cancel" },
          { text: "Ir a Ajustes", onPress: () => Linking.openSettings() },
        ]
      );
    } else {
      Alert.alert(
        "Opción cerrada",
        "No aceptaste el permiso necesario, por lo que se cerró esta opción."
      );
    }

    return false;
  } catch {
    return false;
  }
}

export async function vibrarExito(): Promise<void> {
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {}
}

export async function notificarLocal(titulo: string, cuerpo: string): Promise<void> {
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title: titulo, body: cuerpo },
      trigger: null,
    });
  } catch {}
}