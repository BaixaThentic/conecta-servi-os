import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import Carregando from "../components/Carregando";
import { api, getMe } from "../api/client";
import { theme } from "../theme";
import { campo, erroTexto } from "../theme/estilos";
import type { RootStackParamList } from "./types";

type Props = NativeStackScreenProps<RootStackParamList, "Chat">;
type Mensagem = { id: string; senderId: string; texto: string; createdAt: string };
type Conversa = { ativo: boolean; mensagens: Mensagem[] };

const INTERVALO_MS = 3000;
const COMPORTAMENTO_TECLADO = Platform.OS === "ios" ? "padding" : undefined;

const dois = (n: number) => String(n).padStart(2, "0");
const hora = (iso: string) => {
  const d = new Date(iso);
  return `${dois(d.getHours())}:${dois(d.getMinutes())}`;
};

// RF10 - chat entre contratante e prestador dentro do pedido
export default function Chat({ navigation, route }: Props) {
  const { requestId, nome } = route.params;
  const [meuId, setMeuId] = useState("");
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [ativo, setAtivo] = useState(true);
  const [texto, setTexto] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const lista = useRef<FlatList<Mensagem>>(null);
  const ultima = useRef<string | undefined>(undefined); // data da última mensagem recebida

  useEffect(() => {
    if (nome) navigation.setOptions({ title: nome });
  }, [navigation, nome]);

  useEffect(() => {
    getMe().then((m) => setMeuId(m.id)).catch(() => {});
  }, []);

  const buscar = useCallback(async () => {
    try {
      const qs = ultima.current ? `?after=${encodeURIComponent(ultima.current)}` : "";
      const c = await api<Conversa>(`/chat/${requestId}${qs}`);
      setAtivo(c.ativo);
      if (c.mensagens.length > 0) {
        ultima.current = c.mensagens[c.mensagens.length - 1].createdAt;
        setMensagens((atual) => {
          const ids = new Set(atual.map((m) => m.id));
          return [...atual, ...c.mensagens.filter((m) => !ids.has(m.id))];
        });
      }
      setErro("");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar a conversa.");
    } finally {
      setCarregando(false);
    }
  }, [requestId]);

  useFocusEffect(
    useCallback(() => {
      buscar();
      const t = setInterval(buscar, INTERVALO_MS);
      return () => clearInterval(t);
    }, [buscar])
  );

  async function enviar() {
    const t = texto.trim();
    if (!t || enviando) return;
    setEnviando(true);
    setErro("");
    try {
      const m = await api<Mensagem>(`/chat/${requestId}`, { method: "POST", body: { texto: t } });
      setTexto("");
      setMensagens((atual) => (atual.some((x) => x.id === m.id) ? atual : [...atual, m]));
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível enviar a mensagem.");
    } finally {
      setEnviando(false);
    }
  }

  if (carregando) return <Carregando />;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: theme.colors.bg }} behavior={COMPORTAMENTO_TECLADO} keyboardVerticalOffset={90}>
      <FlatList
        ref={lista}
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, gap: 8, flexGrow: 1 }}
        data={mensagens}
        keyExtractor={(m) => m.id}
        onContentSizeChange={() => lista.current?.scrollToEnd({ animated: true })}
        ListHeaderComponent={
          <Text style={{ fontSize: 14, color: theme.colors.muted, textAlign: "center", marginBottom: 8 }}>
            Combine os detalhes do serviço por aqui. Não compartilhe senhas nem dados de cartão.
          </Text>
        }
        ListEmptyComponent={<Text style={{ fontSize: 16, color: theme.colors.muted, textAlign: "center" }}>Nenhuma mensagem ainda. Diga um oi!</Text>}
        renderItem={({ item: m }) => {
          const minha = m.senderId === meuId;
          return (
            <View
              style={{
                alignSelf: minha ? "flex-end" : "flex-start",
                maxWidth: "80%",
                backgroundColor: minha ? theme.colors.primary : theme.colors.card,
                borderRadius: 16,
                paddingHorizontal: 14,
                paddingVertical: 10,
              }}
            >
              <Text style={{ fontSize: 17, color: minha ? "#FFFFFF" : theme.colors.text }}>{m.texto}</Text>
              <Text style={{ fontSize: 12, marginTop: 4, alignSelf: "flex-end", color: minha ? "#D9E8E0" : theme.colors.muted }}>{hora(m.createdAt)}</Text>
            </View>
          );
        }}
      />

      {erro ? <Text style={{ ...erroTexto, paddingHorizontal: 16, paddingBottom: 6 }}>{erro}</Text> : null}

      {ativo ? (
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: "#E3E8E5" }}>
          <TextInput
            style={[campo, { flex: 1, maxHeight: 120, paddingVertical: 10 }]}
            value={texto}
            onChangeText={setTexto}
            placeholder="Escreva uma mensagem"
            multiline
            maxLength={1000}
          />
          <Pressable
            onPress={enviar}
            disabled={enviando || !texto.trim()}
            accessibilityRole="button"
            accessibilityLabel="Enviar mensagem"
            style={{
              backgroundColor: theme.colors.primary,
              borderRadius: theme.radius,
              paddingHorizontal: 18,
              paddingVertical: 14,
              opacity: enviando || !texto.trim() ? 0.5 : 1,
            }}
          >
            <Text style={{ color: "#FFFFFF", fontSize: 17, fontWeight: "700" }}>Enviar</Text>
          </Pressable>
        </View>
      ) : (
        <Text style={{ fontSize: 16, color: theme.colors.muted, textAlign: "center", padding: 16 }}>
          Esta conversa foi encerrada. Você pode apenas ler as mensagens.
        </Text>
      )}
    </KeyboardAvoidingView>
  );
}