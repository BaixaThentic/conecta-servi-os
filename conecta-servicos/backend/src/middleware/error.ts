import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) return res.status(400).json({ error: "Dados inválidos", details: err.flatten() });
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if ((err as { code?: string })?.code === "P2003") return res.status(400).json({ error: "Referência inválida" });
  console.error(err);
  res.status(500).json({ error: "Erro interno" });
}
