import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db";
import { auth } from "../../middleware/auth";
import { HttpError } from "../../middleware/error";

export const requestRoutes = Router();
requestRoutes.use(auth);

const notify = (userId: string, message: string) => prisma.notification.create({ data: { userId, message } });

async function getMine(id: string, userId: string) {
  const r = await prisma.serviceRequest.findUnique({ where: { id } });
  if (!r || (r.contractorId !== userId && r.providerId !== userId)) throw new HttpError(404, "Pedido não encontrado");
  return r;
}
const other = (r: { contractorId: string; providerId: string }, me: string) => (r.contractorId === me ? r.providerId : r.contractorId);

// RF04 - contratante solicita serviço (BL04)
requestRoutes.post("/", async (req, res) => {
  const d = z.object({
    providerId: z.string(), categoryId: z.number(), neighborhoodId: z.number(),
    description: z.string().min(5), address: z.string().optional(),
    scheduledAt: z.coerce.date(), suggestedPrice: z.number().positive().optional(),
  }).parse(req.body);
  if (d.providerId === req.userId) throw new HttpError(400, "Você não pode contratar a si mesmo");
  if (d.scheduledAt <= new Date()) throw new HttpError(400, "Escolha uma data futura");
  const provider = await prisma.user.findUnique({ where: { id: d.providerId } });
  if (!provider?.isProvider) throw new HttpError(404, "Prestador não encontrado");
  const r = await prisma.serviceRequest.create({ data: { ...d, contractorId: req.userId! } });
  await notify(d.providerId, "Você recebeu um novo pedido de serviço.");
  res.status(201).json(r);
});

requestRoutes.get("/mine", async (req, res) =>
  res.json(await prisma.serviceRequest.findMany({
    where: { OR: [{ contractorId: req.userId }, { providerId: req.userId }] },
    include: {
      category: true, neighborhood: true,
      contractor: { select: { name: true } }, provider: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  })));

// detalhe do pedido; o contato da outra parte só aparece depois que o combinado é confirmado (RNF02)
requestRoutes.get("/:id", async (req, res) => {
  const r = await prisma.serviceRequest.findUnique({
    where: { id: String(req.params.id) },
    include: {
      category: true, neighborhood: true, review: true,
      contractor: { select: { name: true, phone: true } },
      provider: { select: { name: true, phone: true, providerProfile: { select: { contactPhone: true } } } },
    },
  });
  if (!r || (r.contractorId !== req.userId && r.providerId !== req.userId)) throw new HttpError(404, "Pedido não encontrado");
  const souPrestador = r.providerId === req.userId;
  const liberado = r.status === "CONFIRMED" || r.status === "COMPLETED";
  const { contractor, provider, ...pedido } = r;
  const telefone = souPrestador ? contractor.phone : provider.providerProfile?.contactPhone || provider.phone;
  res.json({
    ...pedido,
    contractorName: contractor.name, providerName: provider.name,
    otherName: souPrestador ? contractor.name : provider.name,
    otherPhone: liberado ? telefone : null,
  });
});

// propor alteração de valor/data (BL05): zera a confirmação da outra parte
requestRoutes.post("/:id/counter", async (req, res) => {
  const d = z.object({ agreedPrice: z.number().positive().optional(), scheduledAt: z.coerce.date().optional() }).parse(req.body);
  if (d.agreedPrice === undefined && !d.scheduledAt) throw new HttpError(400, "Informe um novo valor ou uma nova data");
  if (d.scheduledAt && d.scheduledAt <= new Date()) throw new HttpError(400, "Escolha uma data futura");
  const r = await getMine(String(req.params.id), req.userId!);
  if (!["PENDING", "COUNTER_PROPOSED"].includes(r.status)) throw new HttpError(409, "Pedido não pode mais ser alterado");
  const isProvider = r.providerId === req.userId;
  const u = await prisma.serviceRequest.update({
    where: { id: r.id },
    data: { ...d, status: "COUNTER_PROPOSED", confirmedByProvider: isProvider, confirmedByContractor: !isProvider },
  });
  await notify(other(r, req.userId!), "O combinado foi alterado. Confira e confirme.");
  res.json(u);
});

// confirmar combinado: vira CONFIRMED quando as duas partes confirmam
requestRoutes.post("/:id/confirm", async (req, res) => {
  const r = await getMine(String(req.params.id), req.userId!);
  if (!["PENDING", "COUNTER_PROPOSED"].includes(r.status)) throw new HttpError(409, "Pedido não está aguardando confirmação");
  const price = r.agreedPrice ?? r.suggestedPrice;
  if (!price) throw new HttpError(400, "Defina um valor antes de confirmar");
  const isProvider = r.providerId === req.userId;
  const byProvider = isProvider || r.confirmedByProvider;
  const byContractor = !isProvider || r.confirmedByContractor;
  const u = await prisma.serviceRequest.update({
    where: { id: r.id },
    data: {
      agreedPrice: price, confirmedByProvider: byProvider, confirmedByContractor: byContractor,
      status: byProvider && byContractor ? "CONFIRMED" : r.status,
    },
  });
  if (u.status === "CONFIRMED") await notify(other(r, req.userId!), "Serviço confirmado pelas duas partes.");
  res.json(u);
});

async function transition(id: string, userId: string, to: "REFUSED" | "CANCELLED" | "COMPLETED", from: string[], msg: string) {
  const r = await getMine(id, userId);
  if (!from.includes(r.status)) throw new HttpError(409, `Não é possível mudar de ${r.status} para ${to}`);
  const u = await prisma.serviceRequest.update({ where: { id }, data: { status: to } });
  await notify(other(r, userId), msg);
  return u;
}
requestRoutes.post("/:id/refuse", async (req, res) => {
  const r = await getMine(String(req.params.id), req.userId!);
  if (r.providerId !== req.userId) throw new HttpError(403, "Só o prestador pode recusar");
  res.json(await transition(r.id, req.userId!, "REFUSED", ["PENDING", "COUNTER_PROPOSED"], "O prestador recusou o pedido."));
});
requestRoutes.post("/:id/cancel", async (req, res) =>
  res.json(await transition(String(req.params.id), req.userId!, "CANCELLED", ["PENDING", "COUNTER_PROPOSED", "CONFIRMED"], "O pedido foi cancelado.")));
requestRoutes.post("/:id/complete", async (req, res) => {
  const r = await getMine(String(req.params.id), req.userId!);
  if (r.scheduledAt > new Date()) throw new HttpError(409, "Só é possível concluir depois do horário combinado");
  res.json(await transition(r.id, req.userId!, "COMPLETED", ["CONFIRMED"], "O serviço foi marcado como concluído."));
});