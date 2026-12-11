import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../../db";
import { auth } from "../../middleware/auth";
import { HttpError } from "../../middleware/error";
import { removerImagem, salvarImagem } from "../../utils/images";
import { publicUser } from "../auth/auth.routes";

export const userRoutes = Router();
userRoutes.use(auth);

// editar nome e telefone do próprio usuário
userRoutes.put("/me", async (req, res) => {
  const d = z.object({ name: z.string().trim().min(2), phone: z.string().min(10) }).parse(req.body);
  const dono = await prisma.user.findUnique({ where: { phone: d.phone } });
  if (dono && dono.id !== req.userId) throw new HttpError(409, "Telefone já cadastrado");
  res.json(publicUser(await prisma.user.update({ where: { id: req.userId! }, data: d })));
});

// trocar a senha (exige a senha atual). Erro 400 de propósito: um 401 faria o app deslogar
userRoutes.put("/me/password", async (req, res) => {
  const d = z.object({ currentPassword: z.string(), newPassword: z.string().min(6) }).parse(req.body);
  const user = await prisma.user.findUnique({ where: { id: req.userId! } });
  if (!user || !(await bcrypt.compare(d.currentPassword, user.passwordHash))) throw new HttpError(400, "Senha atual incorreta");
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(d.newPassword, 10) } });
  res.status(204).end();
});

// foto de perfil: envia em base64 e apaga a foto anterior
userRoutes.post("/me/avatar", async (req, res) => {
  const d = z.object({ imageBase64: z.string().min(1), mimeType: z.string() }).parse(req.body);
  const url = await salvarImagem(d.imageBase64, d.mimeType);
  const atual = await prisma.user.findUnique({ where: { id: req.userId! } });
  const user = await prisma.user.update({ where: { id: req.userId! }, data: { avatarUrl: url } });
  await removerImagem(atual?.avatarUrl);
  res.json(publicUser(user));
});

userRoutes.delete("/me/avatar", async (req, res) => {
  const atual = await prisma.user.findUnique({ where: { id: req.userId! } });
  const user = await prisma.user.update({ where: { id: req.userId! }, data: { avatarUrl: null } });
  await removerImagem(atual?.avatarUrl);
  res.json(publicUser(user));
});