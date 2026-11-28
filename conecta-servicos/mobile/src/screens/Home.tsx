import { View, Text } from "react-native";
import { theme } from "../theme";

// Fluxo 2 / RF03 - busca por serviço e bairro + categorias
export default function Home() {
  return (
    <View style={{ flex: 1, padding: 20, backgroundColor: theme.colors.bg }}>
      <Text style={{ fontSize: theme.font.title }}>Home</Text>
    </View>
  );
}
