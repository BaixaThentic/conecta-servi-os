import { useEffect, useState } from "react";
import { Alert, Image, Linking, Pressable, ScrollView, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import Avatar from "../components/Avatar"; // NOVO
import Botao from "../components/Botao";
import Carregando from "../components/Carregando";
import Estrelas from "../components/Estrelas";
import { api, getMe, urlImagem } from "../api/client";
import { theme } from "../theme";
import { cartao, erroTexto, rotulo } from "../theme/estilos";
import { linkTelefone, linkWhatsApp } from "../utils/format";
import type { RootStackParamList } from "./types";

type Props = NativeStackScreenProps<RootStackParamList, "ProviderProfile">;
type Item = { id: number; name: string };
type Perfil = {
  bio?: string | null;
  availability?: string | null;
  contactPhone?: string | null;
  instagramUrl?: string | null;
  facebookUrl?: string | null;
  categories: Item[];
  neighborhoods: Item[];
  photos: { id: string; url: string }[];
  rating: number | null;
  user: { name: string; avatarUrl: string | null; reviewsReceived: { rating: number; comment?: string | null; createdAt: string }[] }; // NOVO: avatarUrl
};

const abrir = (url: string) => Linking.openURL(url).catch(() => Alert.alert("Não foi possível abrir o link."));

// RF02/RF05/RF07 - perfil do prestador visto pelo contratante
export default function ProviderProfile({ navigation, route }: Props) {
  const { providerId } = route.params;
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [souEu, setSouEu] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const [me, p] = await Promise.all([getMe(), api<Perfil>(`/providers/${providerId}`)]);
        setSouEu(me.id === providerId);
        setPerfil(p);
      } catch (e) {
        setErro(e instanceof Error ? e.message : "Não foi possível carregar o perfil.");
      }
    })();
  }, [providerId]);

  if (erro) return <Text style={{ ...erroTexto, padding: 24 }}>{erro}</Text>;
  if (!perfil) return <Carregando />;

  const avaliacoes = perfil.user.reviewsReceived;
  const links = [
    perfil.instagramUrl ? { nome: "Instagram", url: perfil.instagramUrl } : null,
    perfil.facebookUrl ? { nome: "Facebook", url: perfil.facebookUrl } : null,
  ].filter((l): l is { nome: string; url: string } => l !== null);

  return (
    <ScrollView style={{ backgroundColor: theme.colors.bg }} contentContainerStyle={{ padding: 24, paddingBottom: 48 }}>
      <View style={{ marginBottom: 12 }}><Avatar uri={perfil.user.avatarUrl} nome={perfil.user.name} tamanho={88} /></View>{/* NOVO */}
      <Text style={{ fontSize: theme.font.title, fontWeight: "700", color: theme.colors.text }}>{perfil.user.name}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 }}>
        {perfil.rating !== null ? (
          <>
            <Estrelas valor={perfil.rating} />
            <Text style={{ fontSize: 16 }}>{perfil.rating.toFixed(1)} ({avaliacoes.length} avaliações)</Text>
          </>
        ) : (
          <Text style={{ fontSize: 16, color: theme.colors.muted }}>Ainda sem avaliações</Text>
        )}
      </View>

      <Text style={rotulo}>Serviços oferecidos</Text>
      <Text style={{ fontSize: theme.font.body }}>{perfil.categories.map((c) => c.name).join(", ") || "—"}</Text>

      <Text style={rotulo}>Onde atende (Patos–PB)</Text>
      <Text style={{ fontSize: theme.font.body }}>{perfil.neighborhoods.map((b) => b.name).join(", ") || "—"}</Text>

      <Text style={rotulo}>Disponibilidade</Text>
      <Text style={{ fontSize: theme.font.body }}>{perfil.availability || "Não informada"}</Text>

      {perfil.bio ? (
        <>
          <Text style={rotulo}>Sobre</Text>
          <Text style={{ fontSize: theme.font.body }}>{perfil.bio}</Text>
        </>
      ) : null}

      <Text style={rotulo}>Contato</Text>
      {perfil.contactPhone ? (
        <View style={{ gap: 10 }}>
          <Text style={{ fontSize: theme.font.body }}>{perfil.contactPhone}</Text>
          <Botao titulo="Ligar" variante="secundario" onPress={() => abrir(linkTelefone(perfil.contactPhone!))} />
          <Botao titulo="Chamar no WhatsApp" variante="secundario" onPress={() => abrir(linkWhatsApp(perfil.contactPhone!))} />
        </View>
      ) : (
        <Text style={{ fontSize: 16, color: theme.colors.muted }}>
          {souEu ? "Você ainda não informou um telefone de contato." : "O contato é liberado quando o combinado for confirmado pelas duas partes."}
        </Text>
      )}

      {links.length > 0 ? (
        <>
          <Text style={rotulo}>Redes sociais</Text>
          <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap" }}>
            {links.map((l) => (
              <Pressable key={l.nome} onPress={() => abrir(l.url)} accessibilityRole="link" style={{ ...cartao, paddingVertical: 12 }}>
                <Text style={{ fontSize: 16, fontWeight: "700", color: theme.colors.primary }}>{l.nome}</Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}

      <Text style={rotulo}>Trabalhos anteriores</Text>
      {perfil.photos.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
          {perfil.photos.map((f) => (
            <Image key={f.id} source={{ uri: urlImagem(f.url) }} style={{ width: 160, height: 160, borderRadius: 8, backgroundColor: theme.colors.card }} />
          ))}
        </ScrollView>
      ) : (
        <Text style={{ fontSize: 16, color: theme.colors.muted }}>Nenhuma foto cadastrada.</Text>
      )}

      <Text style={rotulo}>Avaliações</Text>
      {avaliacoes.length === 0 ? (
        <Text style={{ fontSize: 16, color: theme.colors.muted }}>Este profissional ainda não foi avaliado.</Text>
      ) : (
        <View style={{ gap: 10 }}>
          {avaliacoes.map((a, i) => (
            <View key={i} style={cartao}>
              <Estrelas valor={a.rating} />
              {a.comment ? <Text style={{ fontSize: 16, marginTop: 6 }}>{a.comment}</Text> : null}
            </View>
          ))}
        </View>
      )}

      <Pressable onPress={() => navigation.navigate("SafetyTips")} accessibilityRole="link" style={{ marginTop: 20 }}>
        <Text style={{ fontSize: 16, fontWeight: "700", color: theme.colors.primary, textDecorationLine: "underline" }}>
          Ver orientações para contratar com segurança
        </Text>
      </Pressable>

      {!souEu ? (
        <View style={{ marginTop: 20 }}>
          <Botao titulo="Solicitar serviço" onPress={() => navigation.navigate("RequestForm", { providerId })} />
        </View>
      ) : null}
    </ScrollView>
  );
}