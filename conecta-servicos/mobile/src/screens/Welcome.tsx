import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import Botao from "../components/Botao";
import { theme } from "../theme";
import type { RootStackParamList } from "./types";

type Props = NativeStackScreenProps<RootStackParamList, "Welcome">;

export default function Welcome({ navigation }: Props) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.bg }}>
      <View style={{ flex: 1, padding: 24, justifyContent: "space-between" }}>
        <Text style={{ fontSize: 20, fontWeight: "700", color: theme.colors.primary }}>Conecta Serviços</Text>

        <View>
          <Text style={{ fontSize: 34, fontWeight: "800", color: theme.colors.text }}>Encontre ajuda.</Text>
          <Text style={{ fontSize: 34, fontWeight: "800", color: theme.colors.text }}>Ofereça seu trabalho.</Text>
          <Text style={{ fontSize: theme.font.body, marginTop: 12, color: theme.colors.muted }}>
            Um jeito simples de conectar quem precisa de um serviço a profissionais da sua região.
          </Text>
        </View>

        <View style={{ gap: 14 }}>
          <Botao
            titulo="Preciso contratar"
            subtitulo="Buscar profissionais e pedir um serviço"
            onPress={() => navigation.navigate("Register", { isProvider: false })}
          />
          <Botao
            variante="secundario"
            titulo="Quero oferecer serviços"
            subtitulo="Criar perfil e receber solicitações"
            onPress={() => navigation.navigate("Register", { isProvider: true })}
          />
          <Botao 
            variante="secundario" 
            titulo="Já tenho conta. Entrar" 
            onPress={() => navigation.navigate("Login")} 
          />
        </View>
      </View>
    </SafeAreaView>
  );
}