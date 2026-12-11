import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import Avatar from "../components/Avatar";
import Botao from "../components/Botao";
import Carregando from "../components/Carregando";
import { api, definirMe, type Me } from "../api/client";
import { useMe } from "../api/useMe";
import { theme } from "../theme";
import { campo, erroTexto, rotulo } from "../theme/estilos";

const okTexto = { fontSize: 16, color: theme.colors.primary, fontWeight: "700" } as const;
const mensagem = (e: unknown, padrao: string) => (e instanceof Error ? e.message : padrao);

// editar o perfil do usuário: foto, nome, telefone e senha
export default function EditProfile() {
  const me = useMe();
  const [pronto, setPronto] = useState(false);
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [erroFoto, setErroFoto] = useState("");
  const [enviandoFoto, setEnviandoFoto] = useState(false);
  const [erro, setErro] = useState("");
  const [ok, setOk] = useState("");
  const [salvando, setSalvando] = useState(false);

  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirma, setConfirma] = useState("");
  const [erroSenha, setErroSenha] = useState("");
  const [okSenha, setOkSenha] = useState("");
  const [trocando, setTrocando] = useState(false);

  // preenche os campos uma vez, quando o usuário carrega
  useEffect(() => {
    if (me && !pronto) {
      setNome(me.name);
      setTelefone(me.phone);
      setPronto(true);
    }
  }, [me, pronto]);

  async function trocarFoto() {
    setErroFoto("");
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.5, base64: true });
    if (r.canceled) return;
    const a = r.assets[0];
    if (!a.base64) return setErroFoto("Não foi possível ler a imagem.");
    setEnviandoFoto(true);
    try {
      definirMe(await api<Me>("/users/me/avatar", { method: "POST", body: { imageBase64: a.base64, mimeType: a.mimeType ?? "image/jpeg" } }));
    } catch (e) {
      setErroFoto(mensagem(e, "Não foi possível enviar a foto."));
    } finally {
      setEnviandoFoto(false);
    }
  }

  function removerFoto() {
    Alert.alert("Remover foto", "Quer mesmo remover a sua foto de perfil?", [
      { text: "Voltar", style: "cancel" },
      {
        text: "Remover",
        style: "destructive",
        onPress: async () => {
          try {
            definirMe(await api<Me>("/users/me/avatar", { method: "DELETE" }));
          } catch (e) {
            setErroFoto(mensagem(e, "Não foi possível remover a foto."));
          }
        },
      },
    ]);
  }

  async function salvar() {
    setOk("");
    const nomeLimpo = nome.trim();
    const fone = telefone.replace(/\D/g, "");
    if (nomeLimpo.length < 2) return setErro("Digite o seu nome.");
    if (fone.length < 10) return setErro("Digite o telefone com DDD. Exemplo: 83999990000.");
    setErro("");
    setSalvando(true);
    try {
      definirMe(await api<Me>("/users/me", { method: "PUT", body: { name: nomeLimpo, phone: fone } }));
      setTelefone(fone);
      setOk("Dados salvos!");
    } catch (e) {
      setErro(mensagem(e, "Não foi possível salvar."));
    } finally {
      setSalvando(false);
    }
  }

  async function trocarSenha() {
    setOkSenha("");
    if (!senhaAtual) return setErroSenha("Digite a sua senha atual.");
    if (novaSenha.length < 6) return setErroSenha("A nova senha precisa ter pelo menos 6 caracteres.");
    if (novaSenha !== confirma) return setErroSenha("A confirmação não é igual à nova senha.");
    setErroSenha("");
    setTrocando(true);
    try {
      await api("/users/me/password", { method: "PUT", body: { currentPassword: senhaAtual, newPassword: novaSenha } });
      setSenhaAtual("");
      setNovaSenha("");
      setConfirma("");
      setOkSenha("Senha alterada!");
    } catch (e) {
      setErroSenha(mensagem(e, "Não foi possível alterar a senha."));
    } finally {
      setTrocando(false);
    }
  }

  if (!me || !pronto) return <Carregando />;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: theme.colors.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: "center", gap: 12 }}>
          <Avatar uri={me.avatarUrl} nome={me.name} tamanho={120} />
          {enviandoFoto ? (
            <ActivityIndicator size="large" color={theme.colors.primary} />
          ) : (
            <View style={{ alignSelf: "stretch", gap: 10 }}>
              <Botao titulo={me.avatarUrl ? "Trocar foto" : "Escolher foto"} variante="secundario" onPress={trocarFoto} />
              {me.avatarUrl ? <Botao titulo="Remover foto" variante="secundario" onPress={removerFoto} /> : null}
            </View>
          )}
          {erroFoto ? <Text style={erroTexto}>{erroFoto}</Text> : null}
        </View>

        <Text style={rotulo}>Nome</Text>
        <TextInput style={campo} value={nome} onChangeText={setNome} placeholder="Como podemos chamar você?" autoCapitalize="words" />

        <Text style={rotulo}>Telefone (usado para entrar)</Text>
        <TextInput style={campo} value={telefone} onChangeText={setTelefone} placeholder="(00) 00000-0000" keyboardType="phone-pad" />

        {erro ? <Text style={{ ...erroTexto, marginTop: 12 }}>{erro}</Text> : null}
        {ok ? <Text style={{ ...okTexto, marginTop: 12 }}>{ok}</Text> : null}
        <View style={{ marginTop: 16 }}>
          {salvando ? <ActivityIndicator size="large" color={theme.colors.primary} /> : <Botao titulo="Salvar dados" onPress={salvar} />}
        </View>

        <Text style={{ fontSize: theme.font.title, fontWeight: "700", color: theme.colors.text, marginTop: 40 }}>Alterar senha</Text>

        <Text style={rotulo}>Senha atual</Text>
        <TextInput style={campo} value={senhaAtual} onChangeText={setSenhaAtual} secureTextEntry autoCapitalize="none" />

        <Text style={rotulo}>Nova senha</Text>
        <TextInput style={campo} value={novaSenha} onChangeText={setNovaSenha} secureTextEntry autoCapitalize="none" placeholder="Pelo menos 6 caracteres" />

        <Text style={rotulo}>Repita a nova senha</Text>
        <TextInput style={campo} value={confirma} onChangeText={setConfirma} secureTextEntry autoCapitalize="none" />

        {erroSenha ? <Text style={{ ...erroTexto, marginTop: 12 }}>{erroSenha}</Text> : null}
        {okSenha ? <Text style={{ ...okTexto, marginTop: 12 }}>{okSenha}</Text> : null}
        <View style={{ marginTop: 16 }}>
          {trocando ? <ActivityIndicator size="large" color={theme.colors.primary} /> : <Botao titulo="Alterar senha" variante="secundario" onPress={trocarSenha} />}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}