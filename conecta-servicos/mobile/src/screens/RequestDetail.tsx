import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Linking, ScrollView, Text, TextInput, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import Botao from "../components/Botao";
import Carregando from "../components/Carregando";
import Estrelas from "../components/Estrelas";
import { api, getMe } from "../api/client";
import { theme } from "../theme";
import { campo, cartao, erroTexto, rotulo } from "../theme/estilos";
import { formatarDataHora, formatarPreco, linkTelefone, linkWhatsApp, maskData, maskHora, parseDataHora, parsePreco, STATUS } from "../utils/format";
import type { RootStackParamList } from "./types";

type Props = NativeStackScreenProps<RootStackParamList, "RequestDetail">;
type Pedido = {
  id: string;
  status: string;
  description: string;
  address?: string | null;
  scheduledAt: string;
  suggestedPrice: string | null;
  agreedPrice: string | null;
  confirmedByContractor: boolean;
  confirmedByProvider: boolean;
  contractorId: string;
  providerId: string;
  category: { name: string };
  neighborhood: { name: string };
  review: { rating: number; comment?: string | null } | null;
  otherName: string;
  otherPhone: string | null;
};

const abrir = (url: string) => Linking.openURL(url).catch(() => Alert.alert("Não foi possível abrir o link."));

function Linha({ nome, valor }: { nome: string; valor: string }) {
  return (
    <View style={{ marginTop: 12 }}>
      <Text style={{ fontSize: 14, fontWeight: "700", color: theme.colors.muted }}>{nome}</Text>
      <Text style={{ fontSize: theme.font.body, color: theme.colors.text }}>{valor}</Text>
    </View>
  );
}

// BL05/RF04 e RF05 - combinado entre contratante e prestador
export default function RequestDetail({ navigation, route }: Props) {
  const { requestId } = route.params;
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [souPrestador, setSouPrestador] = useState(false);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const [alterando, setAlterando] = useState(false);
  const [novoPreco, setNovoPreco] = useState("");
  const [novaData, setNovaData] = useState("");
  const [novaHora, setNovaHora] = useState("");

  const [nota, setNota] = useState(0);
  const [comentario, setComentario] = useState("");

  const carregar = useCallback(async () => {
    try {
      const [me, p] = await Promise.all([getMe(), api<Pedido>(`/requests/${requestId}`)]);
      setSouPrestador(me.id === p.providerId);
      setPedido(p);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar o pedido.");
    }
  }, [requestId]);

  useEffect(() => { carregar(); }, [carregar]);

  async function executar(caminho: string, body?: unknown, metodo = "POST") {
    setErro("");
    setOcupado(true);
    try {
      await api(caminho, { method: metodo, body });
      setAlterando(false);
      await carregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível concluir a ação.");
    } finally {
      setOcupado(false);
    }
  }

  const perguntar = (titulo: string, texto: string, onSim: () => void) =>
    Alert.alert(titulo, texto, [{ text: "Voltar", style: "cancel" }, { text: "Sim", style: "destructive", onPress: onSim }]);

  function enviarAlteracao() {
    const body: { agreedPrice?: number; scheduledAt?: string } = {};
    if (novoPreco.trim()) {
      const v = parsePreco(novoPreco);
      if (v === null) return setErro("Digite um valor válido. Exemplo: 150,00.");
      body.agreedPrice = v;
    }
    if (novaData || novaHora) {
      const quando = parseDataHora(novaData, novaHora);
      if (!quando) return setErro("Digite a data e o horário completos. Exemplo: 18/12/2026 e 14:00.");
      body.scheduledAt = quando.toISOString();
    }
    if (!body.agreedPrice && !body.scheduledAt) return setErro("Informe um novo valor ou uma nova data.");
    executar(`/requests/${requestId}/counter`, body);
  }

  if (!pedido) return erro ? <Text style={{ ...erroTexto, padding: 24 }}>{erro}</Text> : <Carregando />;

  const st = STATUS[pedido.status] ?? { texto: pedido.status, cor: theme.colors.muted };
  const aberto = pedido.status === "PENDING" || pedido.status === "COUNTER_PROPOSED";
  const jaConfirmei = souPrestador ? pedido.confirmedByProvider : pedido.confirmedByContractor;
  const temValor = (pedido.agreedPrice ?? pedido.suggestedPrice) !== null;
  const fechado = pedido.status === "CONFIRMED" || pedido.status === "COMPLETED";

  return (
    <ScrollView style={{ backgroundColor: theme.colors.bg }} contentContainerStyle={{ padding: 24, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
      <Text style={{ fontSize: theme.font.title, fontWeight: "700", color: theme.colors.text }}>{pedido.category.name}</Text>
      <Text style={{ fontSize: 18, fontWeight: "700", color: st.cor, marginTop: 4 }}>{st.texto}</Text>
      <Text style={{ fontSize: 16, color: theme.colors.muted, marginTop: 2 }}>
        {souPrestador ? "Pedido de " : "Prestador: "}{pedido.otherName}
      </Text>

      <Linha nome="Descrição" valor={pedido.description} />
      <Linha nome="Data e horário" valor={formatarDataHora(pedido.scheduledAt)} />
      <Linha nome="Local" valor={[pedido.neighborhood.name, pedido.address].filter(Boolean).join(" · ") + " · Patos–PB"} />
      <Linha nome="Valor sugerido" valor={formatarPreco(pedido.suggestedPrice)} />
      {aberto ? (
        <>
          <Linha nome="Valor negociado" valor={formatarPreco(pedido.agreedPrice)} />
          <Linha nome="Valor confirmado" valor="Aguardando as duas partes" />
        </>
      ) : (
        <Linha nome="Valor confirmado" valor={fechado ? formatarPreco(pedido.agreedPrice) : "—"} />
      )}

      {erro ? <Text style={{ ...erroTexto, marginTop: 16 }}>{erro}</Text> : null}

      {fechado && pedido.otherPhone ? (
        <View style={{ ...cartao, marginTop: 20, gap: 10 }}>
          <Text style={{ fontSize: 18, fontWeight: "700", color: theme.colors.primary }}>Contato de {pedido.otherName}</Text>
          <Text style={{ fontSize: theme.font.body }}>{pedido.otherPhone}</Text>
          <Botao titulo="Ligar" variante="secundario" onPress={() => abrir(linkTelefone(pedido.otherPhone!))} />
          <Botao titulo="Chamar no WhatsApp" variante="secundario" onPress={() => abrir(linkWhatsApp(pedido.otherPhone!))} />
        </View>
      ) : null}

        <View style={{ marginTop: 20 }}>
          <Botao
            titulo={aberto || pedido.status === "CONFIRMED" ? `Conversar com ${pedido.otherName}` : "Ver conversa"}
            variante="secundario"
            onPress={() => navigation.navigate("Chat", { requestId, nome: pedido.otherName })}
        />
        </View>

      {ocupado ? (
        <View style={{ marginTop: 20 }}><ActivityIndicator size="large" color={theme.colors.primary} /></View>
      ) : (
        <View style={{ marginTop: 20, gap: 12 }}>
          {aberto ? (
            <>
              {jaConfirmei ? (
                <Text style={{ fontSize: 16, color: theme.colors.muted }}>Você já confirmou. Aguardando {pedido.otherName} confirmar.</Text>
              ) : temValor ? (
                <Botao titulo="Confirmar combinado" onPress={() => executar(`/requests/${requestId}/confirm`)} />
              ) : (
                <Text style={{ fontSize: 16, color: theme.colors.muted }}>Ainda não há valor. Use “Propor alteração” para definir um antes de confirmar.</Text>
              )}

              {alterando ? (
                <View style={cartao}>
                  <Text style={{ fontSize: 16, fontWeight: "700" }}>Novo valor (opcional)</Text>
                  <TextInput style={[campo, { marginTop: 6 }]} value={novoPreco} onChangeText={setNovoPreco} placeholder="R$ 0,00" keyboardType="decimal-pad" />
                  <Text style={rotulo}>Nova data (opcional)</Text>
                  <TextInput style={campo} value={novaData} onChangeText={(t) => setNovaData(maskData(t))} placeholder="DD/MM/AAAA" keyboardType="number-pad" />
                  <Text style={rotulo}>Novo horário</Text>
                  <TextInput style={campo} value={novaHora} onChangeText={(t) => setNovaHora(maskHora(t))} placeholder="HH:MM" keyboardType="number-pad" />
                  <View style={{ marginTop: 14, gap: 10 }}>
                    <Botao titulo="Enviar proposta" onPress={enviarAlteracao} />
                    <Botao titulo="Voltar" variante="secundario" onPress={() => { setAlterando(false); setErro(""); }} />
                  </View>
                </View>
              ) : (
                <Botao titulo="Propor alteração" variante="secundario" onPress={() => setAlterando(true)} />
              )}

              {souPrestador ? (
                <Botao titulo="Recusar pedido" variante="secundario" onPress={() => perguntar("Recusar pedido", "Quer mesmo recusar este pedido?", () => executar(`/requests/${requestId}/refuse`))} />
              ) : null}
            </>
          ) : null}

          {pedido.status === "CONFIRMED" ? (
            new Date(pedido.scheduledAt) <= new Date() ? (
              <Botao titulo="Marcar como concluído" onPress={() => executar(`/requests/${requestId}/complete`)} />
            ) : (
              <Text style={{ fontSize: 16, color: theme.colors.muted }}>
                Você poderá marcar como concluído depois de {formatarDataHora(pedido.scheduledAt)}.
              </Text>
            )
          ) : null}

          {aberto || pedido.status === "CONFIRMED" ? (
            <Botao titulo="Cancelar pedido" variante="secundario" onPress={() => perguntar("Cancelar pedido", "Quer mesmo cancelar este pedido?", () => executar(`/requests/${requestId}/cancel`))} />
          ) : null}
        </View>
      )}

      {pedido.status === "COMPLETED" ? (
        <View style={{ ...cartao, marginTop: 20 }}>
          {pedido.review ? (
            <>
              <Text style={{ fontSize: 18, fontWeight: "700", color: theme.colors.primary }}>{souPrestador ? "Avaliação do cliente" : "Sua avaliação"}</Text>
              <View style={{ marginTop: 6 }}><Estrelas valor={pedido.review.rating} /></View>
              {pedido.review.comment ? <Text style={{ fontSize: 16, marginTop: 6 }}>{pedido.review.comment}</Text> : null}
            </>
          ) : souPrestador ? (
            <Text style={{ fontSize: 16, color: theme.colors.muted }}>O cliente ainda não avaliou este serviço.</Text>
          ) : (
            <>
              <Text style={{ fontSize: 18, fontWeight: "700", color: theme.colors.primary }}>Como foi o serviço?</Text>
              <View style={{ marginVertical: 10 }}><Estrelas valor={nota} onChange={setNota} /></View>
              <TextInput style={[campo, { minHeight: 80, textAlignVertical: "top" }]} value={comentario} onChangeText={setComentario} placeholder="Comentário (opcional)" multiline />
              <View style={{ marginTop: 12 }}>
                <Botao
                  titulo="Enviar avaliação"
                  desabilitado={nota === 0}
                  onPress={() => executar("/reviews", { requestId, rating: nota, comment: comentario.trim() || undefined })}
                />
              </View>
            </>
          )}
        </View>
      ) : null}
    </ScrollView>
  );
}