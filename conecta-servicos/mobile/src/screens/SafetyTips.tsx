import { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import Carregando from "../components/Carregando";
import { api } from "../api/client";
import { theme } from "../theme";
import { cartao, erroTexto } from "../theme/estilos";

type Dica = { id: number; title: string; body: string };

// RF06 - orientações de segurança
export default function SafetyTips() {
  const [dicas, setDicas] = useState<Dica[] | null>(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    api<Dica[]>("/safety-tips").then(setDicas).catch((e) => setErro(e instanceof Error ? e.message : "Não foi possível carregar."));
  }, []);

  if (!dicas) return erro ? <Text style={{ ...erroTexto, padding: 24 }}>{erro}</Text> : <Carregando />;

  return (
    <ScrollView style={{ backgroundColor: theme.colors.bg }} contentContainerStyle={{ padding: 24, paddingBottom: 48, gap: 12 }}>
      <Text style={{ fontSize: theme.font.body, color: theme.colors.muted }}>Cuidados importantes ao contratar ou prestar um serviço.</Text>
      {dicas.map((d) => (
        <View key={d.id} style={cartao}>
          <Text style={{ fontSize: 18, fontWeight: "700", color: theme.colors.primary }}>{d.title}</Text>
          <Text style={{ fontSize: 16, color: theme.colors.text, marginTop: 4 }}>{d.body}</Text>
        </View>
      ))}
    </ScrollView>
  );
}