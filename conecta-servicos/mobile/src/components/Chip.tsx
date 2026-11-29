import { Pressable, Text } from "react-native";
import { theme } from "../theme";

type Props = { texto: string; ativo: boolean; onPress: () => void };

export default function Chip({ texto, ativo, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: ativo }}
      onPress={onPress}
      style={{
        minHeight: 48,
        justifyContent: "center",
        paddingHorizontal: 16,
        borderRadius: 24,
        borderWidth: 2,
        borderColor: theme.colors.primary,
        backgroundColor: ativo ? theme.colors.primary : theme.colors.bg,
      }}
    >
      <Text style={{ fontSize: 16, fontWeight: "600", color: ativo ? "#FFFFFF" : theme.colors.primary }}>{texto}</Text>
    </Pressable>
  );
}