import { ActivityIndicator, View } from "react-native";
import { theme } from "../theme";

export default function Carregando() {
  return (
    <View style={{ flex: 1, justifyContent: "center", backgroundColor: theme.colors.bg }}>
      <ActivityIndicator size="large" color={theme.colors.primary} />
    </View>
  );
}