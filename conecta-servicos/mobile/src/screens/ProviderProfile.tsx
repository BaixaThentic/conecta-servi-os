import { View, Text } from "react-native";
import { theme } from "../theme";

// Fluxo 2 / RF05 - perfil, avaliações, fotos, contato
export default function ProviderProfile() {
  return (
    <View style={{ flex: 1, padding: 20, backgroundColor: theme.colors.bg }}>
      <Text style={{ fontSize: theme.font.title }}>ProviderProfile</Text>
    </View>
  );
}
