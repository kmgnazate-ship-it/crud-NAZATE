import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: "#1B4332" },
        headerTintColor: "#FFFFFF",
        headerTitleStyle: { fontWeight: "bold" },
      }}
    >
      <Stack.Screen name="login" options={{ title: "Proyecto CRUD - Acceso", headerBackVisible: false }} />
      <Stack.Screen name="index" options={{ title: "Proyecto CRUD" }} />
      <Stack.Screen name="recetas/crear" options={{ title: "Nuevo Registro" }} />
      <Stack.Screen name="recetas/[id]" options={{ title: "Editar Registro" }} />
    </Stack>
  );
}