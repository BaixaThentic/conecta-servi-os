import { Pressable, Text } from "react-native";
import { theme } from "../theme";

type Props = {
  titulo: string;
  subtitulo?: string;
  onPress: () => void;
  variante?: "primario" | "secundario";
  desabilitado?: boolean;
};

export default function Botao({ titulo, subtitulo, onPress, variante = "primario", desabilitado }: Props) {
  const primario = variante === "primario";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      onPress={onPress}
      disabled={desabilitado}
      style={({ pressed }) => ({
        minHeight: 64,
        justifyContent: "center",
        paddingHorizontal: 18,
        paddingVertical: 12,
        borderRadius: theme.radius,
        backgroundColor: primario ? theme.colors.primary : theme.colors.card,
        borderWidth: primario ? 0 : 2,
        borderColor: theme.colors.primary,
        opacity: desabilitado ? 0.5 : pressed ? 0.85 : 1,
      })}
    >
      <Text style={{ fontSize: theme.font.button, fontWeight: "700", color: primario ? "#FFFFFF" : theme.colors.primary }}>
        {titulo}
      </Text>
      {subtitulo ? (
        <Text style={{ fontSize: 15, marginTop: 2, color: primario ? "#E6F0EA" : theme.colors.muted }}>{subtitulo}</Text>
      ) : null}
    </Pressable>
  );
}