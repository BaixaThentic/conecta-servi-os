import { unlink } from "node:fs/promises";
import path from "node:path";
import { config } from "../config";
import { prisma } from "../db";
import { HttpError } from "../middleware/error";

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_BYTES = 5 * 1024 * 1024;

// valida a imagem enviada em base64, guarda no banco e devolve a URL ("/uploads/<id>.jpg")
export async function salvarImagem(imageBase64: string, mimeType: string) {
  const ext = EXT[mimeType];
  if (!ext) throw new HttpError(400, "Envie uma imagem JPG, PNG ou WebP");
  const buf = Buffer.from(imageBase64, "base64");
  if (buf.length === 0 || buf.length > MAX_BYTES) throw new HttpError(400, "Imagem inválida ou maior que 5 MB");
  const img = await prisma.imagem.create({ data: { mime: mimeType, dados: new Uint8Array(buf) } });
  return `/uploads/${img.id}.${ext}`;
}

// apaga uma imagem enviada antes (do banco e, se for uma foto antiga, do disco)
export async function removerImagem(url?: string | null) {
  if (!url?.startsWith("/uploads/")) return;
  const arquivo = path.basename(url);
  await prisma.imagem.deleteMany({ where: { id: path.parse(arquivo).name } });
  await unlink(path.join(config.uploadsDir, arquivo)).catch(() => {});
}