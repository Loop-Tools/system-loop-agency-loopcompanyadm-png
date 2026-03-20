# Auditoria Técnica — Loop Tools
**Data:** 2026-03-20
**Auditado por:** Claude Code

## Resumo Executivo
- **Total de problemas encontrados:** 51
- Críticos: 8 | Altos: 11 | Médios: 15 | Baixos: 13
- Corrigidos nesta sessão: 20
- Pendentes (requerem decisão): 31

## Problemas Críticos

### C-1 — Rotas duplicadas de forgot-password
- **Ficheiros:** src/app/api/forgot-password/route.ts e src/app/api/auth/forgot-password/route.ts
- **Descrição:** Lógica duplicada em duas rotas. Se uma for corrigida a outra fica vulnerável.
- **Status:** Precisa de Confirmação (requer análise de qual rota está a ser usada)

### C-2 — Rotas duplicadas de reset-password
- **Ficheiros:** src/app/api/reset-password/route.ts e src/app/api/auth/reset-password/route.ts
- **Status:** Precisa de Confirmação

### C-3 — Sem rate limiting no reset de password
- **Ficheiros:** src/app/api/forgot-password/route.ts
- **Descrição:** Endpoint pode ser spammado para flood de emails.
- **Status:** Precisa de Confirmação (requer dependência externa como upstash/ratelimit)

### C-4 — Token de reset guardado em plaintext na BD
- **Ficheiros:** prisma/schema.prisma, src/app/api/auth/forgot-password/route.ts
- **Descrição:** Token guardado sem hash. Brecha na BD expõe todos os tokens de reset.
- **Status:** Precisa de Confirmação (alteração crítica, requer testes)

### C-5 — Sem validação de tipo MIME no upload de ficheiros
- **Ficheiros:** src/app/api/upload/route.ts
- **Descrição:** Qualquer tipo de ficheiro (html, svg, exe) pode ser carregado.
- **Status:** Precisa de Confirmação

### C-6 — Agente IA pode eliminar tarefas de qualquer cliente
- **Ficheiro:** src/app/api/agent/route.ts
- **Descrição:** delete_task sem verificação de clientId. Adicionado `clientId` ao where clause do findUnique e do delete.
- **Status:** Corrigido

### C-7 — Agente IA pode atualizar tarefas de qualquer cliente
- **Ficheiro:** src/app/api/agent/route.ts
- **Descrição:** update_task sem verificação de clientId. Adicionado `clientId` ao where clause do update.
- **Status:** Corrigido

### C-8 — Passwords enviadas em plaintext nos emails de boas-vindas
- **Ficheiros:** src/lib/email.ts, src/app/api/users/route.ts
- **Descrição:** Password do utilizador incluída no corpo do email. Removido campo de password do template; email agora instrui o utilizador a obter a senha separadamente pelo administrador.
- **Status:** Corrigido

## Problemas Altos

### H-1 — Role DIRECTOR não definida no schema Prisma
- **Status:** Precisa de Confirmação (requer migração da BD)

### H-2 — Sem try/catch nas operações de base de dados
- **Status:** Precisa de Confirmação (alteração massiva, risco de regressão)

### H-3 — Colaborador pode ler qualquer conteúdo
- **Status:** Precisa de Confirmação

### H-4 — Cliente pode aprovar/rejeitar conteúdo fora de status correto
- **Status:** Precisa de Confirmação

### H-5 — Comentários em tarefas não geram entrada no log de atividade
- **Status:** Precisa de Confirmação

### H-6 — Dados de pastas desatualizados na sidebar
- **Status:** Precisa de Confirmação

### H-7 — Logs de query Prisma ativos em produção
- **Ficheiro:** src/lib/db.ts
- **Descrição:** Queries SQL com dados de utilizadores apareciam nos logs de produção. Alterado para `log: process.env.NODE_ENV !== "production" ? ["query"] : ["error"]`.
- **Status:** Corrigido

### H-8 — Sem proteção CSRF
- **Status:** Precisa de Confirmação (requer decisão de arquitetura)

### H-9 — Notificações enviadas em fire-and-forget (falhas silenciosas)
- **Status:** Precisa de Confirmação

### H-10 — mark-revised só aceita status REJECTED
- **Ficheiro:** src/app/api/content/[id]/mark-revised/route.ts
- **Descrição:** CLIENT_REJECTED e ADMIN_REVIEW_REJECTED não eram aceites. Alterado para aceitar todos os três status rejeitados.
- **Status:** Corrigido

### H-11 — Colaboradores com multi-atribuição não conseguem aceder a tarefas
- **Ficheiro:** src/app/api/tasks/[id]/route.ts
- **Descrição:** Verificação de acesso apenas comparava `collaboratorId`. Adicionada verificação da tabela `assignees`.
- **Status:** Corrigido

## Problemas Médios

### M-1 — Página de Insights usa dados completamente falsos
- **Ficheiro:** src/components/InsightsClient.tsx
- **Status:** Precisa de Confirmação (decisão de produto)

### M-2 — isCollaborator hardcoded como false
- **Ficheiro:** src/app/dashboard/content/page.tsx
- **Status:** Precisa de Confirmação

### M-3 — Variáveis de ambiente em falta no .env.example
- **Ficheiro:** .env.example
- **Descrição:** Adicionadas: SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, SMTP_FROM, CRON_SECRET, BLOB_READ_WRITE_TOKEN, NEXT_PUBLIC_SUPPORT_WHATSAPP.
- **Status:** Corrigido

### M-4 — userId não validado como CLIENT na criação de conteúdo
- **Status:** Precisa de Confirmação

### M-5 — TASK_APPROVAL sem ícone nas notificações
- **Ficheiro:** src/components/NotificationsClient.tsx
- **Descrição:** Adicionado `TASK_APPROVAL: <CheckCheck className="w-5 h-5 text-blue-500" />` ao TYPE_ICON map.
- **Status:** Corrigido

### M-6 — Statuses IN_APPROVAL e WAITING não documentados no schema
- **Status:** Precisa de Confirmação (requer migração)

### M-7 — Risco de stale closure no polling do OperationalView
- **Status:** Precisa de Confirmação

### M-8 — Checkbox dos SubItems é decorativo (não funciona)
- **Ficheiro:** src/components/operational/board/TaskRow.tsx
- **Descrição:** Checkbox do SubItemRowInline agora tem `checked` ligado ao status e `onChange` que chama patch com DONE/PENDING.
- **Status:** Corrigido

### M-9 — Links de notificações de tarefas sem clientId
- **Ficheiro:** src/components/NotificationsClient.tsx
- **Descrição:** Adicionado `clientId` à interface Notification. Link de tarefa agora inclui `?client=${clientId}` quando disponível.
- **Status:** Corrigido

### M-10 — handleSendCommentWithAttachment sem tratamento de erros
- **Ficheiro:** src/components/operational/TaskDetailSlideOver.tsx
- **Descrição:** Adicionado bloco try/catch com logging de erro.
- **Status:** Corrigido

### M-11 — handleDelete atualiza UI antes de confirmar sucesso da API (TaskRow)
- **Ficheiro:** src/components/operational/board/TaskRow.tsx
- **Descrição:** Adicionado `if (!res.ok) return;` antes de chamar `onDelete`.
- **Status:** Corrigido

### M-12 — handleDelete atualiza UI antes de confirmar sucesso da API (SlideOver)
- **Ficheiro:** src/components/operational/TaskDetailSlideOver.tsx
- **Descrição:** Adicionado `if (!res.ok) return;` antes de chamar `onDelete`.
- **Status:** Corrigido

### M-13 — deleteFolder sem confirmação nem tratamento de erros
- **Ficheiro:** src/components/AdminClient.tsx
- **Descrição:** Adicionado `confirm("Eliminar esta pasta?")` e verificação de `res.ok` antes de atualizar estado.
- **Status:** Corrigido

### M-14 — taskComments tipado como any[]
- **Ficheiro:** src/components/CollaboratorTaskView.tsx
- **Descrição:** Importado `TaskComment` de `@/components/operational/types` e usado no tipo da interface local Task.
- **Status:** Corrigido

### M-15 — Motor de automações sem proteção contra loops infinitos
- **Status:** Precisa de Confirmação

## Problemas Baixos

### L-1 — Role DIRECTOR sem label em português
- **Ficheiro:** src/components/ProfileClient.tsx
- **Descrição:** Adicionado `DIRECTOR: "Diretor"` ao ROLE_LABELS.
- **Status:** Corrigido

### L-2 — extractDriveFileId duplicado em dois ficheiros
- **Status:** Precisa de Confirmação

### L-3 — CLIENT_REVIEW mostra mesmo label que PENDING
- **Ficheiro:** src/lib/utils.ts
- **Descrição:** Alterado label de `"Em análise"` para `"Aguardando aprovação"`.
- **Status:** Corrigido

### L-4 — Query logging expõe passwords hasheadas em dev
- **Ficheiro:** src/lib/db.ts
- **Status:** Corrigido (junto com H-7)

### L-5 — onCreate tipado como any em InlineTaskCreate
- **Ficheiro:** src/components/operational/board/InlineTaskCreate.tsx
- **Descrição:** Importado tipo `Task` de `../types` e substituído `any` por `Task` na prop `onCreate`.
- **Status:** Corrigido

### L-6 — Número de WhatsApp hardcoded
- **Ficheiro:** src/components/DashboardShell.tsx
- **Descrição:** Substituído número fixo por `process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || "351926214798"`.
- **Status:** Corrigido

### L-7 — Query de conteúdo sem paginação
- **Status:** Precisa de Confirmação (decisão de produto)

### L-8 — Query de tarefas sem paginação
- **Status:** Precisa de Confirmação (decisão de produto)

### L-9 — Emoji nos assuntos dos emails (risco de spam)
- **Status:** Precisa de Confirmação

### L-10 — Tipos de sessão/JWT com as any
- **Status:** Precisa de Confirmação

### L-11 — auth.d.ts não verificado
- **Status:** Precisa de Confirmação

### L-12 — Falha silenciosa em reschedule/delete no ContentList
- **Ficheiro:** src/components/ContentList.tsx
- **Descrição:** Adicionados blocos try/catch com `alert()` de erro e verificação de `res.ok` em `submitReschedule` e `submitDelete`.
- **Status:** Corrigido

### L-13 — Full table scan de utilizadores em cada comentário
- **Status:** Precisa de Confirmação

## Próximos Passos Recomendados

### Urgente (segurança)
1. **C-3** — Implementar rate limiting no endpoint de forgot-password
2. **C-4** — Hashear tokens de reset antes de guardar na BD
3. **C-5** — Validar tipos MIME no upload de ficheiros
4. **H-3** — Verificar acesso de colaboradores a conteúdo por clientId

### Importante (qualidade)
5. **H-2** — Adicionar try/catch nas rotas de API
6. **H-1** — Migrar `role` para enum no Prisma
7. **M-1** — Conectar Insights a dados reais ou sinalizar como demo

### Manutenção
8. **C-1/C-2** — Eliminar rotas duplicadas de auth
9. **L-7/L-8** — Adicionar paginação às queries principais
