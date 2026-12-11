import { ScrollView, Text, View } from "react-native";
import Avatar from "../components/Avatar";
import Botao from "../components/Botao";
import Carregando from "../components/Carregando";
import { useMe } from "../api/useMe";
import type { Me } from "../api/client";
import { sair, useNav } from "../navigation/ref";
import { theme } from "../theme";

const tipo = (u: Me) => (u.isProvider && u.isContractor ? "Contrato e ofereço serviços" : u.isProvider ? "Ofereço serviços" : "Contrato serviços");

// aba Perfil: foto, conta, atalhos e sair
export default function Account() {
  const navigation = useNav();
  const me = useMe();

  if (!me) return <Carregando />;

  return (
    <ScrollView style={{ backgroundColor: theme.colors.bg }} contentContainerStyle={{ padding: 24, paddingBottom: 48, gap: 12 }}>
      <View style={{ alignItems: "center", marginBottom: 12 }}>
        <Avatar uri={me.avatarUrl} nome={me.name} tamanho={104} />
        <Text style={{ fontSize: theme.font.title, fontWeight: "700", color: theme.colors.text, marginTop: 12 }}>{me.name}</Text>
        <Text style={{ fontSize: theme.font.body, color: theme.colors.muted }}>{tipo(me)}</Text>
      </View>

      <Botao titulo="Editar perfil" subtitulo="Foto, nome, telefone e senha" onPress={() => navigation.navigate("EditProfile")} />
      {me.isProvider ? <Botao titulo="Meu perfil profissional" subtitulo="Serviços, bairros, fotos e contato" variante="secundario" onPress={() => navigation.navigate("MyProfile")} /> : null}
      <Botao titulo="Dicas de segurança" variante="secundario" onPress={() => navigation.navigate("SafetyTips")} />
      <View style={{ marginTop: 12 }}>
        <Botao titulo="Sair" variante="secundario" onPress={sair} />
      </View>
    </ScrollView>
  );
}