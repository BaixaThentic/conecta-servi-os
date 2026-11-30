import { theme } from "./index";

export const campo = {
  fontSize: theme.font.body,
  borderWidth: 2,
  borderColor: "#B8C4BD",
  borderRadius: theme.radius,
  paddingHorizontal: 14,
  paddingVertical: 12,
  color: theme.colors.text,
} as const;

export const rotulo = { fontSize: 16, fontWeight: "700", marginTop: 16, marginBottom: 6 } as const;

export const cartao = { backgroundColor: theme.colors.card, borderRadius: theme.radius, padding: 16 } as const;

export const erroTexto = { fontSize: 16, color: "#B00020", fontWeight: "600" } as const;