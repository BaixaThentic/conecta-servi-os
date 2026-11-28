import { View, Text } from "react-native";
import { theme } from "../theme";

// Fluxo 3 - confirmar combinado, propor alteração, recusar, concluir, avaliar
export default function RequestDetail() {
  return (
    <View style={{ flex: 1, padding: 20, backgroundColor: theme.colors.bg }}>
      <Text style={{ fontSize: theme.font.title }}>RequestDetail</Text>
    </View>
  );
}
