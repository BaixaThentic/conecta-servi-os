import { Pressable, Text, View } from "react-native";
import { theme } from "../theme";

type Props = { valor: number; onChange?: (n: number) => void; tamanho?: number };

// exibe a nota; se receber onChange, vira um seletor de 1 a 5 estrelas
export default function Estrelas({ valor, onChange, tamanho = 22 }: Props) {
  return (
    <View style={{ flexDirection: "row", gap: onChange ? 8 : 2 }}>
      {[1, 2, 3, 4, 5].map((n) => {
        const estrela = <Text style={{ fontSize: onChange ? 36 : tamanho, color: theme.colors.primary }}>{n <= Math.round(valor) ? "★" : "☆"}</Text>;
        return onChange ? (
          <Pressable key={n} onPress={() => onChange(n)} accessibilityRole="button" accessibilityLabel={`${n} estrelas`} hitSlop={6}>
            {estrela}
          </Pressable>
        ) : (
          <View key={n}>{estrela}</View>
        );
      })}
    </View>
  );
}