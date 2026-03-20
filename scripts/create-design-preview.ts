/**
 * Cria o utilizador de preview do redesign.
 * Correr com: npx ts-node --project tsconfig.json scripts/create-design-preview.ts
 * Ou com: npx tsx scripts/create-design-preview.ts
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = "designpreview@looptools.io";
  const password = "LoopDesign2026!";
  const hashed = await bcrypt.hash(password, 10);

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      name: "Design Preview",
      email,
      password: hashed,
      role: "ADMIN",
    },
  });

  console.log(`✅ Utilizador criado/existente: ${user.email} (id: ${user.id})`);
  console.log(`   Login: ${email}`);
  console.log(`   Password: ${password}`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
