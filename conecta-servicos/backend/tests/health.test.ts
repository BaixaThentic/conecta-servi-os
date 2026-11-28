import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "../src/app";

describe("API", () => {
  it("responde no /health", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });
  it("exige login para ver pedidos", async () => {
    const res = await request(app).get("/requests/mine");
    expect(res.status).toBe(401);
  });
  // TODO(QA): cadastro, busca, fluxo de pedido e avaliação (usar banco de teste)
});
