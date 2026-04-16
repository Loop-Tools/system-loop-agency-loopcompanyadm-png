import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // When LoopTools provisioned the instance, reuse its organization id.
  // Falls back to the default tenant (local dev / ORGANIC deploys).
  const envOrgId = process.env.NEXT_PUBLIC_ORGANIZATION_ID;

  let tenant = envOrgId
    ? await prisma.tenant.findUnique({ where: { id: envOrgId } })
    : await prisma.tenant.findFirst();

  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: envOrgId
        ? { id: envOrgId, name: process.env.NEXT_PUBLIC_ORGANIZATION_NAME ?? "Default", slug: process.env.NEXT_PUBLIC_ORGANIZATION_SLUG ?? "default" }
        : { name: "Default", slug: "default" },
    });
  }
  const organizationId = tenant.id;

  // Create admin
  const adminPassword = await bcrypt.hash("admin123", 10);
  let admin = await prisma.user.findFirst({ where: { email: "admin@agencia.com" } });
  if (!admin) {
    admin = await prisma.user.create({
      data: {
        email: "admin@agencia.com",
        name: "Admin Agência",
        password: adminPassword,
        role: "ADMIN",
        organizationId,
      },
    });
  }

  // Create demo client
  const clientPassword = await bcrypt.hash("cliente123", 10);
  let client = await prisma.user.findFirst({ where: { email: "cliente@demo.com" } });
  if (!client) {
    client = await prisma.user.create({
      data: {
        email: "cliente@demo.com",
        name: "Cliente Demo",
        password: clientPassword,
        role: "CLIENT",
        organizationId,
      },
    });
  }

  // Create sample content
  const contents = [
    {
      lc: "001",
      date: new Date("2025-03-05"),
      title: "Reel Reativo - Fisioterapia",
      pillar: "Fisioterapia",
      type: "Reels",
      networks: "Instagram",
      caption: "Você sabia que a fisioterapia pode transformar sua qualidade de vida? 💪\n\nConhecida pelos resultados incríveis em recuperação de lesões e muito mais!\n\n#fisioterapia #saude #qualidadedevida",
      status: "PUBLISHED",
      scheduledAt: new Date("2025-03-05T09:00:00"),
      userId: client.id,
      organizationId,
    },
    {
      lc: "002",
      date: new Date("2025-03-07"),
      title: "Carrossel - Citação de Livro (Desenvolvimento Pessoal)",
      pillar: "Desenvolvimento Pessoal",
      type: "Carrossel",
      networks: "Instagram",
      caption: '"O único modo de fazer um excelente trabalho é amar o que você faz." - Steve Jobs\n\nQue livro te inspirou hoje? Conta pra gente nos comentários! 📚\n\n#desenvolvimentopessoal #motivacao #leitura',
      status: "PENDING",
      scheduledAt: new Date("2025-03-07T10:00:00"),
      userId: client.id,
      organizationId,
    },
    {
      lc: "003",
      date: new Date("2025-03-10"),
      title: "Reel - Dica de Exercício para Dor nas Costas",
      pillar: "Fisioterapia",
      type: "Reels",
      networks: "Instagram",
      caption: "Sentindo dor nas costas? Tente esses 3 exercícios simples! 🧘‍♀️\n\nSalva esse post para não esquecer!\n\n#fisioterapia #dornasCostas #exercicios",
      status: "PENDING",
      scheduledAt: new Date("2025-03-10T09:30:00"),
      userId: client.id,
      organizationId,
    },
    {
      lc: "004",
      date: new Date("2025-03-12"),
      title: "Carrossel - 5 Hábitos de Alta Performance",
      pillar: "Desenvolvimento Pessoal",
      type: "Carrossel",
      networks: "Instagram",
      caption: "5 hábitos que vão mudar sua produtividade 🚀\n\n1. Acorde cedo\n2. Planeje seu dia\n3. Foque em uma coisa por vez\n4. Faça pausas\n5. Revise o dia\n\n#habitos #produtividade #highperformance",
      status: "REJECTED",
      scheduledAt: new Date("2025-03-12T11:00:00"),
      userId: client.id,
      organizationId,
    },
    {
      lc: "005",
      date: new Date("2025-03-15"),
      title: "Reel - Postura no Home Office",
      pillar: "Fisioterapia",
      type: "Reels",
      networks: "Instagram",
      caption: "Trabalha em casa e sente dores? Veja como ajustar sua postura! 💻\n\n#homeoffice #postura #fisioterapia #ergonomia",
      status: "SCHEDULED",
      scheduledAt: new Date("2025-03-15T09:00:00"),
      bufferId: "buffer_demo_123",
      userId: client.id,
      organizationId,
    },
  ];

  for (const content of contents) {
    await prisma.content.create({ data: content });
  }

  // Add a rejection comment
  const rejectedContent = await prisma.content.findFirst({
    where: { status: "REJECTED", userId: client.id },
  });

  if (rejectedContent) {
    await prisma.comment.create({
      data: {
        text: "A lista de hábitos precisa ser mais específica e voltada para o nosso público. Pode incluir exemplos práticos?",
        contentId: rejectedContent.id,
        userId: client.id,
        organizationId,
      },
    });
  }

  console.log("Seed concluído!");
  console.log("Admin: admin@agencia.com / admin123");
  console.log("Cliente: cliente@demo.com / cliente123");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
