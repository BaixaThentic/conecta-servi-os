import { View, Text } from "react-native";
import { theme } from "../theme";

// Fluxo 2 - lista de profissionais encontrados
export default function Results() {
  return (
    <View style={{ flex: 1, padding: 20, backgroundColor: theme.colors.bg }}>
      <Text style={{ fontSize: theme.font.title }}>Results</Text>
    </View>
  );
}
