import { describe, it, expect, vi } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";

// Prisma simulado: estes testes não precisam de banco
vi.mock("../src/db", () => ({
  prisma: {
    serviceRequest: { findUnique: vi.fn(), update: vi.fn(async ({ data }: { data: object }) => ({ id: "r1", ...data })) },
    notification: { create: vi.fn(async () => ({})) },
  },
}));

import { app } from "../src/app";
import { prisma } from "../src/db";
import { config } from "../src/config";

const token = (id: string) => jwt.sign({ sub: id }, config.jwtSecret);
const pedido = (scheduledAt: Date, status = "CONFIRMED") => ({ id: "r1", contractorId: "cli", providerId: "prest", status, scheduledAt });
const horas = (h: number) => new Date(Date.now() + h * 3600_000);

describe("conclusão do pedido (BL05)", () => {
  it("não deixa concluir antes do horário combinado", async () => {
    vi.mocked(prisma.serviceRequest.findUnique).mockResolvedValue(pedido(horas(5)) as never);
    const res = await request(app).post("/requests/r1/complete").set("Authorization", `Bearer ${token("prest")}`);
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/depois do horário/);
  });

  it("conclui depois do horário combinado", async () => {
    vi.mocked(prisma.serviceRequest.findUnique).mockResolvedValue(pedido(horas(-2)) as never);
    const res = await request(app).post("/requests/r1/complete").set("Authorization", `Bearer ${token("cli")}`);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("COMPLETED");
  });

  it("não conclui pedido que ainda não foi confirmado", async () => {
    vi.mocked(prisma.serviceRequest.findUnique).mockResolvedValue(pedido(horas(-2), "PENDING") as never);
    const res = await request(app).post("/requests/r1/complete").set("Authorization", `Bearer ${token("cli")}`);
    expect(res.status).toBe(409);
  });

  it("recusa quem não participa do pedido", async () => {
    vi.mocked(prisma.serviceRequest.findUnique).mockResolvedValue(pedido(horas(-2)) as never);
    const res = await request(app).post("/requests/r1/complete").set("Authorization", `Bearer ${token("intruso")}`);
    expect(res.status).toBe(404);
  });
});