import { Router } from "express";
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { prisma } from "../../db";
import { auth } from "../../middleware/auth";
import { HttpError } from "../../middleware/error";
import { config } from "../../config";

export const providerRoutes = Router();

const avg = (r: { rating: number }[]) => (r.length ? r.reduce((s, x) => s + x.rating, 0) / r.length : null);

// RF03 - busca por tipo de serviço e bairro (BL03)
providerRoutes.get("/", async (req, res) => {
  const q = z.object({ categoryId: z.coerce.number().optional(), neighborhoodId: z.coerce.number().optional() }).parse(req.query);
  const list = await prisma.providerProfile.findMany({
    where: {
      // só lista perfis completos (com ao menos um serviço e um bairro)
      categories: { some: q.categoryId ? { id: q.categoryId } : {} },
      neighborhoods: { some: q.neighborhoodId ? { id: q.neighborhoodId } : {} },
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

// fotos de trabalhos anteriores: o app envia a imagem em base64; o arquivo fica em backend/uploads
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_FOTO = 5 * 1024 * 1024;
providerRoutes.post("/me/photos", auth, async (req, res) => {
  const d = z.object({ imageBase64: z.string().min(1), mimeType: z.string() }).parse(req.body);
  const ext = EXT[d.mimeType];
  if (!ext) throw new HttpError(400, "Envie uma imagem JPG, PNG ou WebP");
  const buf = Buffer.from(d.imageBase64, "base64");
  if (buf.length === 0 || buf.length > MAX_FOTO) throw new HttpError(400, "Imagem inválida ou maior que 5 MB");
  if (!(await prisma.providerProfile.findUnique({ where: { userId: req.userId! } }))) throw new HttpError(403, "Usuário não é prestador");
  await mkdir(config.uploadsDir, { recursive: true });
  const nome = `${randomUUID()}.${ext}`;
  await writeFile(path.join(config.uploadsDir, nome), buf);
  res.status(201).json(await prisma.workPhoto.create({ data: { providerId: req.userId!, url: `/uploads/${nome}` } }));
});

providerRoutes.delete("/me/photos/:id", auth, async (req, res) => {
  const foto = await prisma.workPhoto.findUnique({ where: { id: String(req.params.id) } });
  if (!foto || foto.providerId !== req.userId) throw new HttpError(404, "Foto não encontrada");
  await prisma.workPhoto.delete({ where: { id: foto.id } });
  if (foto.url.startsWith("/uploads/")) await unlink(path.join(config.uploadsDir, path.basename(foto.url))).catch(() => {});
  res.status(204).end();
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

// perfil completo (exige login); o contato só é liberado ao próprio prestador
// ou depois de um combinado confirmado entre os dois (RNF02)
providerRoutes.get("/:id", auth, async (req, res) => {
  const id = String(req.params.id);
  const p = await prisma.providerProfile.findUnique({
    where: { userId: id },
    include: {
      user: { select: { name: true, reviewsReceived: { select: { rating: true, comment: true, createdAt: true }, orderBy: { createdAt: "desc" } } } },
      categories: true, neighborhoods: true, photos: true,
    },
  });
  if (!p) throw new HttpError(404, "Prestador não encontrado");
  const liberado = id === req.userId || !!(await prisma.serviceRequest.findFirst({
    where: { providerId: id, contractorId: req.userId, status: { in: ["CONFIRMED", "COMPLETED"] } },
    select: { id: true },
  }));
  res.json({ ...p, contactPhone: liberado ? p.contactPhone : null, rating: avg(p.user.reviewsReceived) });
});