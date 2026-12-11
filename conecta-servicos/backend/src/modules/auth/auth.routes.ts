import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "../../db";
import { config } from "../../config";
import { HttpError } from "../../middleware/error";
import { auth } from "../../middleware/auth";

export const authRoutes = Router();

const registerSchema = z.object({
  name: z.string().min(2),
  phone: z.string().min(10),
  password: z.string().min(6),
  isContractor: z.boolean().default(true),
  isProvider: z.boolean().default(false),
}).refine(d => d.isContractor || d.isProvider, "Escolha ao menos um tipo de perfil");

const sign = (id: string) => jwt.sign({ sub: id }, config.jwtSecret, { expiresIn: "7d" });

export const publicUser = (u: { id: string; name: string; phone: string; avatarUrl?: string | null; isContractor: boolean; isProvider: boolean }) => ({
  id: u.id, name: u.name, phone: u.phone, avatarUrl: u.avatarUrl ?? null, isContractor: u.isContractor, isProvider: u.isProvider,
});

// RF01 - cadastro simples (BL01)
authRoutes.post("/register", async (req, res) => {
  const d = registerSchema.parse(req.body);
  if (await prisma.user.findUnique({ where: { phone: d.phone } })) throw new HttpError(409, "Telefone já cadastrado");
  const user = await prisma.user.create({
    data: {
      name: d.name, phone: d.phone, passwordHash: await bcrypt.hash(d.password, 10),
      isContractor: d.isContractor, isProvider: d.isProvider,
      providerProfile: d.isProvider ? { create: {} } : undefined,
    },
  });
  res.status(201).json({ token: sign(user.id), user: publicUser(user) });   
});

authRoutes.post("/login", async (req, res) => {
  const { phone, password } = z.object({ phone: z.string(), password: z.string() }).parse(req.body);
  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) throw new HttpError(401, "Telefone ou senha incorretos");
  res.json({ token: sign(user.id), user: publicUser(user) });              
});

// usado pelo app para restaurar a sessão
authRoutes.get("/me", auth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId! } });
  if (!user) throw new HttpError(401, "Token inválido");
  res.json(publicUser(user));
});
