import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db";
import { auth } from "../../middleware/auth";
import { HttpError } from "../../middleware/error";

export const providerRoutes = Router();

const avg = (r: { rating: number }[]) => (r.length ? r.reduce((s, x) => s + x.rating, 0) / r.length : null);

// RF03 - busca por tipo de serviço e bairro (BL03)
providerRoutes.get("/", async (req, res) => {
  const q = z.object({ categoryId: z.coerce.number().optional(), neighborhoodId: z.coerce.number().optional() }).parse(req.query);
  const list = await prisma.providerProfile.findMany({
    where: {
      categories: q.categoryId ? { some: { id: q.categoryId } } : undefined,
      neighborhoods: q.neighborhoodId ? { some: { id: q.neighborhoodId } } : undefined,
    },
    include: { user: { select: { id: true, name: true, reviewsReceived: { select: { rating: true } } } }, categories: true, neighborhoods: true },
  });
  // RNF02: a busca não expõe telefone/contato
  res.json(list.map(p => ({
    id: p.userId, name: p.user.name, categories: p.categories, neighborhoods: p.neighborhoods,
    rating: avg(p.user.reviewsReceived), reviewCount: p.user.reviewsReceived.length,
  })));
});

// RF02 - atualizar o próprio perfil (BL02, BL12)
const profileSchema = z.object({
  bio: z.string().optional(), availability: z.string().optional(), contactPhone: z.string().optional(),
  instagramUrl: z.string().url().optional().or(z.literal("")), facebookUrl: z.string().url().optional().or(z.literal("")),
  categoryIds: z.array(z.number()).optional(), neighborhoodIds: z.array(z.number()).optional(),
});
providerRoutes.put("/me", auth, async (req, res) => {
  const { categoryIds, neighborhoodIds, ...rest } = profileSchema.parse(req.body);
  const exists = await prisma.providerProfile.findUnique({ where: { userId: req.userId! } });
  if (!exists) throw new HttpError(403, "Usuário não é prestador");
  const profile = await prisma.providerProfile.update({
    where: { userId: req.userId! },
    data: {
      ...rest,
      categories: categoryIds ? { set: categoryIds.map(id => ({ id })) } : undefined,
      neighborhoods: neighborhoodIds ? { set: neighborhoodIds.map(id => ({ id })) } : undefined,
    },
  });
  res.json(profile);
});

// fotos de trabalhos anteriores (upload real fica para depois: por ora recebe URL)
providerRoutes.post("/me/photos", auth, async (req, res) => {
  const { url } = z.object({ url: z.string().url() }).parse(req.body);
  res.status(201).json(await prisma.workPhoto.create({ data: { providerId: req.userId!, url } }));
});

// perfil do próprio prestador (precisa vir antes de "/:id")
providerRoutes.get("/me", auth, async (req, res) => {
  const p = await prisma.providerProfile.findUnique({
    where: { userId: req.userId! },
    include: { categories: true, neighborhoods: true, photos: true },
  });
  if (!p) throw new HttpError(403, "Usuário não é prestador");
  res.json(p);
});

// perfil completo (contato só para usuários logados)
providerRoutes.get("/:id", auth, async (req, res) => {
  const p = await prisma.providerProfile.findUnique({
    where: { userId: String(req.params.id) },
    include: {
      user: { select: { name: true, reviewsReceived: { select: { rating: true, comment: true, createdAt: true }, orderBy: { createdAt: "desc" } } } },
      categories: true, neighborhoods: true, photos: true,
    },
  });
  if (!p) throw new HttpError(404, "Prestador não encontrado");
  res.json({ ...p, rating: avg(p.user.reviewsReceived) });
});
