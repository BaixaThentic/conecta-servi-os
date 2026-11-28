import { View, Text } from "react-native";
import { theme } from "../theme";

// Fluxo 3 - lista de pedidos (contratante e prestador)
export default function MyRequests() {
  return (
    <View style={{ flex: 1, padding: 20, backgroundColor: theme.colors.bg }}>
      <Text style={{ fontSize: theme.font.title }}>MyRequests</Text>
    </View>
  );
}
