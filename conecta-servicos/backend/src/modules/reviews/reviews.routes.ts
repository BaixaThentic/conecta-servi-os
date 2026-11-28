import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db";
import { auth } from "../../middleware/auth";
import { HttpError } from "../../middleware/error";

export const reviewRoutes = Router();

// RF05 - avaliar prestador após serviço concluído (BL09)
reviewRoutes.post("/", auth, async (req, res) => {
  const d = z.object({ requestId: z.string(), rating: z.number().int().min(1).max(5), comment: z.string().max(500).optional() }).parse(req.body);
  const r = await prisma.serviceRequest.findUnique({ where: { id: d.requestId } });
  if (!r || r.contractorId !== req.userId) throw new HttpError(404, "Pedido não encontrado");
  if (r.status !== "COMPLETED") throw new HttpError(409, "Só é possível avaliar serviços concluídos");
  if (await prisma.review.findUnique({ where: { requestId: r.id } })) throw new HttpError(409, "Pedido já avaliado");
  res.status(201).json(await prisma.review.create({
    data: { requestId: r.id, authorId: req.userId!, providerId: r.providerId, rating: d.rating, comment: d.comment },
  }));
});
