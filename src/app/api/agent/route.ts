import { NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { getTenantContext } from "@/lib/tenant";
import { isInternalRole, TASK_ASSIGNABLE_ROLES } from "@/lib/roles";
import {
  listFolder as driveListFolder,
  createFolder as driveCreateFolder,
  getFileMetadata as driveGetFileMetadata,
} from "@/lib/googleDrive";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });

/** Build the canonical public URL for a Drive folder */
function driveFolderUrl(folderId: string): string {
  return `https://drive.google.com/drive/folders/${folderId}`;
}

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
    description:
      "Atualiza título, status, data de entrega, colaborador ou link (contentUrl) de uma tarefa existente. Use contentUrl para associar uma URL do Drive à tarefa.",
    input_schema: {
      type: "object",
      properties: {
        taskId: { type: "string", description: "ID da tarefa" },
        title: { type: "string", description: "Novo título (opcional)" },
        status: { type: "string", description: "Novo status (opcional)" },
        collaboratorId: { type: "string", description: "ID do colaborador para atribuir (opcional)" },
        endDate: { type: "string", description: "Nova data de entrega YYYY-MM-DD (opcional)" },
        contentUrl: { type: "string", description: "URL associada à tarefa (ex: link de uma pasta do Drive). Opcional." },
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
  {
    name: "drive_list_folder",
    description:
      "Lista pastas e arquivos dentro de uma pasta do Google Drive do tenant. Se folderId for omitido, usa a pasta de trabalho atual (se definida) ou a raiz.",
    input_schema: {
      type: "object",
      properties: {
        folderId: { type: "string", description: "ID da pasta a listar (opcional)" },
      },
      required: [],
    },
  },
  {
    name: "drive_create_folder",
    description:
      "Cria uma nova pasta no Google Drive. Se parentId for omitido, cria dentro da pasta de trabalho atual (se definida) ou na raiz. Devolve o ID e a URL pública da pasta criada.",
    input_schema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Nome da pasta a criar" },
        parentId: { type: "string", description: "ID da pasta pai (opcional)" },
      },
      required: ["name"],
    },
  },
  {
    name: "drive_get_folder_url",
    description:
      "Devolve a URL pública de uma pasta do Drive a partir do seu ID. Útil para associar a tarefas via update_task com contentUrl.",
    input_schema: {
      type: "object",
      properties: {
        folderId: { type: "string", description: "ID da pasta" },
      },
      required: ["folderId"],
    },
  },
];

async function executeTool(
  name: string,
  input: Record<string, unknown>,
  clientId: string,
  db: any,
  organizationId: string,
  workingFolderId: string | null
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
          organizationId,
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
      if (input.contentUrl) data.contentUrl = input.contentUrl;
      const task = await db.task.update({
        where: { id: input.taskId as string, clientId },
        data,
        select: {
          id: true,
          title: true,
          status: true,
          contentUrl: true,
          collaborator: { select: { name: true } },
        },
      });
      const assignedTo = task.collaborator?.name ? ` → ${task.collaborator.name}` : "";
      const linked = task.contentUrl && input.contentUrl ? ` · link associado` : "";
      return `Atualizado: "${task.title}" — ${task.status}${assignedTo}${linked}`;
    }

    case "drive_list_folder": {
      const folderId = (input.folderId as string) || workingFolderId || undefined;
      try {
        const result = await driveListFolder(organizationId, folderId);
        if (result.files.length === 0) return "Pasta vazia.";
        return result.files
          .map((f) => {
            const isFolder = f.mimeType === "application/vnd.google-apps.folder";
            return `${isFolder ? "📁" : "📄"} ${f.name} (ID: ${f.id})`;
          })
          .join("\n");
      } catch (e) {
        const err = e as Error & { code?: string };
        if (err.code === "DRIVE_NOT_CONNECTED") {
          return "Erro: o Google Drive não está conectado neste tenant. Peça ao ADMIN para conectar em /dashboard/drive.";
        }
        throw e;
      }
    }

    case "drive_create_folder": {
      const parentId = (input.parentId as string) || workingFolderId || undefined;
      try {
        const folder = await driveCreateFolder(organizationId, input.name as string, parentId);
        const url = driveFolderUrl(folder.id!);
        return `Pasta criada: "${folder.name}" (ID: ${folder.id})\nURL: ${url}`;
      } catch (e) {
        const err = e as Error & { code?: string };
        if (err.code === "DRIVE_NOT_CONNECTED") {
          return "Erro: o Google Drive não está conectado neste tenant.";
        }
        throw e;
      }
    }

    case "drive_get_folder_url": {
      try {
        // Validate the folder exists in the tenant's Drive before returning a URL
        const meta = await driveGetFileMetadata(organizationId, input.folderId as string);
        if (meta.mimeType !== "application/vnd.google-apps.folder") {
          return `Erro: o ID ${input.folderId} não é uma pasta.`;
        }
        return driveFolderUrl(meta.id!);
      } catch (e) {
        const err = e as Error & { code?: string };
        if (err.code === "DRIVE_NOT_CONNECTED") {
          return "Erro: o Google Drive não está conectado neste tenant.";
        }
        throw e;
      }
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

  const { messages, clientId, workingFolderId } = await req.json() as {
    messages: { role: string; text: string }[];
    clientId?: string;
    workingFolderId?: string | null;
  };

  if (!clientId) {
    return new Response("clientId obrigatório", { status: 400 });
  }

  // If a working folder was provided, fetch its name once so we can show
  // Claude a friendly hint in the system prompt.
  let workingFolderName: string | null = null;
  if (workingFolderId) {
    try {
      const meta = await driveGetFileMetadata(ctx.organizationId, workingFolderId);
      workingFolderName = meta.name || null;
    } catch {
      // Drive not connected or folder unreachable — leave name null and let
      // the tools surface the error if Claude tries to use them.
    }
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      function send(data: Record<string, unknown>) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      }

      try {
        const driveContext = workingFolderId
          ? `\n\nPasta de trabalho do Drive: "${workingFolderName ?? "(sem nome)"}" (ID: ${workingFolderId}). Quando o utilizador pedir para criar pastas ou listar conteúdo "dentro desta pasta" ou "aqui", usa este ID como parentId/folderId nas tools de drive_*. Quando o utilizador pedir para criar pastas "dentro de tal pasta" e não especificar o ID, assume que é esta a pasta.`
          : "";

        const systemPrompt = `Você é um assistente de IA integrado no sistema Loop de gestão de conteúdo. Ajuda a equipa a criar e gerir tarefas e a manipular o Google Drive do tenant de forma rápida.

Regras:
- Responda sempre em português, de forma concisa e direta
- Para criar múltiplas tarefas, chame create_task uma vez por tarefa
- Antes de criar tarefas num grupo, use list_groups para obter os IDs corretos se não souber
- Se o utilizador pedir para atribuir a alguém, use list_collaborators para encontrar o ID e passe collaboratorId ao criar/atualizar
- Seja proativo: se o utilizador pedir "cria 5 tarefas de vídeo para o João", liste os colaboradores, encontre o João, e crie as tarefas atribuídas a ele

Drive (Google Drive do tenant):
- Para criar pastas no Drive use drive_create_folder. Para criar várias, chame uma vez por pasta.
- drive_create_folder devolve o ID e a URL pública — guarda essa URL para depois associar a uma tarefa via update_task com contentUrl
- Para associar uma pasta do Drive a uma tarefa, primeiro cria/identifica a pasta, depois chama update_task com taskId e contentUrl (a URL devolvida por drive_create_folder ou drive_get_folder_url)
- Padrão de fluxo "criar pastas e tarefas associadas":
  1) drive_create_folder por cada pasta — guarda os pares (nome, URL)
  2) create_task no grupo correto por cada tarefa — guarda os pares (nome, taskId)
  3) update_task com contentUrl para cada par — associa cada pasta à tarefa correspondente pelo nome
- Confirme o que foi feito no final de forma resumida (ex: "5 pastas criadas, 5 tarefas criadas, todas associadas")

O clientId atual é: ${clientId}${driveContext}`;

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
                ctx.organizationId,
                workingFolderId ?? null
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
