import { View, Text } from "react-native";
import { theme } from "../theme";

// Fluxo 1 / RF01 - nome, telefone, senha, tipo de perfil
export default function Register() {
  return (
    <View style={{ flex: 1, padding: 20, backgroundColor: theme.colors.bg }}>
      <Text style={{ fontSize: theme.font.title }}>Register</Text>
    </View>
  );
}
