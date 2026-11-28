import { View, Text } from "react-native";
import { theme } from "../theme";

// Fluxo 1 - escolher 'Preciso contratar' ou 'Quero oferecer serviços'
export default function Welcome() {
  return (
    <View style={{ flex: 1, padding: 20, backgroundColor: theme.colors.bg }}>
      <Text style={{ fontSize: theme.font.title }}>Welcome</Text>
    </View>
  );
}
