import { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, RefreshControl } from "react-native";
import { useAuth } from "../../lib/auth";
import { api } from "../../lib/api";
import { getSocket } from "../../lib/socket";

export default function HomeScreen() {
  const { user } = useAuth();
  const [driver, setDriver] = useState<any>(null);
  const [shipments, setShipments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [driversRes, shipmentsRes] = await Promise.all([
        api.get("/drivers"),
        api.get("/shipments"),
      ]);
      const firstDriver = driversRes.data.drivers[0] ?? null;
      const activeShipments = shipmentsRes.data.shipments.filter(
        (s: any) => s.status === "IN_TRANSIT" || s.status === "PENDING" || s.status === "DELAYED"
      );
      setDriver(firstDriver);
      setShipments(activeShipments);
    } catch {
      // silencioso — mostra UI parcial
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Atualiza em tempo real quando frete é criado/atualizado
  useEffect(() => {
    const s = getSocket();
    s.on("shipment:update", loadData);
    return () => { s.off("shipment:update", loadData); };
  }, [loadData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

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
        <Text style={styles.greeting}>
          Olá, {driver?.name ?? user?.name ?? "Motorista"} 👋
        </Text>
        <Text style={styles.subtitle}>Bem-vindo ao QryptaOps Driver</Text>
      </View>

      <View style={styles.pointsCard}>
        <Text style={styles.pointsLabel}>⭐ Seus pontos</Text>
        <Text style={styles.pointsValue}>{driver?.points ?? 0}</Text>
        <Text style={styles.pointsHint}>+50 pts a cada entrega no prazo</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📦 Fretes ativos ({shipments.length})</Text>
        {shipments.length > 0 ? (
          shipments.map((s) => (
            <View key={s.id} style={styles.shipmentCard}>
              <Text style={styles.shipmentCode}>{s.code}</Text>
              <Text style={styles.shipmentRoute}>
                {s.origin} → {s.destination}
              </Text>
              <Text style={[styles.shipmentStatus, statusColor(s.status)]}>
                {statusLabel(s.status)}
              </Text>
              {s.estimatedEta && (
                <Text style={styles.shipmentEta}>
                  ⏱ ETA:{" "}
                  {new Date(s.estimatedEta).toLocaleTimeString("pt-BR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </Text>
              )}
            </View>
          ))
        ) : (
          <View style={styles.shipmentCard}>
            <Text style={styles.empty}>Nenhum frete ativo no momento.</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

function statusLabel(status: string) {
  const labels: Record<string, string> = {
    IN_TRANSIT: "🚛 Em trânsito",
    PENDING: "⏳ Pendente",
    DELAYED: "⚠️ Atrasado",
    DELIVERED: "✅ Entregue",
  };
  return labels[status] ?? status;
}

function statusColor(status: string) {
  const colors: Record<string, object> = {
    IN_TRANSIT: { color: "#2563eb" },
    PENDING: { color: "#d97706" },
    DELAYED: { color: "#dc2626" },
    DELIVERED: { color: "#16a34a" },
  };
  return colors[status] ?? {};
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f3f4f6", padding: 16 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  card: { backgroundColor: "white", padding: 20, borderRadius: 12, marginBottom: 16 },
  greeting: { fontSize: 22, fontWeight: "bold", color: "#111827" },
  subtitle: { fontSize: 14, color: "#6b7280", marginTop: 4 },
  pointsCard: {
    backgroundColor: "#2563eb",
    padding: 24,
    borderRadius: 12,
    marginBottom: 16,
    alignItems: "center",
  },
  pointsLabel: { color: "#dbeafe", fontSize: 14 },
  pointsValue: { color: "white", fontSize: 48, fontWeight: "bold", marginVertical: 4 },
  pointsHint: { color: "#dbeafe", fontSize: 12 },
  section: { marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: "600", color: "#374151", marginBottom: 8 },
  shipmentCard: {
    backgroundColor: "white",
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: "#2563eb",
    marginBottom: 10,
  },
  shipmentCode: { fontSize: 18, fontWeight: "bold", color: "#111827" },
  shipmentRoute: { fontSize: 14, color: "#6b7280", marginTop: 4 },
  shipmentStatus: { fontSize: 14, marginTop: 6, fontWeight: "600" },
  shipmentEta: { fontSize: 14, color: "#2563eb", marginTop: 4, fontWeight: "600" },
  empty: { color: "#9ca3af", fontSize: 14 },
});
