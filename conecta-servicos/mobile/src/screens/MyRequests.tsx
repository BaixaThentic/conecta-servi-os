import { useCallback, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import Carregando from "../components/Carregando";
import { api, getMe } from "../api/client";
import { useNav } from "../navigation/ref";
import { theme } from "../theme";
import { cartao, erroTexto } from "../theme/estilos";
import { formatarDataHora, formatarPreco, STATUS } from "../utils/format";

type Pedido = {
  id: string;
  status: string;
  scheduledAt: string;
  agreedPrice: string | null;
  suggestedPrice: string | null;
  contractorId: string;
  category: { name: string };
  neighborhood: { name: string };
  contractor: { name: string };
  provider: { name: string };
};

// BL04/BL05/BL08 - lista de pedidos (feitos e recebidos)
export default function MyRequests() {
  const navigation = useNav();
  const [lista, setLista] = useState<Pedido[]>([]);
  const [meuId, setMeuId] = useState("");
  const [naoLidas, setNaoLidas] = useState<Record<string, number>>({});
  const [primeiraVez, setPrimeiraVez] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    try {
      const [me, dados, chat] = await Promise.all([
        getMe(),
        api<Pedido[]>("/requests/mine"),
        api<{ requestId: string; total: number }[]>("/chat/unread").catch(() => []), // sem o chat, a lista continua funcionando
      ]);
      setMeuId(me.id);
      setLista(dados);
      setNaoLidas(Object.fromEntries(chat.map((c) => [c.requestId, c.total])));
      setErro("");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar os pedidos.");
    } finally {
      setPrimeiraVez(false);
      setAtualizando(false);
    }
  }, []);

  // recarrega quando a aba fica visível e a cada 10 segundos enquanto ela está aberta
  useFocusEffect(useCallback(() => {
    carregar();
    const t = setInterval(carregar, 10000);
    return () => clearInterval(t);
  }, [carregar]));

  if (primeiraVez) return <Carregando />;

  return (
    <FlatList
      style={{ backgroundColor: theme.colors.bg }}
      contentContainerStyle={{ padding: 24, paddingBottom: 48, gap: 12 }}
      data={lista}
      keyExtractor={(p) => p.id}
      refreshing={atualizando}
      onRefresh={() => { setAtualizando(true); carregar(); }}
      ListHeaderComponent={erro ? <Text style={erroTexto}>{erro}</Text> : undefined}
      ListEmptyComponent={
        erro ? undefined : (
          <Text style={{ fontSize: theme.font.body, color: theme.colors.muted }}>
            Nenhum pedido ainda. Quem contrata encontra profissionais na aba Início; quem oferece serviços recebe os pedidos aqui.
          </Text>
        )
      }
      renderItem={({ item: p }) => {
        const fiz = p.contractorId === meuId;
        const st = STATUS[p.status] ?? { texto: p.status, cor: theme.colors.muted };
        return (
          <Pressable
            onPress={() => navigation.navigate("RequestDetail", { requestId: p.id })}
            accessibilityRole="button"
            style={cartao}
          >
            <Text style={{ fontSize: 20, fontWeight: "700", color: theme.colors.text }}>{p.category.name}</Text>
            <Text style={{ fontSize: 16, color: theme.colors.muted, marginTop: 2 }}>
              {fiz ? `Você pediu para ${p.provider.name}` : `${p.contractor.name} pediu para você`}
            </Text>
            <Text style={{ fontSize: 16, color: theme.colors.text, marginTop: 6 }}>{formatarDataHora(p.scheduledAt)} · {p.neighborhood.name}</Text>
            <Text style={{ fontSize: 16, color: theme.colors.text }}>{formatarPreco(p.agreedPrice ?? p.suggestedPrice)}</Text>
            <View style={{ marginTop: 8 }}>
              <Text style={{ fontSize: 16, fontWeight: "700", color: st.cor }}>{st.texto}</Text>
              {naoLidas[p.id] ? (
                <Text style={{ fontSize: 16, fontWeight: "700", color: theme.colors.primary, marginTop: 4 }}>
                  {naoLidas[p.id] === 1 ? "1 mensagem nova" : `${naoLidas[p.id]} mensagens novas`}
                </Text>
              ) : null}
            </View>
          </Pressable>
        );
      }}
    />
  );
}