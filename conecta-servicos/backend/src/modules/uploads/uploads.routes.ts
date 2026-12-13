import { Router } from "express";
import path from "node:path";
import { prisma } from "../../db";
import { HttpError } from "../../middleware/error";

export const uploadRoutes = Router();

uploadRoutes.get("/:arquivo", async (req, res) => {
  const img = await prisma.imagem.findUnique({ where: { id: path.parse(String(req.params.arquivo)).name } });
  if (!img) throw new HttpError(404, "Imagem não encontrada");
  res.set({ "Content-Type": img.mime, "Cache-Control": "public, max-age=31536000, immutable" });
  res.send(Buffer.from(img.dados));
});