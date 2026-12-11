import { useEffect, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import Avatar from "../components/Avatar";
import Carregando from "../components/Carregando";
import Estrelas from "../components/Estrelas";
import FaixaPreco from "../components/FaixaPreco";
import { api, getMe } from "../api/client";
import { theme } from "../theme";
import { cartao, erroTexto } from "../theme/estilos";
import type { RootStackParamList } from "./types";

type Props = NativeStackScreenProps<RootStackParamList, "Results">;
type Item = { id: number; name: string };
type Prestador = { id: string; name: string; avatarUrl: string | null; categories: Item[]; neighborhoods: Item[]; rating: number | null; reviewCount: number };

// RF03 - lista de profissionais encontrados
export default function Results({ navigation, route }: Props) {
  const { categoryId, neighborhoodId } = route.params;
  const [lista, setLista] = useState<Prestador[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const qs = new URLSearchParams();
        if (categoryId) qs.set("categoryId", String(categoryId));
        if (neighborhoodId) qs.set("neighborhoodId", String(neighborhoodId));
        const [me, dados] = await Promise.all([getMe(), api<Prestador[]>(`/providers?${qs.toString()}`)]);
        setLista(dados.filter((p) => p.id !== me.id));
      } catch (e) {
        setErro(e instanceof Error ? e.message : "Não foi possível buscar.");
      } finally {
        setCarregando(false);
      }
    })();
  }, [categoryId, neighborhoodId]);

  if (carregando) return <Carregando />;

  return (
    <FlatList
      style={{ backgroundColor: theme.colors.bg }}
      contentContainerStyle={{ padding: 24, paddingBottom: 48, gap: 12 }}
      data={lista}
      keyExtractor={(p) => p.id}
      ListHeaderComponent={
        <View>
          {erro ? <Text style={erroTexto}>{erro}</Text> : null}
          <FaixaPreco categoryId={categoryId} />
        </View>
      }
      ListEmptyComponent={
        erro ? undefined : (
          <Text style={{ fontSize: theme.font.body, color: theme.colors.muted }}>
            Nenhum profissional encontrado. Tente outro bairro ou outro serviço.
          </Text>
        )
      }
      renderItem={({ item: p }) => (
        <Pressable
          onPress={() => navigation.navigate("ProviderProfile", { providerId: p.id })}
          accessibilityRole="button"
          accessibilityLabel={`Ver perfil de ${p.name}`}
          style={cartao}
        >
          <View style={{ marginBottom: 8 }}><Avatar uri={p.avatarUrl} nome={p.name} tamanho={56} /></View>
          <Text style={{ fontSize: 20, fontWeight: "700", color: theme.colors.text }}>{p.name}</Text>
          <Text style={{ fontSize: 16, color: theme.colors.muted, marginTop: 2 }}>{p.categories.map((c) => c.name).join(", ")}</Text>
          <Text style={{ fontSize: 16, color: theme.colors.muted }}>{p.neighborhoods.map((b) => b.name).join(", ")} · Patos–PB</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 }}>
            {p.rating !== null ? (
              <>
                <Estrelas valor={p.rating} />
                <Text style={{ fontSize: 16, color: theme.colors.text }}>{p.rating.toFixed(1)} ({p.reviewCount})</Text>
              </>
            ) : (
              <Text style={{ fontSize: 16, color: theme.colors.muted }}>Ainda sem avaliações</Text>
            )}
          </View>
        </Pressable>
      )}
    />
  );
}