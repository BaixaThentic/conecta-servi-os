import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { api } from "../api/client";
import { theme } from "../theme";
import { cartao } from "../theme/estilos";
import { formatarPreco } from "../utils/format";

type Faixa = { avg: string | null; min: string | null; max: string | null; samples: number };

// BL10: faixa de preço média da categoria, calculada com serviços já concluídos
export default function FaixaPreco({ categoryId }: { categoryId?: number }) {
  const [faixa, setFaixa] = useState<Faixa | null>(null);

  useEffect(() => {
    setFaixa(null);
    if (!categoryId) return;
    api<Faixa>(`/categories/${categoryId}/price-range`).then(setFaixa).catch(() => {});
  }, [categoryId]);

  if (!categoryId || !faixa) return null;
  return (
    <View style={{ ...cartao, marginVertical: 12 }}>
      <Text style={{ fontSize: 16, fontWeight: "700", color: theme.colors.text }}>Faixa de preço média</Text>
      <Text style={{ fontSize: theme.font.body, marginTop: 4, color: theme.colors.text }}>
        {faixa.samples > 0
          ? `${formatarPreco(faixa.min)} a ${formatarPreco(faixa.max)} (média ${formatarPreco(faixa.avg)})`
          : "Ainda não há serviços concluídos para calcular."}
      </Text>
      {faixa.samples > 0 ? (
        <Text style={{ fontSize: 14, color: theme.colors.muted, marginTop: 2 }}>Com base em {faixa.samples} serviço(s) concluído(s).</Text>
      ) : null}
    </View>
  );
}