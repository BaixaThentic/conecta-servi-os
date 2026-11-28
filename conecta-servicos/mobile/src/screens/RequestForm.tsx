import { View, Text } from "react-native";
import { theme } from "../theme";

// Fluxo 3 / RF04 - descrição, data, horário, local, valor
export default function RequestForm() {
  return (
    <View style={{ flex: 1, padding: 20, backgroundColor: theme.colors.bg }}>
      <Text style={{ fontSize: theme.font.title }}>RequestForm</Text>
    </View>
  );
}
