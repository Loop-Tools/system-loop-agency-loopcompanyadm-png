import { prisma } from "./db";

/**
 * Generate a URL-safe slug from a string.
 * "Loop Company" → "loop-company"
 * "Agência Digital 360" → "agencia-digital-360"
 */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // remove diacritics
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")   // remove non-alphanumeric
    .replace(/[\s_]+/g, "-")         // spaces/underscores → hyphens
    .replace(/-+/g, "-")             // collapse multiple hyphens
    .replace(/^-|-$/g, "");          // trim hyphens
}

/**
 * Generate a unique slug for a new tenant.
 * If "loop-company" exists, tries "loop-company-2", "loop-company-3", etc.
 */
export async function generateUniqueSlug(name: string): Promise<string> {
  const base = slugify(name);
  if (!base) return `tenant-${Date.now()}`;

  let slug = base;
  let suffix = 1;

  while (true) {
    const exists = await prisma.tenant.findUnique({ where: { slug } });
    if (!exists) return slug;
    suffix++;
    slug = `${base}-${suffix}`;
  }
}
