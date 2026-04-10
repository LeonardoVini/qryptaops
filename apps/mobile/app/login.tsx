import { useState } from "react";
import { Redirect } from "expo-router";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
} from "react-native";
import { useAuth } from "../lib/auth";

export default function LoginScreen() {
  const { login, token } = useAuth();
  const [email, setEmail] = useState("joao@transportadora.com");
  const [password, setPassword] = useState("demo123");
  const [loading, setLoading] = useState(false);

  if (token) return <Redirect href="/(tabs)" />;

  const handleLogin = async () => {
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch {
      Alert.alert("Erro", "Email ou senha incorretos.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <View style={styles.container}>
      <Text style={styles.logo}>QryptaOps</Text>
      <Text style={styles.subtitle}>Driver App</Text>

      <View style={styles.form}>
        <TextInput
          style={styles.input}
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <TextInput
          style={styles.input}
          placeholder="Senha"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />
        <TouchableOpacity
          style={styles.button}
          onPress={handleLogin}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.buttonText}>Entrar</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.hint}>
          Demo: joao@transportadora.com / demo123
        </Text>
      </View>
      </View>
    </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1e40af",
    justifyContent: "center",
    padding: 32,
  },
  logo: {
    fontSize: 36,
    fontWeight: "bold",
    color: "white",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    color: "#93c5fd",
    textAlign: "center",
    marginBottom: 40,
  },
  form: {
    backgroundColor: "white",
    padding: 24,
    borderRadius: 16,
    gap: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 8,
    padding: 14,
    fontSize: 15,
  },
  button: {
    backgroundColor: "#2563eb",
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 8,
  },
  buttonText: { color: "white", fontSize: 16, fontWeight: "600" },
  hint: {
    textAlign: "center",
    color: "#9ca3af",
    fontSize: 12,
    marginTop: 4,
  },
});
