import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  Alert,
  ActivityIndicator,
  ScrollView,
  RefreshControl,
} from "react-native";
import { api } from "../../lib/api";
import { getSocket } from "../../lib/socket";

export default function IncidentScreen() {
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [classifying, setClassifying] = useState(false);
  const [saving, setSaving] = useState(false);
  const [classification, setClassification] = useState<any>(null);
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
        (s: any) => s.status === "IN_TRANSIT" || s.status === "PENDING" || s.status === "DELAYED"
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

  const classify = async () => {
    Keyboard.dismiss();
    if (description.length < 10) {
      Alert.alert("Atenção", "Descreva a ocorrência com mais detalhes.");
      return;
    }
    setClassifying(true);
    setClassification(null);
    try {
      const { data } = await api.post("/incidents/classify", { description });
      setClassification(data);
    } catch {
      Alert.alert("Erro", "Falha ao classificar ocorrência.");
    } finally {
      setClassifying(false);
    }
  };

  const save = async () => {
    if (!selectedDriver || !selectedShipment) {
      Alert.alert("Atenção", "Selecione um motorista e um frete.");
      return;
    }
    if (!classification) {
      Alert.alert("Atenção", "Classifique a ocorrência primeiro.");
      return;
    }
    setSaving(true);
    try {
      await api.post("/incidents", {
        shipmentId: selectedShipment,
        driverId: selectedDriver,
        description,
      });
      Alert.alert("✅ Registrado", "Ocorrência registrada com sucesso!");
      setDescription("");
      setClassification(null);
    } catch {
      Alert.alert("Erro", "Não foi possível registrar a ocorrência.");
    } finally {
      setSaving(false);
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
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <ScrollView
          style={styles.container}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2563eb" />}
        >
          <View style={styles.card}>
            <Text style={styles.title}>Reportar Ocorrência</Text>
            <Text style={styles.subtitle}>
              Descreva o problema. A IA classifica automaticamente.
            </Text>
            <TextInput
              style={styles.textarea}
              multiline
              numberOfLines={5}
              placeholder="Ex.: Pneu furado na BR-116 km 230..."
              value={description}
              onChangeText={setDescription}
            />
            <TouchableOpacity
              style={styles.classifyButton}
              onPress={classify}
              disabled={classifying}
            >
              {classifying ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={styles.buttonText}>Classificar com IA</Text>
              )}
            </TouchableOpacity>

            {classification && (
              <View style={styles.resultBox}>
                <Text style={styles.resultLabel}>🎯 Classificação</Text>
                <Text style={styles.resultText}>
                  Categoria: <Text style={styles.bold}>{classification.category}</Text>
                </Text>
                <Text style={styles.resultText}>
                  Severidade: <Text style={styles.bold}>{classification.severity}</Text>
                </Text>
                <Text style={styles.resultText}>
                  Confiança:{" "}
                  <Text style={styles.bold}>
                    {(classification.confidence * 100).toFixed(0)}%
                  </Text>
                </Text>
              </View>
            )}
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
            <Text style={styles.sectionTitle}>Frete</Text>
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

          <TouchableOpacity
            style={[
              styles.saveButton,
              (!classification || saving) && styles.buttonDisabled,
            ]}
            onPress={save}
            disabled={!classification || saving}
          >
            {saving ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.buttonText}>Registrar Ocorrência</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f3f4f6", padding: 16 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  card: { backgroundColor: "white", padding: 20, borderRadius: 12, marginBottom: 12 },
  title: { fontSize: 22, fontWeight: "bold", color: "#111827" },
  subtitle: { fontSize: 13, color: "#6b7280", marginTop: 4, marginBottom: 16 },
  textarea: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    minHeight: 100,
    textAlignVertical: "top",
  },
  classifyButton: {
    backgroundColor: "#2563eb",
    padding: 14,
    borderRadius: 8,
    marginTop: 12,
    alignItems: "center",
  },
  resultBox: {
    marginTop: 12,
    padding: 16,
    backgroundColor: "#eff6ff",
    borderRadius: 8,
  },
  resultLabel: { fontWeight: "600", color: "#1d4ed8", marginBottom: 8, fontSize: 16 },
  resultText: { fontSize: 14, color: "#1e3a8a", marginVertical: 2 },
  bold: { fontWeight: "bold" },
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
  saveButton: {
    backgroundColor: "#16a34a",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 32,
  },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: "white", fontSize: 16, fontWeight: "600" },
});
