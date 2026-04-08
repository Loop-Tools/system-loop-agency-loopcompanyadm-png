import { NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { getTenantContext } from "@/lib/tenant";
import { isInternalRole, TASK_ASSIGNABLE_ROLES } from "@/lib/roles";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });

const TOOLS: Anthropic.Tool[] = [
  {
    name: "list_groups",
    description: "Lista todos os grupos de tarefas disponíveis para o cliente atual",
    input_schema: { type: "object", properties: {}, required: [] },
  },
  {
    name: "list_collaborators",
    description: "Lista todos os colaboradores e membros internos da equipa disponíveis para atribuir tarefas",
    input_schema: { type: "object", properties: {}, required: [] },
  },
  {
    name: "list_tasks",
    description: "Lista as tarefas existentes, opcionalmente filtradas por grupo",
    input_schema: {
      type: "object",
      properties: {
        groupId: { type: "string", description: "ID do grupo para filtrar (opcional)" },
      },
      required: [],
    },
  },
  {
    name: "create_task",
    description:
      "Cria uma nova tarefa num grupo. Para criar múltiplas tarefas, chame esta ferramenta várias vezes. Pode atribuir a um colaborador usando o collaboratorId.",
    input_schema: {
      type: "object",
      properties: {
        title: { type: "string", description: "Título da tarefa" },
        groupId: { type: "string", description: "ID do grupo onde criar a tarefa" },
        collaboratorId: { type: "string", description: "ID do colaborador responsável (opcional). Use list_collaborators para obter os IDs." },
        status: {
          type: "string",
          enum: [
            "PENDING",
            "IN_PROGRESS",
            "IN_REVIEW",
            "IN_APPROVAL",
            "WAITING",
            "DONE",
            "FINALIZADO",
            "BLOCKED",
          ],
          description: "Status inicial (padrão: PENDING)",
        },
        endDate: {
          type: "string",
          description: "Data de entrega no formato YYYY-MM-DD (opcional)",
        },
      },
      required: ["title", "groupId"],
    },
  },
  {
    name: "update_task",
    description: "Atualiza título, status, data de entrega ou colaborador de uma tarefa existente",
    input_schema: {
      type: "object",
      properties: {
        taskId: { type: "string", description: "ID da tarefa" },
        title: { type: "string", description: "Novo título (opcional)" },
        status: { type: "string", description: "Novo status (opcional)" },
        collaboratorId: { type: "string", description: "ID do colaborador para atribuir (opcional)" },
        endDate: { type: "string", description: "Nova data de entrega YYYY-MM-DD (opcional)" },
      },
      required: ["taskId"],
    },
  },
  {
    name: "delete_task",
    description: "Elimina permanentemente uma tarefa",
    input_schema: {
      type: "object",
      properties: {
        taskId: { type: "string", description: "ID da tarefa a eliminar" },
      },
      required: ["taskId"],
    },
  },
];

async function executeTool(
  name: string,
  input: Record<string, unknown>,
  clientId: string,
  db: any,
  tenantId: string
): Promise<string> {
  switch (name) {
    case "list_groups": {
      const groups = await db.taskGroup.findMany({
        where: { clientId },
        orderBy: { sortOrder: "asc" },
        select: { id: true, name: true },
      });
      if (groups.length === 0) return "Nenhum grupo encontrado.";
      return groups.map((g: any) => `• ${g.name} (ID: ${g.id})`).join("\n");
    }

    case "list_collaborators": {
      const users = await db.user.findMany({
        where: { role: { in: [...TASK_ASSIGNABLE_ROLES] } },
        select: { id: true, name: true, role: true },
        orderBy: { name: "asc" },
      });
      if (users.length === 0) return "Nenhum colaborador encontrado.";
      return users.map((u: any) => `• ${u.name} — ${u.role} (ID: ${u.id})`).join("\n");
    }

    case "list_tasks": {
      const tasks = await db.task.findMany({
        where: {
          clientId,
          ...(input.groupId ? { groupId: input.groupId as string } : {}),
        },
        select: { id: true, title: true, status: true },
        orderBy: { sortOrder: "asc" },
        take: 50,
      });
      if (tasks.length === 0) return "Nenhuma tarefa encontrada.";
      return tasks.map((t: any) => `• ${t.title} — ${t.status} (ID: ${t.id})`).join("\n");
    }

    case "create_task": {
      const last = await db.task.findFirst({
        where: { clientId, groupId: input.groupId as string },
        orderBy: { sortOrder: "desc" },
        select: { sortOrder: true },
      });
      const task = await db.task.create({
        data: {
          clientId,
          groupId: input.groupId as string,
          title: input.title as string,
          status: (input.status as string) || "PENDING",
          type: "OUTRO",
          collaboratorId: (input.collaboratorId as string) || null,
          sortOrder: (last?.sortOrder ?? -1) + 1,
          endDate: input.endDate ? new Date(input.endDate as string) : null,
          tenantId,
        },
        select: { id: true, title: true, collaborator: { select: { name: true } } },
      });
      const assignedTo = task.collaborator?.name ? ` → atribuída a ${task.collaborator.name}` : "";
      return `Criado: "${task.title}"${assignedTo} (ID: ${task.id})`;
    }

    case "update_task": {
      const data: Record<string, unknown> = {};
      if (input.title) data.title = input.title;
      if (input.status) data.status = input.status;
      if (input.collaboratorId) data.collaboratorId = input.collaboratorId;
      if (input.endDate) data.endDate = new Date(input.endDate as string);
      const task = await db.task.update({
        where: { id: input.taskId as string, clientId },
        data,
        select: { id: true, title: true, status: true, collaborator: { select: { name: true } } },
      });
      const assignedTo = task.collaborator?.name ? ` → ${task.collaborator.name}` : "";
      return `Atualizado: "${task.title}" — ${task.status}${assignedTo}`;
    }

    case "delete_task": {
      const task = await db.task.findUnique({
        where: { id: input.taskId as string, clientId },
        select: { title: true },
      });
      if (!task) return `Tarefa não encontrada ou sem permissão.`;
      await db.task.delete({ where: { id: input.taskId as string, clientId } });
      return `Eliminado: "${task.title}"`;
    }

    default:
      throw new Error(`Ferramenta desconhecida: ${name}`);
  }
}

export async function POST(req: NextRequest) {
  const ctx = await getTenantContext();
  if (!ctx || !isInternalRole(ctx.role)) {
    return new Response("Não autorizado", { status: 401 });
  }

  const { messages, clientId } = await req.json();

  if (!clientId) {
    return new Response("clientId obrigatório", { status: 400 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      function send(data: Record<string, unknown>) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      }

      try {
        const systemPrompt = `Você é um assistente de IA integrado no sistema Loop de gestão de conteúdo. Ajuda a equipa a criar e gerir tarefas de forma rápida.

Regras:
- Responda sempre em português, de forma concisa e direta
- Para criar múltiplas tarefas, chame create_task uma vez por tarefa
- Antes de criar tarefas num grupo, use list_groups para obter os IDs corretos se não souber
- Se o utilizador pedir para atribuir a alguém, use list_collaborators para encontrar o ID e passe collaboratorId ao criar/atualizar
- Seja proativo: se o utilizador pedir "cria 5 tarefas de vídeo para o João", liste os colaboradores, encontre o João, e crie as tarefas atribuídas a ele
- Confirme o que foi feito no final de forma resumida

O clientId atual é: ${clientId}`;

        let currentMessages: Anthropic.MessageParam[] = messages.map(
          (m: { role: string; text: string }) => ({
            role: m.role as "user" | "assistant",
            content: m.text,
          })
        );

        for (let i = 0; i < 30; i++) {
          const response = await anthropic.messages.create({
            model: "claude-haiku-4-5",
            max_tokens: 4096,
            system: systemPrompt,
            tools: TOOLS,
            messages: currentMessages,
          });

          // Stream text blocks
          for (const block of response.content) {
            if (block.type === "text" && block.text) {
              send({ type: "text", text: block.text });
            }
          }

          if (response.stop_reason === "end_turn") {
            currentMessages.push({ role: "assistant", content: response.content });
            break;
          }

          if (response.stop_reason !== "tool_use") {
            currentMessages.push({ role: "assistant", content: response.content });
            break;
          }

          // Execute all tools in this response
          currentMessages.push({ role: "assistant", content: response.content });

          const toolResults: Anthropic.ToolResultBlockParam[] = [];

          for (const block of response.content) {
            if (block.type !== "tool_use") continue;

            send({ type: "tool_use", id: block.id, name: block.name, input: block.input });

            let resultText: string;
            let isError = false;

            try {
              resultText = await executeTool(
                block.name,
                block.input as Record<string, unknown>,
                clientId,
                ctx.db,
                ctx.tenantId
              );
              send({ type: "tool_result", id: block.id, result: resultText });
            } catch (e) {
              resultText = `Erro: ${e instanceof Error ? e.message : "Erro desconhecido"}`;
              isError = true;
              send({ type: "tool_error", id: block.id, error: resultText });
            }

            toolResults.push({
              type: "tool_result",
              tool_use_id: block.id,
              content: resultText,
              is_error: isError,
            });
          }

          currentMessages.push({ role: "user", content: toolResults });
        }

        send({ type: "done" });
      } catch (e) {
        send({
          type: "error",
          message: e instanceof Error ? e.message : "Erro interno do servidor",
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
    },
  });
}
