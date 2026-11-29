import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator, type NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "./src/screens/types";
import { api, clearToken, getToken } from "./src/api/client";
import { theme } from "./src/theme";
import Welcome from "./src/screens/Welcome";
import Login from "./src/screens/Login";
import Register from "./src/screens/Register";
import Home from "./src/screens/Home";
import Results from "./src/screens/Results";
import ProviderProfile from "./src/screens/ProviderProfile";
import RequestForm from "./src/screens/RequestForm";
import MyRequests from "./src/screens/MyRequests";
import RequestDetail from "./src/screens/RequestDetail";
import MyProfile from "./src/screens/MyProfile";
import SafetyTips from "./src/screens/SafetyTips";

const Stack = createNativeStackNavigator<RootStackParamList>();
type Rota = keyof RootStackParamList;

async function sair(navigation: NativeStackNavigationProp<RootStackParamList>) {
  await clearToken();
  navigation.reset({ index: 0, routes: [{ name: "Welcome" }] });
}

const comSair = (title: string) =>
  ({ navigation }: { navigation: NativeStackNavigationProp<RootStackParamList> }) => ({
    title,
    headerRight: () => (
      <Pressable onPress={() => sair(navigation)} accessibilityRole="button" accessibilityLabel="Sair" style={{ padding: 8 }}>
        <Text style={{ fontSize: 16, fontWeight: "700", color: theme.colors.primary }}>Sair</Text>
      </Pressable>
    ),
  });

export default function App() {
  const [rota, setRota] = useState<Rota | null>(null);

  // restaura a sessão: se houver token válido, pula o Welcome
  useEffect(() => {
    (async () => {
      try {
        const token = await getToken();
        if (!token) return setRota("Welcome");
        const user = await api<{ isProvider: boolean }>("/auth/me");
        setRota(user.isProvider ? "MyProfile" : "Home");
      } catch (e) {
        const msg = e instanceof Error ? e.message : "";
        if (msg.includes("Token") || msg.includes("autenticado")) await clearToken();
        setRota("Welcome");
      }
    })();
  }, []);

  if (!rota) {
    return (
      <View style={{ flex: 1, justifyContent: "center", backgroundColor: theme.colors.bg }}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName={rota}>
        <Stack.Screen name="Welcome" component={Welcome} options={{ headerShown: false }} />
        <Stack.Screen name="Login" component={Login} options={{ title: "Entrar" }} />
        <Stack.Screen name="Register" component={Register} options={{ title: "Crie seu acesso" }} />
        <Stack.Screen name="Home" component={Home} options={comSair("Conecta Serviços")} />
        <Stack.Screen name="Results" component={Results} options={{ title: "Profissionais encontrados" }} />
        <Stack.Screen name="ProviderProfile" component={ProviderProfile} options={{ title: "Perfil profissional" }} />
        <Stack.Screen name="RequestForm" component={RequestForm} options={{ title: "Solicitar serviço" }} />
        <Stack.Screen name="MyRequests" component={MyRequests} options={{ title: "Pedidos" }} />
        <Stack.Screen name="RequestDetail" component={RequestDetail} options={{ title: "Combinado" }} />
        <Stack.Screen name="MyProfile" component={MyProfile} options={comSair("Meu perfil")} />
        <Stack.Screen name="SafetyTips" component={SafetyTips} options={{ title: "Segurança" }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}