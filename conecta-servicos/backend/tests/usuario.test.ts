import { describe, it, expect, vi } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

// Prisma simulado: estes testes não precisam de banco
vi.mock("../src/db", () => ({
  prisma: {
    imagem: { create: vi.fn(async () => ({ id: "img-2" })), deleteMany: vi.fn(async () => ({ count: 1 })) },
    user: {
      findUnique: vi.fn(),
      update: vi.fn(async ({ data }: { data: object }) => ({ id: "u1", name: "Ana", phone: "83999990000", avatarUrl: null, isContractor: true, isProvider: false, ...data })),
    },
  },
}));

import { app } from "../src/app";
import { prisma } from "../src/db";
import { config } from "../src/config";

const token = jwt.sign({ sub: "u1" }, config.jwtSecret);
const auth = { Authorization: `Bearer ${token}` };
const PNG_1PX = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

describe("perfil do usuário", () => {
  it("troca nome e telefone", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce(null as never);
    const res = await request(app).put("/users/me").set(auth).send({ name: "Ana Maria", phone: "83988887777" });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe("Ana Maria");
    expect(res.body.phone).toBe("83988887777");
  });

  it("recusa telefone que já é de outra pessoa", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({ id: "outro" } as never);
    const res = await request(app).put("/users/me").set(auth).send({ name: "Ana", phone: "83988887777" });
    expect(res.status).toBe(409);
  });

  it("aceita o próprio telefone ao salvar só o nome", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({ id: "u1" } as never);
    const res = await request(app).put("/users/me").set(auth).send({ name: "Ana Souza", phone: "83999990000" });
    expect(res.status).toBe(200);
  });
});

describe("troca de senha", () => {
  const hash = bcrypt.hashSync("senha-antiga", 4);

  it("recusa senha atual errada com 400 (nunca 401, que deslogaria o app)", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({ id: "u1", passwordHash: hash } as never);
    const res = await request(app).put("/users/me/password").set(auth).send({ currentPassword: "errada", newPassword: "nova-senha" });
    expect(res.status).toBe(400);
  });

  it("troca quando a senha atual confere", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({ id: "u1", passwordHash: hash } as never);
    const res = await request(app).put("/users/me/password").set(auth).send({ currentPassword: "senha-antiga", newPassword: "nova-senha" });
    expect(res.status).toBe(204);
  });

  it("exige senha nova com pelo menos 6 caracteres", async () => {
    const res = await request(app).put("/users/me/password").set(auth).send({ currentPassword: "senha-antiga", newPassword: "123" });
    expect(res.status).toBe(400);
  });
});

describe("foto de perfil", () => {
  it("recusa arquivo que não é imagem", async () => {
    const res = await request(app).post("/users/me/avatar").set(auth).send({ imageBase64: "aGVsbG8=", mimeType: "text/html" });
    expect(res.status).toBe(400);
  });

  it("guarda a foto no banco e devolve o usuário com avatarUrl", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({ id: "u1", avatarUrl: null } as never);
    const res = await request(app).post("/users/me/avatar").set(auth).send({ imageBase64: PNG_1PX, mimeType: "image/png" });
    expect(res.status).toBe(200);
    expect(res.body.avatarUrl).toBe("/uploads/img-2.png");
  });

  it("remove a foto", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({ id: "u1", avatarUrl: null } as never);
    const res = await request(app).delete("/users/me/avatar").set(auth);
    expect(res.status).toBe(200);
    expect(res.body.avatarUrl).toBeNull();
  });
});