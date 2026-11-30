import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import Botao from "../components/Botao";
import { api, saveToken } from "../api/client";
import { abaInicial } from "../navigation/ref";
import { theme } from "../theme";
import type { RootStackParamList } from "./types";

type Props = NativeStackScreenProps<RootStackParamList, "Register">;
type Perfil = "contratar" | "oferecer" | "ambos";

const OPCOES: { valor: Perfil; texto: string }[] = [
  { valor: "contratar", texto: "Contratar serviços" },
  { valor: "oferecer", texto: "Oferecer serviços" },
  { valor: "ambos", texto: "Os dois" },
];

const campo = {
  fontSize: theme.font.body,
  borderWidth: 2,
  borderColor: "#B8C4BD",
  borderRadius: theme.radius,
  paddingHorizontal: 14,
  paddingVertical: 12,
  color: theme.colors.text,
} as const;

export default function Register({ navigation, route }: Props) {
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [senha, setSenha] = useState("");
  const [perfil, setPerfil] = useState<Perfil>(route.params.isProvider ? "oferecer" : "contratar");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function enviar() {
    const fone = telefone.replace(/\D/g, "");
    if (nome.trim().length < 2) return setErro("Digite seu nome.");
    if (fone.length < 10) return setErro("Digite o telefone com DDD. Exemplo: 83 99999-0000.");
    if (senha.length < 6) return setErro("A senha precisa ter pelo menos 6 caracteres.");

    const isContractor = perfil !== "oferecer";
    const isProvider = perfil !== "contratar";

    setErro("");
    setCarregando(true);
    try {
      const res = await api<{ token: string }>("/auth/register", {
        method: "POST",
        body: { name: nome.trim(), phone: fone, password: senha, isContractor, isProvider },
      });
      await saveToken(res.token);
      const main = { name: "Main" as const, params: { tab: abaInicial({ isContractor }) } };
      navigation.reset(isProvider ? { index: 1, routes: [main, { name: "MyProfile" }] } : { index: 0, routes: [main] });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      setErro(
        msg.includes("Network")
          ? "Não consegui falar com o servidor. Confira se a API está ligada e se o endereço em api/client.ts está certo."
          : msg || "Não foi possível criar o acesso."
      );
    } finally {
      setCarregando(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: theme.colors.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: 24, gap: 8 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: theme.font.body, color: theme.colors.muted, marginBottom: 8 }}>
          Só pedimos o necessário para começar.
        </Text>

        <Text style={{ fontSize: 16, fontWeight: "700" }}>Nome</Text>
        <TextInput style={campo} value={nome} onChangeText={setNome} placeholder="Como podemos chamar você?" autoCapitalize="words" />

        <Text style={{ fontSize: 16, fontWeight: "700", marginTop: 8 }}>Telefone</Text>
        <TextInput style={campo} value={telefone} onChangeText={setTelefone} placeholder="(83) 00000-0000" keyboardType="phone-pad" />

        <Text style={{ fontSize: 16, fontWeight: "700", marginTop: 8 }}>Senha</Text>
        <TextInput style={campo} value={senha} onChangeText={setSenha} placeholder="Crie uma senha" secureTextEntry autoCapitalize="none" />

        <Text style={{ fontSize: 16, fontWeight: "700", marginTop: 8 }}>Quero usar o aplicativo para</Text>
        <View style={{ gap: 10 }}>
          {OPCOES.map((o) => {
            const ativo = perfil === o.valor;
            return (
              <Pressable
                key={o.valor}
                accessibilityRole="radio"
                accessibilityState={{ selected: ativo }}
                onPress={() => setPerfil(o.valor)}
                style={{
                  minHeight: 52,
                  justifyContent: "center",
                  paddingHorizontal: 14,
                  borderRadius: theme.radius,
                  borderWidth: 2,
                  borderColor: theme.colors.primary,
                  backgroundColor: ativo ? theme.colors.primary : theme.colors.bg,
                }}
              >
                <Text style={{ fontSize: theme.font.body, fontWeight: "600", color: ativo ? "#FFFFFF" : theme.colors.primary }}>
                  {o.texto}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {erro ? <Text style={{ fontSize: 16, color: "#B00020", marginTop: 8 }}>{erro}</Text> : null}

        <View style={{ marginTop: 16 }}>
          {carregando ? (
            <ActivityIndicator size="large" color={theme.colors.primary} />
          ) : (
            <Botao titulo="Continuar" onPress={enviar} />
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}