import { Router } from "express";
import { prisma } from "../../db";
import { auth } from "../../middleware/auth";
import { HttpError } from "../../middleware/error";

export const catalogRoutes = Router();

catalogRoutes.get("/categories", async (_q, res) => res.json(await prisma.category.findMany({ orderBy: { name: "asc" } })));
catalogRoutes.get("/neighborhoods", async (_q, res) => res.json(await prisma.neighborhood.findMany({ orderBy: { name: "asc" } })));

// RF06 - orientações de segurança (BL11)
catalogRoutes.get("/safety-tips", async (_q, res) => res.json(await prisma.safetyTip.findMany()));

// BL10 - faixa de preço média por categoria (serviços concluídos)
catalogRoutes.get("/categories/:id/price-range", async (req, res) => {
  const categoryId = Number(req.params.id);
  if (!Number.isInteger(categoryId)) throw new HttpError(400, "Categoria inválida");
  const agg = await prisma.serviceRequest.aggregate({
    where: { categoryId, status: "COMPLETED", agreedPrice: { not: null } },
    _avg: { agreedPrice: true }, _min: { agreedPrice: true }, _max: { agreedPrice: true }, _count: true,
  });
  res.json({ avg: agg._avg.agreedPrice, min: agg._min.agreedPrice, max: agg._max.agreedPrice, samples: agg._count });
});

// BL08 - notificações do usuário
catalogRoutes.get("/notifications", auth, async (req, res) =>
  res.json(await prisma.notification.findMany({ where: { userId: req.userId }, orderBy: { createdAt: "desc" } })));
catalogRoutes.post("/notifications/read-all", auth, async (req, res) => {
  await prisma.notification.updateMany({ where: { userId: req.userId, read: false }, data: { read: true } });
  res.status(204).end();
});