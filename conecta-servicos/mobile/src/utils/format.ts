const dois = (n: number) => String(n).padStart(2, "0");
const soDigitos = (t: string) => t.replace(/\D/g, "");

// máscaras para digitar sem teclado de data: 18062026 -> 18/06/2026 ; 1400 -> 14:00
export function maskData(t: string) {
  const d = soDigitos(t).slice(0, 8);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join("/");
}
export function maskHora(t: string) {
  const d = soDigitos(t).slice(0, 4);
  return [d.slice(0, 2), d.slice(2)].filter(Boolean).join(":");
}

// "18/06/2026" + "14:00" -> Date (ou null se for inválida, ex.: 31/02)
export function parseDataHora(data: string, hora: string): Date | null {
  const d = data.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  const h = hora.match(/^(\d{2}):(\d{2})$/);
  if (!d || !h) return null;
  const [dia, mes, ano, hh, mm] = [+d[1], +d[2], +d[3], +h[1], +h[2]];
  const r = new Date(ano, mes - 1, dia, hh, mm);
  const ok = r.getFullYear() === ano && r.getMonth() === mes - 1 && r.getDate() === dia && r.getHours() === hh && r.getMinutes() === mm;
  return ok ? r : null;
}

export function formatarDataHora(iso: string) {
  const d = new Date(iso);
  return `${dois(d.getDate())}/${dois(d.getMonth() + 1)}/${d.getFullYear()} às ${dois(d.getHours())}:${dois(d.getMinutes())}`;
}

// o Prisma devolve Decimal como texto ("170.00")
export function formatarPreco(v: string | number | null | undefined) {
  if (v === null || v === undefined || v === "") return "—";
  return "R$ " + Number(v).toFixed(2).replace(".", ",");
}

// "170", "170,50" ou "R$ 170,50" -> número (ou null)
export function parsePreco(t: string): number | null {
  const n = Number(t.replace(/[^\d,.]/g, "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : null;
}

export const STATUS: Record<string, { texto: string; cor: string }> = {
  PENDING: { texto: "Aguardando resposta", cor: "#8A5A00" },
  COUNTER_PROPOSED: { texto: "Alteração proposta", cor: "#8A5A00" },
  CONFIRMED: { texto: "Confirmado", cor: "#1F5C45" },
  REFUSED: { texto: "Recusado", cor: "#B00020" },
  CANCELLED: { texto: "Cancelado", cor: "#B00020" },
  COMPLETED: { texto: "Concluído", cor: "#1F5C45" },
};

// telefone digitado pelo usuário -> link de ligação / WhatsApp (Brasil)
export const linkTelefone = (t: string) => `tel:${soDigitos(t)}`;
export function linkWhatsApp(t: string) {
  const d = soDigitos(t);
  return `https://wa.me/${d.startsWith("55") && d.length > 11 ? d : "55" + d}`;
}