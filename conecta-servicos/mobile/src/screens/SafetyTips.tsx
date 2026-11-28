import { View, Text } from "react-native";
import { theme } from "../theme";

// RF06 - orientações de segurança
export default function SafetyTips() {
  return (
    <View style={{ flex: 1, padding: 20, backgroundColor: theme.colors.bg }}>
      <Text style={{ fontSize: theme.font.title }}>SafetyTips</Text>
    </View>
  );
}
