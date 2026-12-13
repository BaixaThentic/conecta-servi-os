import { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import Avatar from "../components/Avatar";
import Botao from "../components/Botao";
import Carregando from "../components/Carregando";
import { aoMudarMe, api, getMe, type Me } from "../api/client";
import { abaInicial } from "../navigation/ref";
import { theme } from "../theme";
import Account from "./Account";
import Home from "./Home";
import MyRequests from "./MyRequests";
import Notifications from "./Notifications";
import type { RootStackParamList, TabParamList } from "./types";

const Tab = createBottomTabNavigator<TabParamList>();

const MOSTRAR_ROTULOS = false;

type Icone = keyof typeof Ionicons.glyphMap;
const icone = (ativo: Icone, inativo: Icone) =>
  ({ focused, color }: { focused: boolean; color: string }) => <Ionicons name={focused ? ativo : inativo} size={26} color={color} />;

export default function Main({ route }: NativeStackScreenProps<RootStackParamList, "Main">) {
  const [me, setMe] = useState<Me | null>(null);
  const [erro, setErro] = useState("");
  const [naoLidos, setNaoLidos] = useState(0);
  const [mensagensNovas, setMensagensNovas] = useState(0);

  const contarNaoLidos = useCallback(async () => {
    try {
      const lista = await api<{ read: boolean }[]>("/notifications");
      setNaoLidos(lista.filter((a) => !a.read).length);
    } catch {
    }
  }, []);

  // mensagens novas do chat, somadas, para o contador da aba Pedidos
  const contarMensagens = useCallback(async () => {
    try {
      const lista = await api<{ total: number }[]>("/chat/unread");
      setMensagensNovas(lista.reduce((soma, c) => soma + c.total, 0));
    } catch {
    }
  }, []);

  const carregar = useCallback(async () => {
    setErro("");
    try {
      setMe(await getMe());
      contarNaoLidos();
      contarMensagens();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar.");
    }
  }, [contarNaoLidos, contarMensagens]);

  useEffect(() => { carregar(); }, [carregar]);
  useEffect(() => {
    const t = setInterval(() => { contarNaoLidos(); contarMensagens(); }, 15000);
    return () => clearInterval(t);
  }, [contarNaoLidos, contarMensagens]);
  useEffect(() => aoMudarMe(setMe), []);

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
      screenListeners={{ state: () => { contarNaoLidos(); contarMensagens(); } }}
      screenOptions={{
        tabBarShowLabel: MOSTRAR_ROTULOS,
        tabBarActiveTintColor: theme.colors.text,
        tabBarInactiveTintColor: theme.colors.muted,
        tabBarStyle: { height: 58, backgroundColor: theme.colors.bg, borderTopWidth: 1, borderTopColor: "#E3E8E5" },
        tabBarLabelStyle: { fontSize: 13, fontWeight: "700" },
        headerTitleStyle: { fontWeight: "700" },
      }}
    >
      {me.isContractor ? (
        <Tab.Screen
          name="Inicio"
          component={Home}
          options={{ title: "Conecta Serviços", tabBarLabel: "Início", tabBarAccessibilityLabel: "Início", tabBarIcon: icone("home", "home-outline") }}
        />
      ) : null}
      <Tab.Screen
        name="Pedidos"
        component={MyRequests}
        options={{
          title: "Pedidos",
          tabBarAccessibilityLabel: "Pedidos",
          tabBarIcon: icone("document-text", "document-text-outline"),
          tabBarBadge: mensagensNovas > 0 ? mensagensNovas : undefined,
        }}
      />
      <Tab.Screen
        name="Avisos"
        component={Notifications}
        options={{
          title: "Avisos",
          tabBarAccessibilityLabel: "Avisos",
          tabBarIcon: icone("notifications", "notifications-outline"),
          tabBarBadge: naoLidos > 0 ? naoLidos : undefined,
        }}
      />
      <Tab.Screen
        name="Perfil"
        component={Account}
        options={{
          title: "Perfil",
          tabBarAccessibilityLabel: "Perfil",
          tabBarIcon: ({ focused }) => <Avatar uri={me.avatarUrl} nome={me.name} tamanho={30} destaque={focused} />,
        }}
      />
    </Tab.Navigator>
  );
}