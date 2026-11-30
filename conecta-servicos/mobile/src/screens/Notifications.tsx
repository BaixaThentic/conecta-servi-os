import { useCallback, useState } from "react";
import { FlatList, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import Carregando from "../components/Carregando";
import { api } from "../api/client";
import { theme } from "../theme";
import { cartao, erroTexto } from "../theme/estilos";
import { formatarDataHora } from "../utils/format";

type Aviso = { id: string; message: string; read: boolean; createdAt: string };

// BL08 - avisos de pedido, confirmação, cancelamento e mudança
export default function Notifications() {
  const [avisos, setAvisos] = useState<Aviso[] | null>(null);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    try {
      const lista = await api<Aviso[]>("/notifications");
      setAvisos(lista);
      setErro("");
      // mostra os novos em destaque agora e marca como lidos em seguida
      if (lista.some((a) => !a.read)) await api("/notifications/read-all", { method: "POST" });
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar os avisos.");
      setAvisos((a) => a ?? []);
    }
  }, []);

  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

  if (!avisos) return <Carregando />;

  return (
    <FlatList
      style={{ backgroundColor: theme.colors.bg }}
      contentContainerStyle={{ padding: 24, paddingBottom: 48, gap: 12 }}
      data={avisos}
      keyExtractor={(a) => a.id}
      ListHeaderComponent={erro ? <Text style={erroTexto}>{erro}</Text> : undefined}
      ListEmptyComponent={erro ? undefined : <Text style={{ fontSize: theme.font.body, color: theme.colors.muted }}>Você não tem avisos por enquanto.</Text>}
      renderItem={({ item: a }) => (
        <View style={{ ...cartao, borderLeftWidth: 6, borderLeftColor: a.read ? theme.colors.card : theme.colors.primary }}>
          <Text style={{ fontSize: 17, fontWeight: a.read ? "400" : "700", color: theme.colors.text }}>{a.message}</Text>
          <Text style={{ fontSize: 14, color: theme.colors.muted, marginTop: 4 }}>{formatarDataHora(a.createdAt)}</Text>
        </View>
      )}
    />
  );
}