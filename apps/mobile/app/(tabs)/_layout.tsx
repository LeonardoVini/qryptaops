import { Tabs, Redirect } from "expo-router";
import { TouchableOpacity, Text, Alert } from "react-native";
import { useAuth } from "../../lib/auth";

export default function TabsLayout() {
  const { token, logout } = useAuth();

  if (!token) return <Redirect href="/login" />;

  const handleLogout = () => {
    Alert.alert("Sair", "Deseja sair da conta?", [
      { text: "Cancelar", style: "cancel" },
      { text: "Sair", style: "destructive", onPress: logout },
    ]);
  };

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: "#2563eb",
        headerStyle: { backgroundColor: "#2563eb" },
        headerTintColor: "#fff",
        headerRight: () => (
          <TouchableOpacity onPress={handleLogout} style={{ marginRight: 16 }}>
            <Text style={{ color: "#fff", fontSize: 14, fontWeight: "600" }}>Sair</Text>
          </TouchableOpacity>
        ),
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Início" }} />
      <Tabs.Screen name="tracking" options={{ title: "Trajeto" }} />
      <Tabs.Screen name="custody" options={{ title: "Custódia" }} />
      <Tabs.Screen name="incident" options={{ title: "Ocorrência" }} />
    </Tabs>
  );
}
