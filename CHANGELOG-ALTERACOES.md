# Changelog — Alteracoes Funcionais do Sistema Loop Tools

## Migrations Prisma Necessarias

Executar no ambiente com `DATABASE_URL` configurado:

```bash
npx prisma migrate dev --name functional-changes-blocks-1-7
```

---

## BLOCO 1 — Fluxo de Data/Hora Nao Obrigatoria

### Alteracoes no Schema
- `Content.date` — alterado de `DateTime` para `DateTime?` (opcional)

### Novo Status
- `AWAITING_DATE` — label: "Definir data", cor: amber

### Nova API
- `POST /api/content/[id]/set-date` — define data e avanca de AWAITING_DATE para CLIENT_REVIEW

### Ficheiros Alterados
- `prisma/schema.prisma` — date opcional
- `src/lib/utils.ts` — STATUS_LABELS + STATUS_COLORS com AWAITING_DATE
- `src/components/ContentForm.tsx` — data sem required, texto "Pode definir depois"
- `src/components/operational/ContentFormModal.tsx` — data sem required
- `src/app/api/content/route.ts` — aceita date null
- `src/app/api/content/[id]/admin-review/route.ts` — logica AWAITING_DATE vs CLIENT_REVIEW
- `src/app/api/content/[id]/set-date/route.ts` — NOVO
- `src/components/ContentDetail.tsx` — banner AWAITING_DATE, modal aviso sem data, null guards
- `src/components/ContentStepper.tsx` — AWAITING_DATE no step
- `src/components/ContentList.tsx` — null guards para date
- `src/components/ContentListV2.tsx` — null guards para date
- `src/app/dashboard/page.tsx` — null guard para date

---

## BLOCO 2 — Sistema de Notificacoes Reformulado

### Alteracoes no Schema
- `User.notifyEmail` — `Boolean @default(true)`
- `User.notifyWhatsapp` — `Boolean @default(false)`
- `User.notifyApp` — `Boolean @default(true)`

### Logica por Perfil
- **Colaborador**: so notificacao app (sem email), EXCEPTO quando cliente reprova (app + email)
- **Cliente**: mantém email + app, respeitando toggles
- **Admin**: app + email conforme preferencia

### Ficheiros Alterados
- `prisma/schema.prisma` — 3 novos campos de preferencias
- `src/lib/notify.ts` — refatorado com helpers getUserPrefs, createAppNotification, shouldSendEmail. Nova funcao notifyCollaboratorClientRejection
- `src/app/api/content/[id]/client-review/route.ts` — task.status -> IN_REVIEW na rejeicao do cliente, notificacao especifica ao colaborador
- `src/components/ProfileClient.tsx` — seccao "Preferencias de Notificacao" com toggles
- `src/app/api/profile/route.ts` — GET/PUT com campos de notificacao
- `src/app/dashboard/profile/page.tsx` — select inclui novos campos

---

## BLOCO 3 — Notificacao por WhatsApp para o Cliente

### Alteracoes no Schema
- `User.whatsapp` — `String?` (telefone com codigo do pais)

### Novos Ficheiros
- `src/lib/whatsapp.ts` — service com generateWhatsAppLink(), buildContentReviewMessage(), sendWhatsAppNotification()

### Ficheiros Alterados
- `prisma/schema.prisma` — campo whatsapp
- `src/components/AdminClient.tsx` — campo WhatsApp no form criar/editar cliente
- `src/app/dashboard/admin/page.tsx` — select inclui whatsapp
- `src/app/api/users/route.ts` — POST aceita whatsapp
- `src/app/api/admin/users/[id]/route.ts` — PATCH aceita whatsapp
- `src/app/dashboard/content/[id]/page.tsx` — fetch inclui whatsapp/notifyWhatsapp
- `src/components/ContentDetail.tsx` — botao "Enviar via WhatsApp" para admin

---

## BLOCO 4 — Melhorias nas Tarefas do Operacional

### 4.1 — Anexar Link na Tarefa
- `src/components/operational/TaskDetailSlideOver.tsx` — seccao "Link" com input URL
- `src/components/operational/ui/AnexoCell.tsx` — mostra contentUrl como link clicavel
- `src/components/operational/board/TaskRow.tsx` — passa linkUrl ao AnexoCell

### 4.2 — Configurar Colunas
- `src/components/operational/constants.ts` — COLUMN_DEFS array, buildBoardCols(), getVisibleHeaders()
- `src/components/operational/board/BoardView.tsx` — menu "Configurar colunas" com checkboxes, localStorage
- `src/components/operational/board/BoardSection.tsx` — propaga hiddenCols
- `src/components/operational/board/ColumnHeaders.tsx` — colunas dinamicas
- `src/components/operational/board/TaskRow.tsx` — condicional por coluna
- `src/components/operational/board/InlineTaskCreate.tsx` — condicional por coluna

### 4.3 — Google Agenda
- `src/components/operational/TaskDetailSlideOver.tsx` — botao "Adicionar ao Google Agenda"

---

## BLOCO 5 — Links Clicaveis em Comentarios e Observacoes

### Novos Ficheiros
- `src/lib/linkify.tsx` — linkifyText() e renderTextWithMentions()

### Ficheiros Alterados
- `src/components/ContentDetail.tsx` — linkify em comentarios, caption, brief, notes
- `src/components/operational/TaskDetailSlideOver.tsx` — linkify em comentarios
- `src/components/operational/ContentReviewModal.tsx` — linkify em caption, brief

---

## BLOCO 6 — Canal de Comunicacao Interna (Chat em Tempo Real)

### Novos Modelos no Schema
- `Channel` — id, name, type (client/team/direct), clientId, members, messages
- `ChannelMember` — channelId, userId, muted, lastReadAt (unique constraint)
- `Message` — channelId, userId, content, mentions[], parentId (threads)

### Novas APIs
- `GET /api/chat/channels` — lista canais do utilizador com contagem de nao lidas
- `POST /api/chat/channels` — criar canal (admin/director)
- `GET /api/chat/channels/[id]/messages` — mensagens (paginacao + threads)
- `POST /api/chat/channels/[id]/messages` — enviar mensagem + notificacoes @mention
- `POST /api/chat/channels/[id]/read` — marcar canal como lido
- `GET /api/chat/unread` — total de nao lidas para badge sidebar

### Novos Ficheiros
- `src/app/dashboard/chat/page.tsx` — pagina do chat
- `src/components/ChatClient.tsx` — componente principal com sidebar canais, mensagens, @mentions dropdown, threads, polling 4s

### Ficheiros Alterados
- `prisma/schema.prisma` — 3 novos modelos + relacoes no User
- `src/components/SidebarV2.tsx` — item "Chat" com icone MessageCircle e badge nao lidas
- `src/app/api/users/route.ts` — auto-cria canal quando cliente e criado

---

## BLOCO 7 — Melhorias no Sistema de @Mentions

### Ficheiros Alterados
- `src/lib/mentions.ts` — campo channelId, gera link direto, verifica notifyApp
- `src/lib/linkify.tsx` — nova funcao renderTextWithMentions() com destaque roxo
- `src/components/ContentDetail.tsx` — comentarios com renderTextWithMentions
- `src/components/operational/TaskDetailSlideOver.tsx` — comentarios com renderTextWithMentions
- `src/components/NotificationsClient.tsx` — getLink() prioriza campo link, icone CHAT_MENTION, campo link na interface

### Consistencia
- CommentInput.tsx — componente reutilizavel com dropdown @mentions (conteudo + tarefas)
- ChatClient.tsx — dropdown @mentions built-in (chat)
- renderTextWithMentions — destaque visual unificado em todos os comentarios
- processMentions — notificacoes com link direto em todos os contextos

---

## Resumo de Novas Rotas API

| Rota | Metodo | Descricao |
|------|--------|-----------|
| `/api/content/[id]/set-date` | POST | Define data e avanca AWAITING_DATE -> CLIENT_REVIEW |
| `/api/chat/channels` | GET | Lista canais do utilizador |
| `/api/chat/channels` | POST | Criar canal |
| `/api/chat/channels/[id]/messages` | GET | Mensagens do canal |
| `/api/chat/channels/[id]/messages` | POST | Enviar mensagem |
| `/api/chat/channels/[id]/read` | POST | Marcar como lido |
| `/api/chat/unread` | GET | Total de nao lidas |

## Resumo de Novos Campos no Schema

| Modelo | Campo | Tipo | Default |
|--------|-------|------|---------|
| Content | date | DateTime? | (era obrigatorio) |
| User | whatsapp | String? | null |
| User | notifyEmail | Boolean | true |
| User | notifyWhatsapp | Boolean | false |
| User | notifyApp | Boolean | true |
| Channel | (novo modelo) | — | — |
| ChannelMember | (novo modelo) | — | — |
| Message | (novo modelo) | — | — |
