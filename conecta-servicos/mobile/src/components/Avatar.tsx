import { Image, Text, View } from "react-native";
import { urlImagem } from "../api/client";
import { theme } from "../theme";

type Props = {
  uri?: string | null;
  nome: string;
  tamanho?: number;
  destaque?: boolean; // se informado, reserva uma borda (visível só quando true), como o ícone de perfil do Instagram
};

const iniciais = (n: string) => n.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("");

// foto de perfil redonda; sem foto, mostra as iniciais do nome
export default function Avatar({ uri, nome, tamanho = 40, destaque }: Props) {
  const forma = {
    width: tamanho,
    height: tamanho,
    borderRadius: tamanho / 2,
    backgroundColor: theme.colors.card,
    ...(destaque === undefined ? {} : { borderWidth: 2, borderColor: destaque ? theme.colors.text : "transparent" }),
  };
  return uri ? (
    <Image source={{ uri: urlImagem(uri) }} style={forma} accessibilityLabel={`Foto de ${nome}`} />
  ) : (
    <View style={{ ...forma, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ fontSize: tamanho * 0.38, fontWeight: "700", color: theme.colors.primary }}>{iniciais(nome)}</Text>
    </View>
  );
}