import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import type { RootStackParamList } from "./src/screens/types";
import Welcome from "./src/screens/Welcome";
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

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Welcome">
        <Stack.Screen name="Welcome" component={Welcome} options={{ headerShown: false }} />
        <Stack.Screen name="Register" component={Register} options={{ title: "Crie seu acesso" }} />
        <Stack.Screen name="Home" component={Home} options={{ title: "Conecta Serviços" }} />
        <Stack.Screen name="Results" component={Results} options={{ title: "Profissionais encontrados" }} />
        <Stack.Screen name="ProviderProfile" component={ProviderProfile} options={{ title: "Perfil profissional" }} />
        <Stack.Screen name="RequestForm" component={RequestForm} options={{ title: "Solicitar serviço" }} />
        <Stack.Screen name="MyRequests" component={MyRequests} options={{ title: "Pedidos" }} />
        <Stack.Screen name="RequestDetail" component={RequestDetail} options={{ title: "Combinado" }} />
        <Stack.Screen name="MyProfile" component={MyProfile} options={{ title: "Meu perfil" }} />
        <Stack.Screen name="SafetyTips" component={SafetyTips} options={{ title: "Segurança" }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
