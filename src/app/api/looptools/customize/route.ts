import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { prisma } from "@/lib/db";
import { requireTenantContext } from "@/lib/tenant";

export const maxDuration = 60;

const SYSTEM_PROMPT = `You are the AI customization engine inside a management system sold through LoopTools.
The owner of this system can change EVERYTHING about it through natural language (usually Portuguese).

You receive the current tenant config (from the database) and the user's request.
You must return a JSON object with ONLY the fields that should change on the Tenant record.

## WHAT YOU CAN CHANGE (Tenant model fields)

### Branding
- name: string — the company/system name shown in the UI
- logoUrl: string | null — URL to a custom logo
- primaryColor: string — hex color for primary accents (e.g. "#e67efa")
- darkBg: string — hex color for dark backgrounds (e.g. "#1a0d2c")

### Communication
- whatsappLangCode: string — WhatsApp language code (e.g. "pt_BR", "pt_PT", "en")

### State
- onboardingComplete: boolean

You must return a JSON object with exactly this shape:
{
  "kind": "patch",
  "changes": { /* only the fields to update */ },
  "summary": "Short Portuguese description of what you changed"
}

Or if the request is outside what you can do:
{
  "kind": "unsupported",
  "explanation": "Portuguese explanation of why and what they CAN do"
}

## EXAMPLES
User: "Mudar a cor principal para azul"
→ { "kind": "patch", "changes": { "primaryColor": "#3b82f6" }, "summary": "Cor principal alterada para azul." }

User: "Mudar o nome da empresa para Studio Criativo"
→ { "kind": "patch", "changes": { "name": "Studio Criativo" }, "summary": "Nome alterado para Studio Criativo." }

User: "Quero fundo escuro em verde escuro"
→ { "kind": "patch", "changes": { "darkBg": "#0a2e1a" }, "summary": "Fundo escuro alterado para verde escuro." }

Be concise. Only return the JSON, nothing else.`;

export async function POST(req: NextRequest) {
  const ctx = await requireTenantContext();

  // Only allow for LOOPTOOLS tenants
  const tenant = await prisma.tenant.findUnique({
    where: { id: ctx.organizationId },
    select: {
      id: true,
      source: true,
      name: true,
      logoUrl: true,
      primaryColor: true,
      darkBg: true,
      whatsappLangCode: true,
      onboardingComplete: true,
    },
  });

  if (!tenant || tenant.source !== "LOOPTOOLS") {
    return NextResponse.json(
      { error: "Customização IA não disponível para esta conta." },
      { status: 403 }
    );
  }

  // Only admins can customize
  if (ctx.role !== "ADMIN" && ctx.role !== "DIRECTOR") {
    return NextResponse.json(
      { error: "Apenas administradores podem personalizar o sistema." },
      { status: 403 }
    );
  }

  let body: { prompt?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt) {
    return NextResponse.json({ error: "Prompt vazio." }, { status: 400 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "ANTHROPIC_API_KEY não configurada." },
      { status: 500 }
    );
  }

  const anthropic = new Anthropic({ apiKey });

  const currentConfig = {
    name: tenant.name,
    logoUrl: tenant.logoUrl,
    primaryColor: tenant.primaryColor,
    darkBg: tenant.darkBg,
    whatsappLangCode: tenant.whatsappLangCode,
    onboardingComplete: tenant.onboardingComplete,
  };

  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `Current config:\n${JSON.stringify(currentConfig, null, 2)}\n\nUser request:\n${prompt}`,
        },
      ],
    });

    const text =
      message.content[0].type === "text" ? message.content[0].text : "";

    let parsed: { kind: string; changes?: Record<string, unknown>; summary?: string; explanation?: string };
    try {
      // Extract JSON from response (handle markdown code blocks)
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error("No JSON found");
      parsed = JSON.parse(jsonMatch[0]);
    } catch {
      return NextResponse.json(
        { error: "Resposta inválida do modelo." },
        { status: 422 }
      );
    }

    if (parsed.kind === "unsupported") {
      return NextResponse.json({
        kind: "unsupported",
        explanation: parsed.explanation ?? "Não consegui fazer essa alteração.",
      });
    }

    if (parsed.kind === "patch" && parsed.changes) {
      // Whitelist allowed fields
      const allowed = [
        "name",
        "logoUrl",
        "primaryColor",
        "darkBg",
        "whatsappLangCode",
        "onboardingComplete",
      ];
      const safeChanges: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(parsed.changes)) {
        if (allowed.includes(key)) {
          safeChanges[key] = value;
        }
      }

      if (Object.keys(safeChanges).length === 0) {
        return NextResponse.json({
          kind: "unsupported",
          explanation: "Não encontrei campos válidos para alterar.",
        });
      }

      // Apply changes
      await prisma.tenant.update({
        where: { id: ctx.organizationId },
        data: safeChanges,
      });

      return NextResponse.json({
        kind: "patch",
        summary: parsed.summary ?? "Alterações aplicadas.",
        changes: safeChanges,
      });
    }

    return NextResponse.json(
      { error: "Resposta inesperada do modelo." },
      { status: 422 }
    );
  } catch (err) {
    console.error("[looptools/customize] Error:", err);
    return NextResponse.json(
      { error: "Falha ao contactar o modelo." },
      { status: 502 }
    );
  }
}
