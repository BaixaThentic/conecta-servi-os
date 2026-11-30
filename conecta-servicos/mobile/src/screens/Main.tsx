import { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import Botao from "../components/Botao";
import Carregando from "../components/Carregando";
import { api, getMe, type Me } from "../api/client";
import { abaInicial } from "../navigation/ref";
import { theme } from "../theme";
import Account from "./Account";
import Home from "./Home";
import MyRequests from "./MyRequests";
import Notifications from "./Notifications";
import type { RootStackParamList, TabParamList } from "./types";

const Tab = createBottomTabNavigator<TabParamList>();
const icone = (emoji: string) => () => <Text style={{ fontSize: 22 }}>{emoji}</Text>;

// abas: Início (só quem contrata), Pedidos, Avisos e Perfil
export default function Main({ route }: NativeStackScreenProps<RootStackParamList, "Main">) {
  const [me, setMe] = useState<Me | null>(null);
  const [erro, setErro] = useState("");
  const [naoLidos, setNaoLidos] = useState(0);

  const contarNaoLidos = useCallback(async () => {
    try {
      const lista = await api<{ read: boolean }[]>("/notifications");
      setNaoLidos(lista.filter((a) => !a.read).length);
    } catch {
      /* o contador é só um detalhe: se falhar, segue sem ele */
    }
  }, []);

  const carregar = useCallback(async () => {
    setErro("");
    try {
      setMe(await getMe());
      contarNaoLidos();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar.");
    }
  }, [contarNaoLidos]);

  useEffect(() => { carregar(); }, [carregar]);

  if (erro) {
    return (
      <View style={{ flex: 1, justifyContent: "center", padding: 24, gap: 16, backgroundColor: theme.colors.bg }}>
        <Text style={{ fontSize: theme.font.body, color: "#B00020" }}>{erro}</Text>
        <Botao titulo="Tentar de novo" onPress={carregar} />
      </View>
    );
  }
  if (!me) return <Carregando />;

  const pedida = route.params?.tab;
  const inicial = pedida === "Inicio" && !me.isContractor ? "Pedidos" : pedida ?? abaInicial(me);

  return (
    <Tab.Navigator
      initialRouteName={inicial}
      screenListeners={{ state: () => { contarNaoLidos(); } }}
      screenOptions={{
        tabBarActiveTintColor: theme.colors.primary,
        tabBarLabelStyle: { fontSize: 14, fontWeight: "700" },
        headerTitleStyle: { fontWeight: "700" },
      }}
    >
      {me.isContractor ? (
        <Tab.Screen name="Inicio" component={Home} options={{ title: "Conecta Serviços", tabBarLabel: "Início", tabBarIcon: icone("🏠") }} />
      ) : null}
      <Tab.Screen name="Pedidos" component={MyRequests} options={{ title: "Pedidos", tabBarIcon: icone("📋") }} />
      <Tab.Screen
        name="Avisos"
        component={Notifications}
        options={{ title: "Avisos", tabBarIcon: icone("🔔"), tabBarBadge: naoLidos > 0 ? naoLidos : undefined }}
      />
      <Tab.Screen name="Perfil" component={Account} options={{ title: "Perfil", tabBarIcon: icone("👤") }} />
    </Tab.Navigator>
  );
}