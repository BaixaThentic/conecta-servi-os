import { CommonActions, createNavigationContainerRef, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { clearToken } from "../api/client";
import type { RootStackParamList } from "../screens/types";

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

// atalho tipado para as telas navegarem entre si
export const useNav = () => useNavigation<NativeStackNavigationProp<RootStackParamList>>();

// aba em que cada tipo de usuário começa: só prestador vai direto para os pedidos
export const abaInicial = (u: { isContractor: boolean }) => (u.isContractor ? "Inicio" : "Pedidos") as "Inicio" | "Pedidos";

export async function sair() {
  await clearToken();
  if (navigationRef.isReady()) {
    navigationRef.dispatch(CommonActions.reset({ index: 0, routes: [{ name: "Welcome" }] }));
  }
}