import "dotenv/config";
import path from "node:path";

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret && process.env.NODE_ENV === "production") throw new Error("JWT_SECRET obrigatório em produção");

export const config = {
  port: Number(process.env.PORT ?? 3333),
  jwtSecret: jwtSecret ?? "dev-secret",
  uploadsDir: path.resolve(process.cwd(), "uploads"),
};