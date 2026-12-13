import { useEffect, useState } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import type { RootStackParamList } from "./src/screens/types";
import { api, clearToken, definirAoExpirar, getToken, type Me } from "./src/api/client";
import { abaInicial, navigationRef, sair } from "./src/navigation/ref";
import Carregando from "./src/components/Carregando";
import Welcome from "./src/screens/Welcome";
import Login from "./src/screens/Login";
import Register from "./src/screens/Register";
import Main from "./src/screens/Main";
import Results from "./src/screens/Results";
import ProviderProfile from "./src/screens/ProviderProfile";
import RequestForm from "./src/screens/RequestForm";
import RequestDetail from "./src/screens/RequestDetail";
import MyProfile from "./src/screens/MyProfile";
import EditProfile from "./src/screens/EditProfile";
import SafetyTips from "./src/screens/SafetyTips";
import Chat from "./src/screens/Chat";

const Stack = createNativeStackNavigator<RootStackParamList>();
type Inicio = { rota: "Welcome" } | { rota: "Main"; tab: "Inicio" | "Pedidos" };

export default function App() {
  const [inicio, setInicio] = useState<Inicio | null>(null);

  useEffect(() => { definirAoExpirar(sair); }, []);

  useEffect(() => {
    (async () => {
      try {
        const token = await getToken();
        if (!token) return setInicio({ rota: "Welcome" });
        const user = await api<Me>("/auth/me");
        setInicio({ rota: "Main", tab: abaInicial(user) });
      } catch (e) {
        const msg = e instanceof Error ? e.message : "";
        if (msg.includes("Token") || msg.includes("autenticado")) await clearToken();
        setInicio({ rota: "Welcome" });
      }
    })();
  }, []);

  if (!inicio) return <Carregando />;

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator initialRouteName={inicio.rota}>
        <Stack.Screen name="Welcome" component={Welcome} options={{ headerShown: false }} />
        <Stack.Screen name="Login" component={Login} options={{ title: "Entrar" }} />
        <Stack.Screen name="Register" component={Register} options={{ title: "Crie seu acesso" }} />
        <Stack.Screen name="Main" component={Main} options={{ headerShown: false }} initialParams={inicio.rota === "Main" ? { tab: inicio.tab } : undefined} />
        <Stack.Screen name="Results" component={Results} options={{ title: "Profissionais encontrados" }} />
        <Stack.Screen name="ProviderProfile" component={ProviderProfile} options={{ title: "Perfil profissional" }} />
        <Stack.Screen name="RequestForm" component={RequestForm} options={{ title: "Solicitar serviço" }} />
        <Stack.Screen name="RequestDetail" component={RequestDetail} options={{ title: "Combinado" }} />
        <Stack.Screen name="Chat" component={Chat} options={{ title: "Conversa" }} /> 
        <Stack.Screen name="MyProfile" component={MyProfile} options={{ title: "Meu perfil profissional" }} />
        <Stack.Screen name="EditProfile" component={EditProfile} options={{ title: "Editar perfil" }} />
        <Stack.Screen name="SafetyTips" component={SafetyTips} options={{ title: "Segurança" }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}