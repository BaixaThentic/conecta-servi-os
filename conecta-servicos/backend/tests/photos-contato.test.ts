import { describe, it, expect, vi } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import { existsSync, rmSync } from "node:fs";
import path from "node:path";

// Prisma simulado: estes testes não precisam de banco
vi.mock("../src/db", () => ({
  prisma: {
    providerProfile: { findUnique: vi.fn() },
    workPhoto: { create: vi.fn(async ({ data }: { data: object }) => ({ id: "foto1", ...data })) },
    serviceRequest: { findFirst: vi.fn() },
  },
}));

import { app } from "../src/app";
import { prisma } from "../src/db";
import { config } from "../src/config";

const token = (id: string) => jwt.sign({ sub: id }, config.jwtSecret);
const PNG_1PX = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

describe("upload de fotos (RF02)", () => {
  it("recusa arquivo que não é imagem", async () => {
    const res = await request(app).post("/providers/me/photos").set("Authorization", `Bearer ${token("p1")}`)
      .send({ imageBase64: "aGVsbG8=", mimeType: "text/html" });
    expect(res.status).toBe(400);
  });

  it("salva a imagem e devolve a URL em /uploads", async () => {
    vi.mocked(prisma.providerProfile.findUnique).mockResolvedValueOnce({ userId: "p1" } as never);
    const res = await request(app).post("/providers/me/photos").set("Authorization", `Bearer ${token("p1")}`)
      .send({ imageBase64: PNG_1PX, mimeType: "image/png" });
    expect(res.status).toBe(201);
    expect(res.body.url).toMatch(/^\/uploads\/.+\.png$/);
    const arquivo = path.join(config.uploadsDir, path.basename(res.body.url));
    expect(existsSync(arquivo)).toBe(true);
    rmSync(arquivo);
  });
});

describe("contato do prestador (RNF02)", () => {
  const perfil = { userId: "prest", contactPhone: "83999990000", user: { name: "Rafael", reviewsReceived: [] }, categories: [], neighborhoods: [], photos: [] };

  it("esconde o telefone antes do combinado confirmado", async () => {
    vi.mocked(prisma.providerProfile.findUnique).mockResolvedValueOnce(perfil as never);
    vi.mocked(prisma.serviceRequest.findFirst).mockResolvedValueOnce(null as never);
    const res = await request(app).get("/providers/prest").set("Authorization", `Bearer ${token("cliente")}`);
    expect(res.status).toBe(200);
    expect(res.body.contactPhone).toBeNull();
  });

  it("mostra o telefone depois de um pedido confirmado entre os dois", async () => {
    vi.mocked(prisma.providerProfile.findUnique).mockResolvedValueOnce(perfil as never);
    vi.mocked(prisma.serviceRequest.findFirst).mockResolvedValueOnce({ id: "r1" } as never);
    const res = await request(app).get("/providers/prest").set("Authorization", `Bearer ${token("cliente")}`);
    expect(res.body.contactPhone).toBe("83999990000");
  });

  it("o próprio prestador sempre vê o seu contato", async () => {
    vi.mocked(prisma.providerProfile.findUnique).mockResolvedValueOnce(perfil as never);
    const res = await request(app).get("/providers/prest").set("Authorization", `Bearer ${token("prest")}`);
    expect(res.body.contactPhone).toBe("83999990000");
  });
});