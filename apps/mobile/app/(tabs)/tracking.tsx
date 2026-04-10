import { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, Switch, Alert, ActivityIndicator, ScrollView, RefreshControl } from "react-native";
import * as Location from "expo-location";
import { api } from "../../lib/api";
import { getSocket } from "../../lib/socket";

export default function TrackingScreen() {
  const [tracking, setTracking] = useState(false);
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [sentCount, setSentCount] = useState(0);
  const [vehicleId, setVehicleId] = useState<string | null>(null);
  const [shipmentCode, setShipmentCode] = useState<string | null>(null);
  const [loadingVehicle, setLoadingVehicle] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadVehicle = useCallback(async () => {
    try {
      const { data } = await api.get("/auth/me/vehicle");
      if (data.vehicle) {
        setVehicleId(data.vehicle.id);
        setShipmentCode(data.shipment?.code ?? data.vehicle.plate);
      }
    } catch {
      // silencioso
    } finally {
      setLoadingVehicle(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadVehicle();
  }, [loadVehicle]);

  // Atualiza quando um frete novo é criado/atualizado
  useEffect(() => {
    const s = getSocket();
    s.on("shipment:update", loadVehicle);
    return () => { s.off("shipment:update", loadVehicle); };
  }, [loadVehicle]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadVehicle();
  }, [loadVehicle]);

  useEffect(() => {
    if (!tracking || !vehicleId) return;

    let subscription: Location.LocationSubscription | undefined;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permissão negada", "Precisamos do GPS para rastrear.");
        setTracking(false);
        return;
      }

      subscription = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, timeInterval: 5000, distanceInterval: 10 },
        async (loc) => {
          setLocation(loc);
          try {
            await api.post("/tracking/location", {
              vehicleId,
              lat: loc.coords.latitude,
              lng: loc.coords.longitude,
              speed: (loc.coords.speed ?? 0) * 3.6,
              heading: loc.coords.heading ?? 0,
            });
            setSentCount((c) => c + 1);
          } catch {
            // falha silenciosa — tenta na próxima iteração
          }
        }
      );
    })();

    return () => subscription?.remove();
  }, [tracking, vehicleId]);

  if (loadingVehicle) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2563eb" />}
    >
      <View style={styles.card}>
        <Text style={styles.title}>Rastreamento GPS</Text>
        <Text style={styles.subtitle}>
          Quando ativo, sua localização é enviada a cada 5s para o backend.
        </Text>

        {vehicleId ? (
          <Text style={styles.vehicleInfo}>🚛 Frete: {shipmentCode}</Text>
        ) : (
          <Text style={styles.noVehicle}>Nenhum frete ativo com veículo atribuído.</Text>
        )}

        <View style={styles.row}>
          <Text style={styles.label}>Compartilhar localização</Text>
          <Switch
            value={tracking}
            onValueChange={(val) => {
              if (val && !vehicleId) {
                Alert.alert("Atenção", "Nenhum veículo encontrado para rastrear.");
                return;
              }
              setTracking(val);
            }}
            trackColor={{ true: "#2563eb" }}
          />
        </View>

        {location && (
          <View style={styles.locationBox}>
            <Text style={styles.locationLabel}>📍 Posição atual</Text>
            <Text style={styles.locationText}>
              Lat: {location.coords.latitude.toFixed(5)}
            </Text>
            <Text style={styles.locationText}>
              Lng: {location.coords.longitude.toFixed(5)}
            </Text>
            <Text style={styles.locationText}>
              Velocidade: {((location.coords.speed ?? 0) * 3.6).toFixed(0)} km/h
            </Text>
            <Text style={styles.counter}>{sentCount} atualizações enviadas</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f3f4f6", padding: 16 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  card: { backgroundColor: "white", padding: 20, borderRadius: 12 },
  title: { fontSize: 22, fontWeight: "bold", color: "#111827" },
  subtitle: { fontSize: 13, color: "#6b7280", marginTop: 4, marginBottom: 12 },
  vehicleInfo: { fontSize: 14, color: "#2563eb", fontWeight: "600", marginBottom: 12 },
  noVehicle: { fontSize: 14, color: "#9ca3af", marginBottom: 12 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "#f3f4f6",
  },
  label: { fontSize: 16, color: "#374151" },
  locationBox: { marginTop: 12, padding: 16, backgroundColor: "#eff6ff", borderRadius: 8 },
  locationLabel: { fontWeight: "600", color: "#1d4ed8", marginBottom: 8 },
  locationText: { fontSize: 14, color: "#1e3a8a", fontFamily: "monospace" },
  counter: { marginTop: 8, fontSize: 12, color: "#2563eb", fontWeight: "600" },
});
