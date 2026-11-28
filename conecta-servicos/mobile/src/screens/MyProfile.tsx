import { View, Text } from "react-native";
import { theme } from "../theme";

// Fluxo 4 / RF02, RF07 - editar perfil profissional
export default function MyProfile() {
  return (
    <View style={{ flex: 1, padding: 20, backgroundColor: theme.colors.bg }}>
      <Text style={{ fontSize: theme.font.title }}>MyProfile</Text>
    </View>
  );
}
