import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";

vi.mock("../src/db", () => ({
  prisma: {
    serviceRequest: { findUnique: vi.fn() },
    mensagem: {
      findMany: vi.fn(),
      create: vi.fn(async ({ data }: { data: { texto: string; senderId: string; requestId: string } }) => ({ id: "m-novo", createdAt: new Date("2026-12-12T15:00:00Z"), ...data })),
      updateMany: vi.fn(async () => ({ count: 0 })),
      groupBy: vi.fn(),
    },
  },
}));

import { app } from "../src/app";
import { prisma } from "../src/db";
import { config } from "../src/config";

const token = (id: string) => jwt.sign({ sub: id }, config.jwtSecret);
const auth = (id: string) => ({ Authorization: `Bearer ${token(id)}` });
const pedido = (status = "CONFIRMED") => ({ id: "r1", status, contractorId: "cli", providerId: "prest" });
const msg = (id: string, senderId: string, texto: string, min: number) => ({ id, senderId, texto, requestId: "r1", createdAt: new Date(Date.UTC(2026, 11, 12, 14, min)) });

beforeEach(() => vi.clearAllMocks());

describe("ler a conversa", () => {
  it("devolve as mensagens em ordem e marca as da outra pessoa como lidas", async () => {
    vi.mocked(prisma.serviceRequest.findUnique).mockResolvedValue(pedido() as never);
    // sem "after" o backend busca as mais recentes (ordem decrescente) e inverte
    vi.mocked(prisma.mensagem.findMany).mockResolvedValueOnce([msg("m2", "prest", "Posso às 15h", 2), msg("m1", "cli", "Olá", 1)] as never);
    const res = await request(app).get("/chat/r1").set(auth("cli"));
    expect(res.status).toBe(200);
    expect(res.body.ativo).toBe(true);
    expect(res.body.mensagens.map((m: { id: string }) => m.id)).toEqual(["m1", "m2"]);
    expect(prisma.mensagem.updateMany).toHaveBeenCalledWith({
      where: { requestId: "r1", senderId: { not: "cli" }, lida: false },
      data: { lida: true },
    });
  });

  it("com 'after' devolve só as mais novas", async () => {
    vi.mocked(prisma.serviceRequest.findUnique).mockResolvedValue(pedido() as never);
    vi.mocked(prisma.mensagem.findMany).mockResolvedValueOnce([msg("m3", "prest", "Combinado", 3)] as never);
    const res = await request(app).get("/chat/r1?after=2026-12-12T14:02:00.000Z").set(auth("cli"));
    expect(res.status).toBe(200);
    const filtro = vi.mocked(prisma.mensagem.findMany).mock.calls[0][0] as { where: { createdAt: { gt: Date } } };
    expect(filtro.where.createdAt.gt.toISOString()).toBe("2026-12-12T14:02:00.000Z");
  });

  it("marca a conversa como encerrada quando o pedido terminou", async () => {
    vi.mocked(prisma.serviceRequest.findUnique).mockResolvedValue(pedido("COMPLETED") as never);
    vi.mocked(prisma.mensagem.findMany).mockResolvedValueOnce([] as never);
    const res = await request(app).get("/chat/r1").set(auth("prest"));
    expect(res.body.ativo).toBe(false);
  });

  it("recusa quem não participa do pedido", async () => {
    vi.mocked(prisma.serviceRequest.findUnique).mockResolvedValue(pedido() as never);
    const res = await request(app).get("/chat/r1").set(auth("intruso"));
    expect(res.status).toBe(404);
  });

  it("exige login", async () => {
    const res = await request(app).get("/chat/r1");
    expect(res.status).toBe(401);
  });
});

describe("enviar mensagem", () => {
  it("envia enquanto o pedido está em andamento", async () => {
    vi.mocked(prisma.serviceRequest.findUnique).mockResolvedValue(pedido("PENDING") as never);
    const res = await request(app).post("/chat/r1").set(auth("cli")).send({ texto: "  Bom dia!  " });
    expect(res.status).toBe(201);
    expect(res.body.texto).toBe("Bom dia!");
    expect(res.body.senderId).toBe("cli");
  });

  it("não envia depois que o pedido foi concluído, recusado ou cancelado", async () => {
    for (const status of ["COMPLETED", "REFUSED", "CANCELLED"]) {
      vi.mocked(prisma.serviceRequest.findUnique).mockResolvedValue(pedido(status) as never);
      const res = await request(app).post("/chat/r1").set(auth("cli")).send({ texto: "Oi" });
      expect(res.status).toBe(409);
    }
  });

  it("recusa mensagem vazia ou grande demais", async () => {
    vi.mocked(prisma.serviceRequest.findUnique).mockResolvedValue(pedido() as never);
    const vazia = await request(app).post("/chat/r1").set(auth("cli")).send({ texto: "   " });
    expect(vazia.status).toBe(400);
    const grande = await request(app).post("/chat/r1").set(auth("cli")).send({ texto: "a".repeat(1001) });
    expect(grande.status).toBe(400);
  });

  it("recusa quem não participa do pedido", async () => {
    vi.mocked(prisma.serviceRequest.findUnique).mockResolvedValue(pedido() as never);
    const res = await request(app).post("/chat/r1").set(auth("intruso")).send({ texto: "Oi" });
    expect(res.status).toBe(404);
  });
});

describe("mensagens não lidas", () => {
  it("devolve o total por pedido, só das mensagens da outra pessoa", async () => {
    vi.mocked(prisma.mensagem.groupBy).mockResolvedValueOnce([{ requestId: "r1", _count: { _all: 3 } }] as never);
    const res = await request(app).get("/chat/unread").set(auth("cli"));
    expect(res.status).toBe(200);
    expect(res.body).toEqual([{ requestId: "r1", total: 3 }]);
    const args = vi.mocked(prisma.mensagem.groupBy).mock.calls[0][0] as { where: { lida: boolean; senderId: { not: string } } };
    expect(args.where.lida).toBe(false);
    expect(args.where.senderId).toEqual({ not: "cli" });
  });
});