import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, Text, TextInput, View } from "react-native";
import Botao from "../components/Botao";
import Chip from "../components/Chip";
import FotosTrabalho from "../components/FotosTrabalho";
import { api } from "../api/client";
import { theme } from "../theme";

type Item = { id: number; name: string };
type Perfil = {
  bio?: string | null;
  availability?: string | null;
  contactPhone?: string | null;
  instagramUrl?: string | null;
  facebookUrl?: string | null;
  categories: Item[];
  neighborhoods: Item[];
};

const campo = {
  fontSize: theme.font.body,
  borderWidth: 2,
  borderColor: "#B8C4BD",
  borderRadius: theme.radius,
  paddingHorizontal: 14,
  paddingVertical: 12,
  color: theme.colors.text,
} as const;

const rotulo = { fontSize: 16, fontWeight: "700", marginTop: 16, marginBottom: 6 } as const;

// aceita "instagram.com/fulano" e completa com https://
const normalizarLink = (v: string) => {
  const t = v.trim();
  return t && !/^https?:\/\//i.test(t) ? "https://" + t : t;
};

export default function MyProfile() {
  const [categorias, setCategorias] = useState<Item[]>([]);
  const [bairros, setBairros] = useState<Item[]>([]);
  const [catSel, setCatSel] = useState<number[]>([]);
  const [baiSel, setBaiSel] = useState<number[]>([]);
  const [disponibilidade, setDisponibilidade] = useState("");
  const [contato, setContato] = useState("");
  const [bio, setBio] = useState("");
  const [instagram, setInstagram] = useState("");
  const [facebook, setFacebook] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [msg, setMsg] = useState<{ erro: boolean; texto: string } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [cats, bais, perfil] = await Promise.all([
          api<Item[]>("/categories"),
          api<Item[]>("/neighborhoods"),
          api<Perfil>("/providers/me"),
        ]);
        setCategorias(cats);
        setBairros(bais);
        setCatSel(perfil.categories.map((c) => c.id));
        setBaiSel(perfil.neighborhoods.map((b) => b.id));
        setDisponibilidade(perfil.availability ?? "");
        setContato(perfil.contactPhone ?? "");
        setBio(perfil.bio ?? "");
        setInstagram(perfil.instagramUrl ?? "");
        setFacebook(perfil.facebookUrl ?? "");
      } catch (e) {
        setMsg({ erro: true, texto: e instanceof Error ? e.message : "Não foi possível carregar o perfil." });
      } finally {
        setCarregando(false);
      }
    })();
  }, []);

  const alternar = (lista: number[], setLista: (v: number[]) => void, id: number) =>
    setLista(lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id]);

  async function salvar() {
    if (catSel.length === 0) return setMsg({ erro: true, texto: "Escolha pelo menos um serviço." });
    if (baiSel.length === 0) return setMsg({ erro: true, texto: "Escolha pelo menos um bairro." });

    setMsg(null);
    setSalvando(true);
    try {
      await api("/providers/me", {
        method: "PUT",
        body: {
          bio: bio.trim(),
          availability: disponibilidade.trim(),
          contactPhone: contato.trim(),
          instagramUrl: normalizarLink(instagram),
          facebookUrl: normalizarLink(facebook),
          categoryIds: catSel,
          neighborhoodIds: baiSel,
        },
      });
      setMsg({ erro: false, texto: "Perfil salvo!" });
    } catch (e) {
      const m = e instanceof Error ? e.message : "";
      setMsg({
        erro: true,
        texto: m.includes("Network") || m.includes("fetch failed")
          ? "Não consegui falar com o servidor. Confira a rede e o endereço da API."
          : m || "Não foi possível salvar.",
      });
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) {
    return (
      <View style={{ flex: 1, justifyContent: "center", backgroundColor: theme.colors.bg }}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={{ backgroundColor: theme.colors.bg }} contentContainerStyle={{ padding: 24, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
      <Text style={{ fontSize: theme.font.body, color: theme.colors.muted }}>
        Mantenha seus dados claros e atualizados.
      </Text>

      <Text style={rotulo}>Serviços que ofereço</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {categorias.map((c) => (
          <Chip key={c.id} texto={c.name} ativo={catSel.includes(c.id)} onPress={() => alternar(catSel, setCatSel, c.id)} />
        ))}
      </View>

      <Text style={rotulo}>Bairros que atendo (Patos–PB)</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {bairros.map((b) => (
          <Chip key={b.id} texto={b.name} ativo={baiSel.includes(b.id)} onPress={() => alternar(baiSel, setBaiSel, b.id)} />
        ))}
      </View>

      <Text style={rotulo}>Disponibilidade</Text>
      <TextInput style={campo} value={disponibilidade} onChangeText={setDisponibilidade} placeholder="Ex.: Segunda a sexta, manhã e tarde" />

      <Text style={rotulo}>Telefone ou WhatsApp para contato</Text>
      <TextInput style={campo} value={contato} onChangeText={setContato} placeholder="(83) 00000-0000" keyboardType="phone-pad" />

      <Text style={rotulo}>Sobre mim (opcional)</Text>
      <TextInput style={[campo, { minHeight: 90, textAlignVertical: "top" }]} value={bio} onChangeText={setBio} placeholder="Conte sua experiência" multiline />

      <Text style={rotulo}>Redes sociais (opcional)</Text>
      <TextInput style={campo} value={instagram} onChangeText={setInstagram} placeholder="Link do Instagram" autoCapitalize="none" keyboardType="url" />
      <TextInput style={[campo, { marginTop: 10 }]} value={facebook} onChangeText={setFacebook} placeholder="Link do Facebook" autoCapitalize="none" keyboardType="url" />

      <Text style={rotulo}>Fotos dos trabalhos</Text>
      <FotosTrabalho />

      {msg ? (
        <Text style={{ fontSize: 16, marginTop: 16, color: msg.erro ? "#B00020" : theme.colors.primary, fontWeight: "600" }}>{msg.texto}</Text>
      ) : null}

      <View style={{ marginTop: 20 }}>
        {salvando ? <ActivityIndicator size="large" color={theme.colors.primary} /> : <Botao titulo="Salvar perfil" onPress={salvar} />}
      </View>
    </ScrollView>
  );
}