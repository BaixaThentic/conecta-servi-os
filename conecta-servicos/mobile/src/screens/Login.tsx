import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import Botao from "../components/Botao";
import { api, saveToken, type Me } from "../api/client";
import { abaInicial } from "../navigation/ref";
import { theme } from "../theme";
import type { RootStackParamList } from "./types";

type Props = NativeStackScreenProps<RootStackParamList, "Login">;

const campo = {
  fontSize: theme.font.body,
  borderWidth: 2,
  borderColor: "#B8C4BD",
  borderRadius: theme.radius,
  paddingHorizontal: 14,
  paddingVertical: 12,
  color: theme.colors.text,
} as const;

export default function Login({ navigation }: Props) {
  const [telefone, setTelefone] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function entrar() {
    const fone = telefone.replace(/\D/g, "");
    if (fone.length < 10) return setErro("Digite o telefone com DDD.");
    if (!senha) return setErro("Digite sua senha.");

    setErro("");
    setCarregando(true);
    try {
      const res = await api<{ token: string; user: Me }>("/auth/login", {
        method: "POST",
        body: { phone: fone, password: senha },
      });
      await saveToken(res.token);
      navigation.reset({ index: 0, routes: [{ name: "Main", params: { tab: abaInicial(res.user) } }] });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      setErro(
        msg.includes("Network") || msg.includes("fetch failed")
          ? "Não consegui falar com o servidor. Confira a rede e o endereço da API."
          : msg || "Não foi possível entrar."
      );
    } finally {
      setCarregando(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: theme.colors.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: 24, gap: 8 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: theme.font.body, color: theme.colors.muted, marginBottom: 8 }}>
          Entre com o telefone e a senha que você criou.
        </Text>

        <Text style={{ fontSize: 16, fontWeight: "700" }}>Telefone</Text>
        <TextInput style={campo} value={telefone} onChangeText={setTelefone} placeholder="(83) 00000-0000" keyboardType="phone-pad" />

        <Text style={{ fontSize: 16, fontWeight: "700", marginTop: 8 }}>Senha</Text>
        <TextInput style={campo} value={senha} onChangeText={setSenha} placeholder="Sua senha" secureTextEntry autoCapitalize="none" />

        {erro ? <Text style={{ fontSize: 16, color: "#B00020", marginTop: 8 }}>{erro}</Text> : null}

        <View style={{ marginTop: 16 }}>
          {carregando ? <ActivityIndicator size="large" color={theme.colors.primary} /> : <Botao titulo="Entrar" onPress={entrar} />}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}