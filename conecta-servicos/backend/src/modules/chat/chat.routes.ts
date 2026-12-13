import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db";
import { auth } from "../../middleware/auth";
import { HttpError } from "../../middleware/error";

export const chatRoutes = Router();
chatRoutes.use(auth);

// a conversa fica aberta enquanto o pedido está em andamento; depois disso, só leitura
const ATIVOS = ["PENDING", "COUNTER_PROPOSED", "CONFIRMED"];

async function pedidoDoUsuario(id: string, userId: string) {
  const r = await prisma.serviceRequest.findUnique({ where: { id }, select: { id: true, status: true, contractorId: true, providerId: true } });
  if (!r || (r.contractorId !== userId && r.providerId !== userId)) throw new HttpError(404, "Pedido não encontrado");
  return r;
}

const publica = (m: { id: string; senderId: string; texto: string; createdAt: Date }) => ({
  id: m.id, senderId: m.senderId, texto: m.texto, createdAt: m.createdAt,
});

// mensagens não lidas por pedido, para os indicadores do app (precisa vir antes de "/:requestId")
chatRoutes.get("/unread", async (req, res) => {
  const grupos = await prisma.mensagem.groupBy({
    by: ["requestId"],
    where: {
      lida: false,
      senderId: { not: req.userId! },
      request: { OR: [{ contractorId: req.userId! }, { providerId: req.userId! }] },
    },
    _count: { _all: true },
  });
  res.json(grupos.map((g) => ({ requestId: g.requestId, total: g._count._all })));
});

// conversa do pedido; "after" (data ISO) devolve só as mensagens mais novas, para a atualização automática
chatRoutes.get("/:requestId", async (req, res) => {
  const pedido = await pedidoDoUsuario(String(req.params.requestId), req.userId!);
  const { after } = z.object({ after: z.coerce.date().optional() }).parse(req.query);
  const mensagens = after
    ? await prisma.mensagem.findMany({ where: { requestId: pedido.id, createdAt: { gt: after } }, orderBy: { createdAt: "asc" }, take: 200 })
    : (await prisma.mensagem.findMany({ where: { requestId: pedido.id }, orderBy: { createdAt: "desc" }, take: 200 })).reverse();
  // abrir a conversa marca como lidas as mensagens da outra pessoa
  await prisma.mensagem.updateMany({ where: { requestId: pedido.id, senderId: { not: req.userId! }, lida: false }, data: { lida: true } });
  res.json({ ativo: ATIVOS.includes(pedido.status), mensagens: mensagens.map(publica) });
});

chatRoutes.post("/:requestId", async (req, res) => {
  const pedido = await pedidoDoUsuario(String(req.params.requestId), req.userId!);
  if (!ATIVOS.includes(pedido.status)) throw new HttpError(409, "Esta conversa foi encerrada");
  const { texto } = z.object({ texto: z.string().trim().min(1).max(1000) }).parse(req.body);
  const m = await prisma.mensagem.create({ data: { requestId: pedido.id, senderId: req.userId!, texto } });
  res.status(201).json(publica(m));
});