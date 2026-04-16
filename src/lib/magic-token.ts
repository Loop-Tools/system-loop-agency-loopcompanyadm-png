import crypto from "crypto";
import { prisma } from "@/lib/db";

const MAGIC_TOKEN_TTL_MS = 72 * 60 * 60 * 1000; // 72 hours

/**
 * Generate a magic token for a user (client). The raw token is returned
 * for embedding in links; only its SHA-256 hash is stored in the DB.
 */
export async function generateMagicToken(userId: string): Promise<string> {
  const raw = crypto.randomBytes(32).toString("hex");
  const hashed = crypto.createHash("sha256").update(raw).digest("hex");

  await prisma.user.update({
    where: { id: userId },
    data: {
      magicToken: hashed,
      magicTokenExpiry: new Date(Date.now() + MAGIC_TOKEN_TTL_MS),
    },
  });

  return raw;
}

/**
 * Validate a magic token. Returns the user if the token is valid and
 * not expired, null otherwise.
 */
export async function validateMagicToken(raw: string) {
  const hashed = crypto.createHash("sha256").update(raw).digest("hex");

  const user = await prisma.user.findFirst({
    where: {
      magicToken: hashed,
      magicTokenExpiry: { gt: new Date() },
    },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      avatar: true,
      organizationId: true,
      isSuperAdmin: true,
    },
  });

  return user;
}
