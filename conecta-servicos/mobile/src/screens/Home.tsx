import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Botao from "../components/Botao";
import Carregando from "../components/Carregando";
import Chip from "../components/Chip";
import { api, getMe } from "../api/client";
import { useNav } from "../navigation/ref";
import { theme } from "../theme";
import { cartao, erroTexto, rotulo } from "../theme/estilos";

type Item = { id: number; name: string };

// Fluxo 2 / RF03 - busca por serviço e bairro
export default function Home() {
  const navigation = useNav();
  const [nome, setNome] = useState("");
  const [categorias, setCategorias] = useState<Item[]>([]);
  const [bairros, setBairros] = useState<Item[]>([]);
  const [catSel, setCatSel] = useState<number | undefined>();
  const [baiSel, setBaiSel] = useState<number | undefined>();
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const [me, cats, bais] = await Promise.all([getMe(), api<Item[]>("/categories"), api<Item[]>("/neighborhoods")]);
        setNome(me.name.split(" ")[0]);
        setCategorias(cats);
        setBairros(bais);
      } catch (e) {
        setErro(e instanceof Error ? e.message : "Não foi possível carregar.");
      } finally {
        setCarregando(false);
      }
    })();
  }, []);

  if (carregando) return <Carregando />;

  return (
    <ScrollView style={{ backgroundColor: theme.colors.bg }} contentContainerStyle={{ padding: 24, paddingBottom: 48 }}>
      <Text style={{ fontSize: theme.font.title, fontWeight: "700", color: theme.colors.text }}>Olá, {nome}</Text>
      <Text style={{ fontSize: theme.font.body, color: theme.colors.muted, marginTop: 4 }}>Que serviço você precisa hoje?</Text>

      <Text style={rotulo}>Serviço</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {categorias.map((c) => (
          <Chip key={c.id} texto={c.name} ativo={catSel === c.id} onPress={() => setCatSel(catSel === c.id ? undefined : c.id)} />
        ))}
      </View>

      <Text style={rotulo}>Bairro de Patos–PB</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {bairros.map((b) => (
          <Chip key={b.id} texto={b.name} ativo={baiSel === b.id} onPress={() => setBaiSel(baiSel === b.id ? undefined : b.id)} />
        ))}
      </View>

      {erro ? <Text style={{ ...erroTexto, marginTop: 16 }}>{erro}</Text> : null}

      <View style={{ marginTop: 24 }}>
        <Botao
          titulo="Buscar profissionais"
          subtitulo={catSel || baiSel ? undefined : "Sem filtros, mostra todos"}
          onPress={() => navigation.navigate("Results", { categoryId: catSel, neighborhoodId: baiSel })}
        />
      </View>

      <Pressable
        onPress={() => navigation.navigate("SafetyTips")}
        accessibilityRole="button"
        style={{ ...cartao, marginTop: 28 }}
      >
        <Text style={{ fontSize: 18, fontWeight: "700", color: theme.colors.primary }}>Combine tudo com clareza</Text>
        <Text style={{ fontSize: 16, color: theme.colors.text, marginTop: 4 }}>
          Confirme valor, data e local antes do serviço. Toque para ver dicas de segurança.
        </Text>
      </Pressable>
    </ScrollView>
  );
}