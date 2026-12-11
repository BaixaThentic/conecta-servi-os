import { describe, it, expect, vi } from "vitest";
import request from "supertest";

// Prisma simulado: estes testes não precisam de banco
vi.mock("../src/db", () => ({
  prisma: { imagem: { findUnique: vi.fn() } },
}));

import { app } from "../src/app";
import { prisma } from "../src/db";

describe("entrega de imagens guardadas no banco", () => {
  it("devolve os bytes com o tipo certo e cache longo", async () => {
    vi.mocked(prisma.imagem.findUnique).mockResolvedValueOnce({ id: "abc", mime: "image/png", dados: new Uint8Array([1, 2, 3]) } as never);
    const res = await request(app).get("/uploads/abc.png");
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toBe("image/png");
    expect(res.headers["cache-control"]).toMatch(/immutable/);
    expect(prisma.imagem.findUnique).toHaveBeenCalledWith({ where: { id: "abc" } });
  });

  it("responde 404 quando a imagem não existe", async () => {
    vi.mocked(prisma.imagem.findUnique).mockResolvedValueOnce(null as never);
    const res = await request(app).get("/uploads/nao-existe.jpg");
    expect(res.status).toBe(404);
  });
});