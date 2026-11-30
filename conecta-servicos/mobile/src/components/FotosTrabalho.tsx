import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import Botao from "./Botao";
import { api, urlImagem } from "../api/client";
import { theme } from "../theme";
import { erroTexto } from "../theme/estilos";

type Foto = { id: string; url: string };

// RF02: fotos de trabalhos anteriores (escolhe da galeria e envia ao servidor)
export default function FotosTrabalho() {
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    api<{ photos: Foto[] }>("/providers/me").then((p) => setFotos(p.photos)).catch(() => {});
  }, []);

  async function adicionar() {
    setErro("");
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.5, base64: true });
    if (r.canceled) return;
    const a = r.assets[0];
    if (!a.base64) return setErro("Não foi possível ler a imagem.");
    setEnviando(true);
    try {
      const nova = await api<Foto>("/providers/me/photos", {
        method: "POST",
        body: { imageBase64: a.base64, mimeType: a.mimeType ?? "image/jpeg" },
      });
      setFotos((f) => [...f, nova]);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível enviar a foto.");
    } finally {
      setEnviando(false);
    }
  }

  function remover(id: string) {
    Alert.alert("Remover foto", "Quer mesmo remover esta foto?", [
      { text: "Voltar", style: "cancel" },
      {
        text: "Remover",
        style: "destructive",
        onPress: async () => {
          try {
            await api(`/providers/me/photos/${id}`, { method: "DELETE" });
            setFotos((f) => f.filter((x) => x.id !== id));
          } catch (e) {
            setErro(e instanceof Error ? e.message : "Não foi possível remover.");
          }
        },
      },
    ]);
  }

  return (
    <View style={{ gap: 12 }}>
      {fotos.length > 0 ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          {fotos.map((f) => (
            <View key={f.id} style={{ alignItems: "center" }}>
              <Image source={{ uri: urlImagem(f.url) }} style={{ width: 100, height: 100, borderRadius: 8, backgroundColor: theme.colors.card }} />
              <Pressable onPress={() => remover(f.id)} accessibilityRole="button" accessibilityLabel="Remover foto" style={{ paddingVertical: 8 }}>
                <Text style={{ fontSize: 15, fontWeight: "700", color: "#B00020" }}>Remover</Text>
              </Pressable>
            </View>
          ))}
        </View>
      ) : (
        <Text style={{ fontSize: 16, color: theme.colors.muted }}>Nenhuma foto ainda. Mostre serviços que você já fez.</Text>
      )}
      {erro ? <Text style={erroTexto}>{erro}</Text> : null}
      {enviando ? <ActivityIndicator size="large" color={theme.colors.primary} /> : <Botao titulo="Adicionar foto" variante="secundario" onPress={adicionar} />}
    </View>
  );
}