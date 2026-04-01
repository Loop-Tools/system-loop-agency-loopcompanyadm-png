import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { hasCrmAccess, isAdminLevel } from "@/lib/roles";

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    const role = (session?.user as any)?.role;
    if (!session?.user || !hasCrmAccess(role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const ownerFilter = isAdminLevel(role) ? {} : { ownerId: session.user.id! };
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [all, thisMonth, wonThisMonth, lostThisMonth] = await Promise.all([
      prisma.crmContact.findMany({ where: ownerFilter, select: { stage: true, contractValue: true, paidTrafficInvestment: true } }),
      prisma.crmContact.count({ where: { ...ownerFilter, createdAt: { gte: monthStart } } }),
      prisma.crmContact.findMany({
        where: { ...ownerFilter, stage: "FECHADO_GANHO", wonAt: { gte: monthStart } },
        select: { contractValue: true },
      }),
      prisma.crmContact.count({
        where: { ...ownerFilter, stage: "FECHADO_PERDIDO", updatedAt: { gte: monthStart } },
      }),
    ]);

    const totalContacts = all.length;
    const won = all.filter(c => c.stage === "FECHADO_GANHO").length;
    const lost = all.filter(c => c.stage === "FECHADO_PERDIDO").length;
    const conversionRate = totalContacts > 0 ? Math.round((won / totalContacts) * 100) : 0;

    const pipelineValue = all
      .filter(c => c.stage !== "FECHADO_PERDIDO")
      .reduce((sum, c) => sum + Number(c.contractValue || 0), 0);

    const wonValue = wonThisMonth.reduce((sum, c) => sum + Number(c.contractValue || 0), 0);

    const totalInvestment = all.reduce((sum, c) => sum + Number(c.paidTrafficInvestment || 0), 0);
    const totalConverted = all.filter(c => c.stage === "FECHADO_GANHO").length;
    const cac = totalConverted > 0 ? Math.round((totalInvestment / totalConverted) * 100) / 100 : 0;

    const byStage: Record<string, number> = {};
    for (const c of all) {
      byStage[c.stage] = (byStage[c.stage] || 0) + 1;
    }

    return NextResponse.json({
      totalContacts,
      leadsThisMonth: thisMonth,
      conversionRate,
      pipelineValue,
      wonThisMonth: { count: wonThisMonth.length, value: wonValue },
      lostThisMonth,
      byStage,
      totalInvestment,
      cac,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
