/**
 * Cria o utilizador de preview do redesign.
 * Correr com: npx ts-node --project tsconfig.json scripts/create-design-preview.ts
 * Ou com: npx tsx scripts/create-design-preview.ts
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Ensure a default tenant exists
  let tenant = await prisma.tenant.findFirst();
  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: { name: "Default", slug: "default" },
    });
  }

  const email = "designpreview@looptools.io";
  const password = "LoopDesign2026!";
  const hashed = await bcrypt.hash(password, 10);

  let user = await prisma.user.findFirst({ where: { email } });
  if (!user) {
    user = await prisma.user.create({
      data: {
        name: "Design Preview",
        email,
        password: hashed,
        role: "ADMIN",
        organizationId: tenant.id,
      },
    });
  }

  console.log(`✅ Utilizador criado/existente: ${user.email} (id: ${user.id})`);
  console.log(`   Login: ${email}`);
  console.log(`   Password: ${password}`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
