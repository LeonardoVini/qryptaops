import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import * as Location from "expo-location";
import { api } from "../../lib/api";
import { getSocket } from "../../lib/socket";

const EVENT_TYPES = [
  { type: "PICKUP", label: "📦 Coleta", color: "#2563eb" },
  { type: "CHECKPOINT", label: "📍 Checkpoint", color: "#0891b2" },
  { type: "HANDOFF", label: "🤝 Troca de Motorista", color: "#9333ea" },
  { type: "DELIVERY", label: "🏁 Entrega Final", color: "#16a34a" },
];

export default function CustodyScreen() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [lastEvent, setLastEvent] = useState<string | null>(null);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [shipments, setShipments] = useState<any[]>([]);
  const [selectedDriver, setSelectedDriver] = useState<string | null>(null);
  const [selectedShipment, setSelectedShipment] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [driversRes, shipmentsRes] = await Promise.all([
        api.get("/drivers"),
        api.get("/shipments"),
      ]);
      const activeShipments = shipmentsRes.data.shipments.filter(
        (s: any) => s.status === "IN_TRANSIT" || s.status === "PENDING"
      );
      setDrivers(driversRes.data.drivers);
      setShipments(activeShipments);
      if (!selectedDriver && driversRes.data.drivers.length > 0)
        setSelectedDriver(driversRes.data.drivers[0].id);
      if (!selectedShipment && activeShipments.length > 0)
        setSelectedShipment(activeShipments[0].id);
    } catch {
      Alert.alert("Erro", "Não foi possível carregar os dados.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedDriver, selectedShipment]);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const s = getSocket();
    s.on("shipment:update", loadData);
    return () => { s.off("shipment:update", loadData); };
  }, [loadData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const registerEvent = async (type: string, label: string) => {
    if (!selectedDriver || !selectedShipment) {
      Alert.alert("Atenção", "Selecione um motorista e um frete.");
      return;
    }
    setRegistering(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permissão necessária", "Habilite o GPS.");
        return;
      }
      const loc = await Location.getCurrentPositionAsync({});

      await api.post("/custody", {
        shipmentId: selectedShipment,
        driverId: selectedDriver,
        type,
        location: `${loc.coords.latitude.toFixed(4)}, ${loc.coords.longitude.toFixed(4)}`,
        lat: loc.coords.latitude,
        lng: loc.coords.longitude,
      });

      setLastEvent(label);
      Alert.alert("✅ Registrado", `${label} registrado com sucesso!`);
    } catch {
      Alert.alert("Erro", "Não foi possível registrar o evento.");
    } finally {
      setRegistering(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2563eb" />}
    >
      <View style={styles.card}>
        <Text style={styles.title}>Cadeia de Custódia</Text>
        <Text style={styles.subtitle}>
          Registre cada etapa da carga. Cada evento captura GPS + timestamp.
        </Text>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Motorista</Text>
        {drivers.map((d) => (
          <TouchableOpacity
            key={d.id}
            style={[styles.option, selectedDriver === d.id && styles.optionSelected]}
            onPress={() => setSelectedDriver(d.id)}
          >
            <Text style={[styles.optionText, selectedDriver === d.id && styles.optionTextSelected]}>
              {d.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Frete Ativo</Text>
        {shipments.length === 0 ? (
          <Text style={styles.empty}>Nenhum frete ativo.</Text>
        ) : (
          shipments.map((s) => (
            <TouchableOpacity
              key={s.id}
              style={[styles.option, selectedShipment === s.id && styles.optionSelected]}
              onPress={() => setSelectedShipment(s.id)}
            >
              <Text style={[styles.optionText, selectedShipment === s.id && styles.optionTextSelected]}>
                {s.code} — {s.origin} → {s.destination}
              </Text>
            </TouchableOpacity>
          ))
        )}
      </View>

      <View style={styles.buttons}>
        {EVENT_TYPES.map((ev) => (
          <TouchableOpacity
            key={ev.type}
            style={[
              styles.eventButton,
              { backgroundColor: ev.color },
              (!selectedDriver || !selectedShipment || registering) && styles.buttonDisabled,
            ]}
            onPress={() => registerEvent(ev.type, ev.label)}
            disabled={!selectedDriver || !selectedShipment || registering}
          >
            {registering ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.eventButtonText}>{ev.label}</Text>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {lastEvent && (
        <View style={styles.successBox}>
          <Text style={styles.successText}>✓ Último registro: {lastEvent}</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f3f4f6", padding: 16 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  card: { backgroundColor: "white", padding: 20, borderRadius: 12, marginBottom: 16 },
  title: { fontSize: 22, fontWeight: "bold", color: "#111827" },
  subtitle: { fontSize: 13, color: "#6b7280", marginTop: 4 },
  sectionCard: { backgroundColor: "white", padding: 16, borderRadius: 12, marginBottom: 12 },
  sectionTitle: { fontSize: 14, fontWeight: "600", color: "#374151", marginBottom: 8 },
  option: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    marginBottom: 6,
  },
  optionSelected: { backgroundColor: "#eff6ff", borderColor: "#2563eb" },
  optionText: { fontSize: 14, color: "#374151" },
  optionTextSelected: { color: "#1d4ed8", fontWeight: "600" },
  empty: { color: "#9ca3af", fontSize: 14 },
  buttons: { gap: 12, marginBottom: 12 },
  eventButton: { padding: 18, borderRadius: 12, alignItems: "center", marginBottom: 4 },
  buttonDisabled: { opacity: 0.5 },
  eventButtonText: { color: "white", fontSize: 16, fontWeight: "600" },
  successBox: { padding: 16, backgroundColor: "#dcfce7", borderRadius: 8, marginBottom: 24 },
  successText: { color: "#166534", fontWeight: "600" },
});
