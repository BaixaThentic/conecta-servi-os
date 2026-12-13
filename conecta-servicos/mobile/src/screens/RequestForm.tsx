import { useEffect, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import Botao from "../components/Botao";
import Carregando from "../components/Carregando";
import Chip from "../components/Chip";
import FaixaPreco from "../components/FaixaPreco";
import { api } from "../api/client";
import { theme } from "../theme";
import { campo, erroTexto, rotulo } from "../theme/estilos";
import { maskData, maskHora, parseDataHora, parsePreco } from "../utils/format";
import type { RootStackParamList } from "./types";

type Props = NativeStackScreenProps<RootStackParamList, "RequestForm">;
type Item = { id: number; name: string };
type Perfil = { categories: Item[]; neighborhoods: Item[]; user: { name: string } };

// RF04 - contratante solicita o serviço
export default function RequestForm({ navigation, route }: Props) {
  const { providerId } = route.params;
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [catSel, setCatSel] = useState<number | undefined>();
  const [baiSel, setBaiSel] = useState<number | undefined>();
  const [descricao, setDescricao] = useState("");
  const [data, setData] = useState("");
  const [hora, setHora] = useState("");
  const [endereco, setEndereco] = useState("");
  const [preco, setPreco] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    api<Perfil>(`/providers/${providerId}`)
      .then((p) => {
        setPerfil(p);
        if (p.categories.length === 1) setCatSel(p.categories[0].id);
        if (p.neighborhoods.length === 1) setBaiSel(p.neighborhoods[0].id);
      })
      .catch((e) => setErro(e instanceof Error ? e.message : "Não foi possível carregar."));
  }, [providerId]);

  async function enviar() {
    if (!catSel) return setErro("Escolha o serviço.");
    if (!baiSel) return setErro("Escolha o bairro.");
    if (descricao.trim().length < 5) return setErro("Descreva o serviço (pelo menos 5 letras).");
    const quando = parseDataHora(data, hora);
    if (!quando) return setErro("Digite a data e o horário. Exemplo: 18/12/2026 e 14:00.");
    if (quando <= new Date()) return setErro("Escolha uma data e um horário que ainda não passaram.");
    if (preco.trim() && parsePreco(preco) === null) return setErro("Digite um valor válido. Exemplo: 150,00.");

    setErro("");
    setEnviando(true);
    try {
      const pedido = await api<{ id: string }>("/requests", {
        method: "POST",
        body: {
          providerId,
          categoryId: catSel,
          neighborhoodId: baiSel,
          description: descricao.trim(),
          address: endereco.trim() || undefined,
          scheduledAt: quando.toISOString(),
          suggestedPrice: preco.trim() ? parsePreco(preco) : undefined,
        },
      });
      navigation.replace("RequestDetail", { requestId: pedido.id });
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível enviar o pedido.");
    } finally {
      setEnviando(false);
    }
  }

  if (!perfil) return erro ? <Text style={{ ...erroTexto, padding: 24 }}>{erro}</Text> : <Carregando />;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: theme.colors.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: theme.font.body, color: theme.colors.muted }}>
          Pedido para <Text style={{ fontWeight: "700", color: theme.colors.text }}>{perfil.user.name}</Text>. Ele poderá confirmar ou propor mudanças.
        </Text>

        <Text style={rotulo}>Serviço</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          {perfil.categories.map((c) => (
            <Chip key={c.id} texto={c.name} ativo={catSel === c.id} onPress={() => setCatSel(c.id)} />
          ))}
        </View>

        <Text style={rotulo}>Bairro do serviço</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          {perfil.neighborhoods.map((b) => (
            <Chip key={b.id} texto={b.name} ativo={baiSel === b.id} onPress={() => setBaiSel(b.id)} />
          ))}
        </View>

        <Text style={rotulo}>O que precisa ser feito</Text>
        <TextInput style={[campo, { minHeight: 90, textAlignVertical: "top" }]} value={descricao} onChangeText={setDescricao} placeholder="Ex.: Montar um guarda-roupa de 6 portas" multiline />

        <Text style={rotulo}>Data</Text>
        <TextInput style={campo} value={data} onChangeText={(t) => setData(maskData(t))} placeholder="DD/MM/AAAA" keyboardType="number-pad" />

        <Text style={rotulo}>Horário</Text>
        <TextInput style={campo} value={hora} onChangeText={(t) => setHora(maskHora(t))} placeholder="HH:MM" keyboardType="number-pad" />

        <Text style={rotulo}>Endereço ou ponto de referência (opcional)</Text>
        <TextInput style={campo} value={endereco} onChangeText={setEndereco} placeholder="Rua, número, referência" />

        <Text style={rotulo}>Valor que você sugere (opcional)</Text>
        <TextInput style={campo} value={preco} onChangeText={setPreco} placeholder="R$ 0,00" keyboardType="decimal-pad" />
        <FaixaPreco categoryId={catSel} />

        {erro ? <Text style={{ ...erroTexto, marginTop: 8 }}>{erro}</Text> : null}

        <View style={{ marginTop: 20 }}>
          {enviando ? <ActivityIndicator size="large" color={theme.colors.primary} /> : <Botao titulo="Enviar pedido" onPress={enviar} />}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}