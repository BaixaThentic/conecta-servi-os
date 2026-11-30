import { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import Botao from "../components/Botao";
import Carregando from "../components/Carregando";
import { getMe, type Me } from "../api/client";
import { sair, useNav } from "../navigation/ref";
import { theme } from "../theme";

const tipo = (u: Me) => (u.isProvider && u.isContractor ? "Contrato e ofereço serviços" : u.isProvider ? "Ofereço serviços" : "Contrato serviços");

// aba Perfil: conta, atalhos e sair
export default function Account() {
  const navigation = useNav();
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => { getMe().then(setMe).catch(() => {}); }, []);

  if (!me) return <Carregando />;

  return (
    <ScrollView style={{ backgroundColor: theme.colors.bg }} contentContainerStyle={{ padding: 24, paddingBottom: 48, gap: 12 }}>
      <Text style={{ fontSize: theme.font.title, fontWeight: "700", color: theme.colors.text }}>{me.name}</Text>
      <Text style={{ fontSize: theme.font.body, color: theme.colors.muted, marginBottom: 12 }}>{tipo(me)}</Text>

      {me.isProvider ? <Botao titulo="Meu perfil profissional" subtitulo="Serviços, bairros, fotos e contato" onPress={() => navigation.navigate("MyProfile")} /> : null}
      <Botao titulo="Dicas de segurança" variante="secundario" onPress={() => navigation.navigate("SafetyTips")} />
      <View style={{ marginTop: 12 }}>
        <Botao titulo="Sair" variante="secundario" onPress={sair} />
      </View>
    </ScrollView>
  );
}