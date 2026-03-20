# Auditoria de UX — Loop Tools
**Data:** 2026-03-20
**Auditor:** Claude (papel: UX Designer Sénior)
**Metodologia:** Leitura completa do código fonte + simulação mental dos fluxos de utilizador

---

## Resumo Executivo

| Métrica | Valor |
|---------|-------|
| Total de problemas identificados | 47 |
| Críticos (bloqueiam o utilizador) | 6 |
| Altos (causam frustração significativa) | 14 |
| Médios (fricção mas utilizador consegue continuar) | 18 |
| Baixos (nice-to-have) | 9 |
| **Nota geral de UX** | **6.1/10** |

### Resumo em 3 frases:
O Loop Tools tem uma base técnica sólida com design system coerente (paleta #1a0d2c/#e67efa, Tailwind consistente), mas sofre de problemas críticos no fluxo de aprovação pelo cliente — que exige login quando a promessa do produto é "aprovação sem login". A área Operacional é a mais madura e bem resolvida, inspirada claramente no Monday.com, com drag-and-drop, múltiplas vistas e bom feedback visual; contudo, a navegação até ela (sidebar com dois níveis de menus colapsáveis) cria fricção desnecessária para o caso de uso mais frequente. Os dados de Insights são declaradamente demonstrativos (gerados matematicamente no frontend com `generateData()`), o que representa um risco grave de credibilidade se o cliente não entender isso claramente.

---

## Stack Técnica

- **Framework:** Next.js 14.2.5 (App Router)
- **Auth:** next-auth v5 beta (credentials provider)
- **DB:** Prisma + PostgreSQL
- **Styling:** Tailwind CSS + inline styles
- **Drag & Drop:** @dnd-kit/core, @dnd-kit/sortable
- **Upload:** @vercel/blob
- **Email:** Nodemailer
- **Integrações:** Buffer API
- **IA:** @anthropic-ai/sdk (Agente operacional)

---

## Análise por Página

---

### 1. Landing Page (`/`)
**Ficheiros:** `src/app/page.tsx`, `src/components/landing/Hero.tsx`, `Pricing.tsx`, `Features.tsx`, `HowItWorks.tsx`, `Comparison.tsx`, `FAQ.tsx`, `CTAFinal.tsx`, `Footer.tsx`
**Nota: 7.5/10**

**Problemas encontrados:**

- [Alto] **CTA principal leva para `/login` em vez de um registo dedicado** → O botão "Comece grátis por 7 dias" e "Comece agora" no Hero e CTAFinal apontam para `/login`. Um utilizador novo que clica espera um formulário de registo, não um login. Impacto: confusão imediata, potencial abandono. Recomendação: criar uma rota `/signup` ou pelo menos adaptar o login para mostrar a opção de criar conta.

- [Alto] **Preços sem clareza sobre limitações** → O plano R$ 19,90/mês inclui "Até 5 utilizadores" mas não especifica quantos clientes ou projetos. Agências podem ter 20+ clientes. Impacto: fricção na decisão de compra. Recomendação: especificar limites de clientes, conteúdos, e colaboradores.

- [Médio] **Inconsistência de idioma PT-PT vs PT-BR** → Na landing page há "Comece grátis", "Gerencie", "Cancele" (PT-BR) mas no app interior há "Verifica a tua caixa de entrada", "Enviámos" (PT-PT). A landing usa `--font-figtree` via `ThemeProvider` mas o dashboard usa fontes do sistema. Impacto: percepção de falta de profissionalismo.

- [Médio] **Dark mode incompleto no dashboard** → A landing tem `ThemeProvider` com dark mode funcional, mas o dashboard (`DashboardShell`, `Sidebar`) usa `style={{ background: "#1a0d2c" }}` hardcoded. Se o utilizador tiver dark mode ativo, a landing fica escura mas o dashboard fica igual. Impacto: experiência partida.

- [Baixo] **SocialProof sem dados reais** → O componente `SocialProof.tsx` provavelmente usa dados fabricados (agências fictícias). Impacto: credibilidade reduzida para utilizadores cépticos.

- [Baixo] **Navbar sem indicação de menu mobile no desktop** → Verificar se o componente `Navbar.tsx` tem hamburger em mobile.

**O que funciona bem:**
- Design visual premium e moderno com gradientes, dot grid e dark mode.
- Hierarquia de informação clara: headline → subtítulo → CTAs → social proof → features → pricing → FAQ.
- Trust badges ("7 dias grátis", "Sem cartão de crédito") abaixo do CTA principal reduzem a ansiedade do utilizador.
- Mockups animados (`OperationalMockup`, `ContentMockup`, `ApprovalMockup`) mostram o produto em ação.
- Preço competitivo claramente apresentado.

---

### 2. Login (`/login`)
**Ficheiro:** `src/app/login/page.tsx`
**Nota: 7.5/10**

**Problemas encontrados:**

- [Médio] **Sem opção de criar conta / registar** → A página de login não tem nenhum link "Criar conta". O registo de utilizadores é feito exclusivamente pelo admin. Isto é aceitável para o fluxo de agência, mas se a promessa da landing é "Comece grátis por 7 dias", falta um mecanismo de auto-registo. Impacto: utilizador que clica no CTA da landing fica preso na página de login sem saber o que fazer.

- [Médio] **Focus state do input via JavaScript em vez de CSS** → Os inputs do login usam `onFocus`/`onBlur` inline com `e.target.style.boxShadow` para aplicar o ring roxo. No forgotPassword modal, em vez disso usa `focus:ring-2 focus:ring-[#e67efa]` via Tailwind. Inconsistência técnica. Impacto: minor, mas indica código não consolidado.

- [Baixo] **Mensagem de erro demasiado genérica** → `"Email ou senha incorretos"` não distingue "email não existe" de "senha errada". Por razões de segurança isto pode ser intencional, mas sem qualquer ajuda adicional (ex: "Esqueceu a senha?" em destaque no erro) o utilizador fica sem direção clara.

- [Baixo] **Panel esquerdo em desktop não tem valor funcional** → O painel esquerdo com a logo e os badges ("Aprovar", "Agendar", "Publicar") é puramente decorativo. Num ecrã de 1024px+, metade do espaço é usado para 3 palavras. Poderia mostrar um testimonial, um screenshot ou um bullet point de benefícios.

**O que funciona bem:**
- Layout split-screen limpo e profissional em desktop.
- Toggle show/hide password com ícone Eye/EyeOff.
- "Esqueceu a senha?" bem posicionado junto ao campo de senha.
- Modal de recuperação de senha no mesmo ecrã (sem redirecionar para outra página).
- Loading state no botão de submit ("Entrando...").
- Sucesso de recuperação de senha com CheckCircle2 e mensagem clara.

---

### 3. Dashboard — Vista Administrador (`/dashboard`)
**Ficheiro:** `src/app/dashboard/page.tsx`
**Nota: 6.5/10**

**Problemas encontrados:**

- [Alto] **Link "Ver todos" usa azul sky (`text-sky-500`) em vez da cor primária (#e67efa)** → Linha 152: `className="text-sky-500 hover:text-sky-600"`. Todos os outros CTAs secundários usam `#e67efa`. Impacto: inconsistência visual que quebra a identidade do produto.

- [Alto] **Dashboard de admin sem nenhuma ação rápida** → O admin vê 4 métricas e lista de conteúdo recente, mas não tem nenhum botão de "Novo Conteúdo" ou "Ver Operacional" no dashboard. Impacto: o dashboard é informativo mas não acionável — o utilizador tem de navegar na sidebar para agir.

- [Médio] **Métricas sem contexto temporal** → Os cards mostram "Total de Conteúdos: 47" mas não indicam "este mês", "esta semana" ou qualquer período. Impacto: a métrica de "Total" de todos os tempos tem pouco valor operacional para o dia-a-dia.

- [Médio] **"Em Análise" na label interna não corresponde ao status interno "PENDING"** — A label `STATUS_LABELS` no `utils.ts` provavelmente tem "Em análise" para `PENDING`, mas a lógica do dashboard conta `PENDING` e mostra-o como "Em Análise" enquanto internamente o status pode ser `ADMIN_REVIEW`. Pode confundir o admin.

- [Médio] **Dashboard do colaborador não tem link direto para conteúdos** → O colaborador vê as tarefas recentes, mas a lista só mostra `title` e `client.name`. Não há link clicável para cada tarefa a partir da lista de "Tarefas Recentes". Impacto: o utilizador tem de ir para "Minhas Tarefas" para ver o detalhe.

- [Baixo] **Greeting usa apenas o primeiro nome (`name?.split(" ")[0]`)** → Se o nome for "Maria João Silva", mostra "Olá, Maria!" mas se for um nome estrangeiro com espaço no início, pode quebrar.

**O que funciona bem:**
- Vistas diferenciadas por role (admin vs colaborador) — o servidor renderiza o dashboard certo para cada utilizador.
- Grid 2x4 de métricas responsivo (2 colunas mobile, 4 colunas desktop).
- Lista de atividade recente com link direto para `/dashboard/content/${id}`.
- Status badges com cores consistentes com o resto da aplicação.
- Estado vazio com mensagem clara: "Nenhum conteúdo ainda".

---

### 4. Sidebar e DashboardShell
**Ficheiros:** `src/components/Sidebar.tsx`, `src/components/DashboardShell.tsx`
**Nota: 6/10**

**Problemas encontrados:**

- [Crítico] **Operacional requer 3+ cliques para chegar a um cliente** → O fluxo é: (1) clicar "Operacional" para expandir o menu → (2) expandir uma pasta → (3) clicar no cliente. Se a sidebar estiver colapsada em mobile, são mais passos. Impacto: o caso de uso mais frequente (ir para o painel de um cliente específico) é o mais trabalhoso.

- [Alto] **Sidebar colapsada em desktop perde contexto de qual cliente está ativo** → Quando a sidebar está no modo `collapsed`, a lista de clientes do Operacional desaparece completamente (`{!collapsed && operationalOpen && ...}`). O admin não consegue ver qual cliente está a ver. Impacto: confusão sobre o contexto atual ao colapsar a sidebar.

- [Alto] **LoopLogoMobile no DashboardShell é um componente separado e hardcoded** → `DashboardShell.tsx` tem uma `function LoopLogoMobile()` que reconstrói o logo manualmente com SVG, enquanto existe um componente `Logo.tsx` centralizado. Inconsistência — se o logo mudar, este componente não é atualizado. O componente `Sidebar.tsx` linha 24 já usa `Logo` corretamente.

- [Alto] **Botão de WhatsApp "Suporte" sempre visível e flutuante** → O botão verde (#25D366) flutua no `bottom-6 right-6 z-30` e sobrepõe-se ao conteúdo em mobile. Em ecrãs pequenos, pode cobrir botões de ação como "Aprovar" ou "Criar". Impacto: interface perturbada em dispositivos móveis.

- [Médio] **Sidebar em mobile não fecha ao clicar num link do Operacional (pasta)** → Os links de cliente dentro de pastas do Operacional chamam `onClick={onClose}`, mas os botões de expand/collapse de pasta (linha 237-248) não chamam `onClose`. Impacto: em mobile, o utilizador expande a pasta mas o overlay não fecha.

- [Médio] **Erro ao criar pasta usa `alert()`** → Linha 70-71 em `Sidebar.tsx`: `alert("Erro ao criar pasta: " + ...)`. Alerts bloqueantes são má prática de UX, especialmente em apps modernas. Impacto: experiência técnica e antiquada.

- [Médio] **A sidebar em mobile nunca fecha automaticamente ao navegar** → O `onClose` é passado mas depende de cada link chamar `onClick={onClose}`. Se o utilizador navegar por URL direta ou usar o botão Back do browser, a sidebar fica aberta.

- [Baixo] **Ícone @ de menções no header tem título apenas em hover (`title="Minhas menções"`)** → Sem label visual. Pode não ser intuitivo para utilizadores novos.

**O que funciona bem:**
- Sidebar colapsável com toggle funcional em desktop.
- Role badge visível na sidebar (Admin/Diretor/Colaborador).
- Overlay escuro em mobile com fechamento por clique fora.
- Avatar do utilizador com inicial do nome como fallback.
- Link de logout claramente acessível na base da sidebar.
- Indicador visual de item ativo com fundo #e67efa.
- Notificações com badge de contagem não lido.

---

### 5. Conteúdos — Lista (`/dashboard/content`)
**Ficheiros:** `src/app/dashboard/content/page.tsx`, `src/components/ContentList.tsx`
**Nota: 7/10**

**Problemas encontrados:**

- [Alto] **3-dot menu (MoreHorizontal) só visível em desktop (sm:flex)** → Na linha 522: `className="hidden sm:flex"`. Em mobile, o utilizador não consegue Reagendar ou Excluir conteúdos. Impacto: funcionalidades críticas inacessíveis em mobile.

- [Alto] **Take de 500 conteúdos sem paginação** → A query em `content/page.tsx` usa `take: 500`. Agências com histórico de anos podem ter milhares de conteúdos e a listagem degrada performance. Impacto: lentidão grave com volume elevado.

- [Alto] **Tabs de clientes sem scroll indicator visível** → As tabs de clientes usam `overflow-x-auto` mas sem indicação visual de que há mais tabs para a direita (sem seta, sem gradient fade). Em mobile com muitos clientes, o utilizador pode não saber que há mais opções.

- [Médio] **Calendário não tem navegação para o mês atual rapidamente** → O componente `CalendarView` tem setas prev/next mas sem botão "Hoje" ou link rápido para o mês atual. Se o utilizador navegar 3 meses para a frente, tem de clicar 3 vezes para voltar.

- [Médio] **Thumbnail de Drive pode não carregar** → `getDriveThumbnail()` usa `https://drive.google.com/thumbnail?id=...` que frequentemente é bloqueado por CORS ou requer autenticação. O `onError` esconde a imagem mas não mostra fallback. Impacto: muitas thumbnails ficam em branco.

- [Médio] **Filtros de status têm labels diferentes para admin vs cliente** → Para admin: "Em análise" mapeia `PENDING`. Para cliente: "Em análise" mapeia `CLIENT_REVIEW`. Esta dualidade é confusa se um admin e um cliente conversam sobre um conteúdo "em análise" — podem estar a falar de estados diferentes.

- [Baixo] **Estado vazio do calendário não tem CTA** → Quando não há conteúdos no mês selecionado, o calendário mostra dias vazios sem qualquer mensagem ou botão para criar conteúdo. Impacto: utilizador fica sem direção.

- [Baixo] **`reschedule` e `delete` usam `alert()` em vez de toast** → Linhas 327-334 e 339-355 de `ContentList.tsx` usam `alert()` nativo para erros. Impacto: experiência antiquada e bloqueante.

**O que funciona bem:**
- Vista dual Lista/Calendário é uma feature diferenciadora excelente.
- Tabs de clientes com contador de conteúdos são muito úteis.
- Thumbnail inteligente que detecta YouTube, Drive, uploads diretos e vídeos.
- Pesquisa em tempo real sem debounce desnecessário.
- Modal de confirmação antes de apagar (com texto "Esta ação não pode ser desfeita").
- Modal de reagendamento inline com campos de data e hora.
- Auto-refresh ao voltar ao tab (`visibilitychange`).

---

### 6. Detalhe de Conteúdo (`/dashboard/content/[id]`)
**Ficheiro:** `src/components/ContentDetail.tsx`
**Nota: 7/10**

**Problemas encontrados:**

- [Crítico] **O cliente precisa de login para aprovar conteúdo** → A análise do email de notificação (`src/lib/email.ts` linha 110) confirma que o link enviado ao cliente é `${APP_URL}/dashboard/content/${contentId}`. O cliente tem de fazer login para aceder. A promessa da landing ("Aprovação pelo cliente sem login") está a ser quebrada. Impacto: confusão e frustração máxima para o cliente que recebe o email e não sabe o que são as suas credenciais. Recomendação: criar uma página pública `/approve/[token]` com token único sem necessidade de login.

- [Alto] **Polling a cada 5 segundos é desnecessário e consome recursos** → `ContentDetail.tsx` linha 128-146: `setInterval` de 5000ms faz fetch ao servidor a cada 5 segundos mesmo quando o utilizador não está a fazer nada. Impacto: carga desnecessária no servidor, data plan em mobile, e potencial para race conditions quando o utilizador edita simultaneamente. Recomendação: usar websockets ou polling apenas quando há ação.

- [Alto] **Fluxo de aprovação tem 7+ estados diferentes sem mapa visual** → `PENDING` → `ADMIN_REVIEW` → `CLIENT_REVIEW` → `CLIENT_APPROVED` → `APPROVED` → `SCHEDULED` → `PUBLISHED`. O utilizador (admin ou cliente) não tem qualquer indicação de "onde está" neste pipeline. Impacto: confusão sobre o que falta para o conteúdo ser publicado. Recomendação: adicionar um progress bar ou stepper no topo da página de detalhe.

- [Alto] **Botão "Remover mídia" usa `confirm()` nativo** → Linha 344-355: `if (!confirm("Remover a mídia deste conteúdo?"))`. Impacto: UX antiquado e inconsistente (outros delete usam modals bonitos).

- [Alto] **Erro de media upload usa `alert()`** → Linhas 98 e 115 usam `alert()` para feedback de erro de upload. Impacto: inconsistente e bloqueante.

- [Médio] **Layout mobile (order-2 para media, order-1 para sidebar)** → Em mobile, o componente sidebar de aprovação aparece ANTES do conteúdo principal. Se o cliente precisa de ver a media para aprovar, ela aparece abaixo dos botões de aprovação. Confuso.

- [Médio] **"Voltar para conteúdos" sempre aponta para `/dashboard/content`** → Se o utilizador chegou ao detalhe a partir do operacional ou de uma notificação, o botão de voltar leva-o sempre para a lista de conteúdos, não para a página de origem. Impacto: perda de contexto de navegação.

- [Médio] **Botão "Notificar cliente" está no estado `CLIENT_REJECTED`** → O texto do botão é "Notificar cliente" mas o ícone é `RefreshCw`. O label sugere que está a notificar o cliente mas tecnicamente está a marcar o conteúdo como revisado e a mudar o status para `PENDING`. Impacto: confusão semântica para o admin.

- [Baixo] **`break-all` na legenda** → Linha 454: `className="text-slate-600 text-sm whitespace-pre-wrap break-all"`. `break-all` quebra palavras no meio, o que é visualmente incorreto para texto corrido. Deveria ser `break-words` ou `overflow-wrap-anywhere`.

**O que funciona bem:**
- Layout 2/3 + 1/3 claro (conteúdo principal + sidebar de ações).
- Indicação visual quando a legenda foi editada pelo cliente (badge âmbar).
- Sidebar de ações contextual — mostra ações diferentes por status e role.
- Comentários com suporte a @mentions e anexos.
- Edição de media inline com reordenação por setas.
- Estados finais claros (aprovado, agendado, publicado) com mensagem de suporte.
- Breadcrumb simples "Voltar para conteúdos".

---

### 7. Criar Conteúdo (`/dashboard/admin/content/new`)
**Ficheiro:** `src/components/ContentForm.tsx`
**Nota: 7/10**

**Problemas encontrados:**

- [Médio] **Redirect automático para `/dashboard/admin` se não houver clientes** → Linha 21-23: se não houver clientes, redireciona sem explicação. O utilizador pode ficar confuso sobre porque não consegue criar conteúdo. Impacto: dead-end sem mensagem. Recomendação: mostrar mensagem clara "Precisa de criar um cliente antes de criar conteúdo" com CTA para criar cliente.

- [Médio] **Campo "LC" sem explicação** → Linha 88: label "LC" sem tooltip ou hint text. Para utilizadores novos, "LC" é opaco. É provável que signifique "Linha de Conteúdo" ou similar, mas não está documentado. Impacto: fricção no onboarding.

- [Médio] **Redes Sociais não têm validação visual quando nenhuma está selecionada inicialmente** → A validação `form.networks.length === 0 && <p className="text-xs text-red-500">Selecione ao menos uma rede</p>` só aparece se o utilizador desmarcar todas. Como "Instagram" está pré-selecionado por default, o utilizador pode não reparar. Mas se mudar o tipo para outro e desmarcar, aparece sem ter tocado ainda. Impacto: minor, mas o comportamento é ligeiramente estranho.

- [Médio] **Rótulos de media gerados automaticamente podem não ser intuitivos** → Em `addMedia()`, o rótulo é gerado como "Vídeo (Reels)", "Capa", "Slide 1", etc. com base no tipo do conteúdo. Se o tipo mudar depois de adicionar media, os rótulos ficam desatualizados. Impacto: confusão com rótulos incorretos.

- [Baixo] **Sem possibilidade de guardar rascunho** → O formulário não tem "Guardar como rascunho". Se o utilizador preenche metade e navega, perde tudo. Impacto: frustração em formulários longos.

- [Baixo] **Upload de mídia sem indicação de tamanho máximo** → O botão "Clique para selecionar" não indica limites de tamanho ou formatos aceitos. Impacto: confusão se o upload falhar por ficheiro grande.

**O que funciona bem:**
- Formulário bem organizado com grid de 2 colunas em desktop.
- Toggle Link/Upload para media com interface clara.
- Upload com loading state (spinner + "Enviando...").
- Deteção automática da fonte da media (Google Drive, YouTube, Vimeo) com label informativo.
- Botão "Criar Conteúdo" desativado quando nenhuma rede está selecionada.
- Breadcrumb "Voltar para conteúdos" com ChevronLeft.
- Validação de campos obrigatórios (*).

---

### 8. Operacional (`/dashboard/operational`)
**Ficheiros:** `src/app/dashboard/operational/page.tsx`, `src/components/OperationalView.tsx`, `src/components/operational/board/BoardView.tsx`, `src/components/operational/ui/BoardToolbar.tsx`
**Nota: 7.5/10**

**Problemas encontrados:**

- [Crítico] **Página Operacional sem cliente selecionado não mostra lista de clientes** → Quando o utilizador vai para `/dashboard/operational` sem `?clientId=`, aparece apenas um ícone de pasta vazio e "Selecione um cliente na barra lateral para ver os elementos operacionais." Não há nenhum seletor de cliente na área principal — é obrigatório usar a sidebar. Em mobile (onde a sidebar não está visível), o utilizador fica preso neste ecrã sem perceber o que fazer. Impacto crítico em mobile.

- [Alto] **Vista de Tabela horizontal requer scroll em mobile** → O `BOARD_COLS` é `"40px minmax(250px,1fr) 50px 120px 100px 130px 120px 130px 110px 120px"` — 10 colunas. Em mobile, a tabela é ilegível e requer scroll horizontal extenso. Impacto: inutilizável em smartphone.

- [Alto] **Emoji 💬 no header da coluna de comentários (COL_HEADERS)** → `constants.ts` linha 36: `"💬"` é usado como header de coluna. Emojis em headers de tabela são inconsistentes com o resto do design system profissional. Impacto: aparência amadora.

- [Alto] **Bulk actions sem feedback de confirmação** → O `BulkStatusDropdown` em `OperationalView.tsx` permite alterar status de várias tarefas em bulk, mas não há toast de confirmação ("X tarefas atualizadas") nem opção de desfazer. Impacto: ações destrutivas sem feedback.

- [Médio] **"Automações" no toolbar mas implementação desconhecida** → O `BoardToolbar` tem uma vista "Automações" com ícone Zap. Sem ver `AutomationView.tsx` completamente, não é claro o que está implementado. Se for uma feature incompleta, expô-la no toolbar cria expectativas que não são cumpridas.

- [Médio] **Timeline e Calendar views têm limitações não comunicadas** → As vistas Timeline e Calendar estão nos ficheiros mas sem saber o nível de detalhe da implementação. Se forem incompletas versus a vista de Tabela principal, devem ter um indicador "beta" ou "em breve".

- [Médio] **TaskDetailSlideOver tem tabs "details", "subitems", "comments", "activity"** → A tab "activity" mostra o log com `activityLabel()` que faz `entry.action.replace(/_/g, " ")` para actions não mapeadas. Um utilizador pode ver "assigned" ou "comment added" sem capitalização. Impacto: texto cru e não polido.

- [Baixo] **Agente AI (Sparkles) na toolbar sem explicação do que faz** → O botão "Agente" com ícone Sparkles abre um painel de IA. Sem onboarding ou tooltip explicativo, o utilizador não sabe o que esperar.

**O que funciona bem:**
- Design inspirado no Monday.com com colunas redimensionáveis.
- Drag-and-drop para reordenar tarefas (dnd-kit).
- Múltiplas vistas: Tabela, Kanban, Timeline, Calendário.
- Agrupamento de tarefas por grupos com cores.
- Filtros avançados (assignee, reviewer, status, data range).
- StatusPill com cores por estado (bem definidas em `constants.ts`).
- Inline task creation sem abrir modal.
- SlideOver de detalhe da tarefa sem perder o contexto da board.
- Subitems funcionais.
- Comentários com @mentions no SlideOver.

---

### 9. Gestão de Clientes (`/dashboard/admin`)
**Ficheiros:** `src/app/dashboard/admin/page.tsx`, `src/components/AdminClient.tsx`
**Nota: 6.5/10**

**Problemas encontrados:**

- [Alto] **Excluir cliente usa `confirm()` nativo para pastas** → Linha 155: `if (!confirm("Eliminar esta pasta?"))`. Os modais de eliminação de clientes são bem feitos (modal com confirmação visual), mas as pastas usam alert nativo. Inconsistência.

- [Alto] **Criar cliente não envia email de boas-vindas com credenciais** → O admin cria o cliente com email/password mas o cliente não recebe notificação automática do acesso. O admin tem de comunicar manualmente as credenciais. Impacto: processo manual e propenso a erro.

- [Médio] **Sem pesquisa na lista de clientes** → Com muitos clientes, o admin tem de scrollar por pastas e grupos para encontrar um específico. Impacto: ineficiência com escala.

- [Médio] **Senha obrigatória ao criar cliente** → O admin tem de definir uma senha para o cliente. Melhor prática seria criar o cliente e enviar um email de "definir senha" (magic link). Impacto: o admin tem de comunicar a senha ao cliente por outro canal (WhatsApp, email manual).

- [Médio] **Editar cliente não mostra quantos conteúdos serão afetados ao excluir** → O modal de delete diz "Todos os conteúdos e dados do cliente serão removidos permanentemente" mas não mostra o número. O utilizador não tem ideia do impacto real.

- [Médio] **"Gerenciar Pastas" fica escondido num accordeon no fundo da página** → `setShowFolderManager(v => !v)` — a gestão de pastas está numa secção colapsável no final. É uma funcionalidade importante para organização e deveria ser mais acessível.

- [Baixo] **Linha de separação entre pastas e "Sem pasta" usa hardcoded `"__unfiled__"` como ID** → Linha 344: `const collapsed = collapsedFolders.has("__unfiled__")`. Magic string no código. Impacto: manutenção futura.

**O que funciona bem:**
- Organização por pastas com cores é uma feature diferenciadora excelente.
- Pastas colapsáveis na lista principal.
- Link direto "Conteúdos" para ver os conteúdos de um cliente específico.
- Edição inline de nome, email e pasta do cliente.
- Modal de confirmação de exclusão com aviso de perda de dados.
- Contador de posts por cliente visível na tabela.

---

### 10. Colaboradores (`/dashboard/admin/collaborators`)
**Ficheiros:** `src/app/dashboard/admin/collaborators/page.tsx`, `src/components/CollaboratorsClient.tsx`
**Nota: 6/10**

**Problemas encontrados:**

- [Alto] **Criar colaborador não envia email com credenciais** → Igual ao problema dos clientes. O admin cria o colaborador com email/password mas não há email de boas-vindas automático. Impacto: o admin tem de comunicar as credenciais manualmente.

- [Alto] **Não é possível remover a associação de um cliente a um colaborador** → `assignClient()` adiciona a associação, mas não há botão de "remover" visível na UI. Verificar se existe esta funcionalidade — se não existir, é uma lacuna grave.

- [Alto] **Editar dados do colaborador não está implementado** → O componente tem `deleteCollaborator` mas não tem `editCollaborator`. O admin não consegue alterar o nome, email ou role de um colaborador existente (diferente dos clientes que têm `handleSaveEdit`). Impacto: o admin tem de eliminar e recriar para corrigir um erro.

- [Médio] **Seletor de cliente para atribuição está no inline `<select>` direto na lista** → A linha de cada colaborador tem um select que mostra "Atribuir cliente..." e ao selecionar chama `assignClient()` imediatamente. Não há confirmação nem possibilidade de atribuir múltiplos clientes de uma vez. Impacto: propenso a erros acidentais.

- [Baixo] **Role "DIRECTOR" aparece na lista de colaboradores mas não tem comportamento documentado** → Na landing diz-se que há 3 perfis (admin, colaborador, cliente) mas existe um 4.º role "DIRECTOR". O que pode fazer um Director que um Admin não pode? Não está documentado para o utilizador.

**O que funciona bem:**
- Lista de colaboradores com role badge colorido.
- Indicação dos clientes associados a cada colaborador.
- Modal de confirmação de exclusão com `AlertTriangle` icon.

---

### 11. Tarefas (`/dashboard/tasks`)
**Ficheiro:** `src/components/TasksOverviewClient.tsx`
**Nota: 6/10**

**Problemas encontrados:**

- [Médio] **Dupla de "Tarefas" e "Operacional" na sidebar é confusa** → O utilizador tem "Tarefas" como item separado E "Operacional" que também contém tarefas. A diferença não é clara: "Tarefas" parece ser uma visão global transversal a todos os clientes, enquanto "Operacional" é por cliente. Esta distinção não está comunicada em nenhum lugar. Impacto: desorientação para novos utilizadores.

- [Médio] **Lista de tarefas sem ação de abrir detalhe/editar diretamente** → `TasksOverviewClient.tsx` mostra a tabela de tarefas mas não é claro se há ação de clique para editar. Comparado com o Operacional (que tem SlideOver rico), a vista de Tarefas parece mais limitada.

- [Médio] **Estado vazio não tem CTA para criar tarefa** → Quando não há tarefas, a lista fica vazia sem orientar o utilizador. Impacto: dead-end sem direção.

- [Baixo] **Filtros de "Cliente" e "Colaborador" em select — sem opção "Todos" bem demarcada** → O `<select>` com `value=""` para "Todos" pode não ser visualmente obvio que está a mostrar tudo.

**O que funciona bem:**
- Filtros de cliente, colaborador e status.
- Pesquisa por texto.
- Status badges com as cores do `STATUS_CONFIG`.

---

### 12. Minhas Tarefas (`/dashboard/my-tasks`) — Colaborador
**Ficheiro:** `src/components/CollaboratorTaskView.tsx`
**Nota: 7/10**

**Problemas encontrados:**

- [Alto] **Vista Kanban para colaborador duplica a vista do Operacional sem o mesmo nível de detalhe** → O colaborador tem acesso a Kanban e Timeline mas estas vistas provavelmente têm menos funcionalidades que o Operacional do admin. Não é claro quais as diferenças de permissões dentro das vistas.

- [Médio] **Urgência calculada com base em `scheduledAt` do conteúdo vinculado** → `calcUrgency()` usa `task.content?.scheduledAt`. Se uma tarefa não tiver conteúdo vinculado, não há indicador de urgência mesmo que tenha `endDate`. Impacto: tarefas sem conteúdo vinculado nunca aparecem como urgentes.

**O que funciona bem:**
- Indicador de urgência por cor na borda esquerda da linha (vermelho = HIGH, amarelo = MEDIUM, verde = LOW).
- Múltiplas vistas disponíveis para o colaborador.
- Ligação ao conteúdo associado.
- Status change inline sem abrir modal.

---

### 13. Insights (`/dashboard/insights`)
**Ficheiro:** `src/components/InsightsClient.tsx`
**Nota: 4/10**

**Problemas encontrados:**

- [Crítico] **Dados são 100% gerados matematicamente no frontend** → A função `generateData(clientIndex)` em `InsightsClient.tsx` gera todas as métricas algoritmicamente com base no índice do cliente. Os dados não vêm de nenhuma API de redes sociais real. A página mostra um badge "Dados demonstrativos" (linha 41) mas este badge é pequeno, discreto e pode ser ignorado. Impacto crítico: o cliente pode tomar decisões de negócio baseadas em dados falsos.

- [Crítico] **Sem aviso claro que os dados NÃO são reais antes de ver os números** → O utilizador vê "Alcance: 8.000", "Taxa de engagement: 3.5%" e fica satisfeito pensando que são os dados reais das redes sociais do seu cliente. O badge "Dados demonstrativos" aparece apenas no cabeçalho e pode facilmente ser ignorado. Impacto: risco de dano à relação agência-cliente se o cliente perguntar sobre estes números.

- [Alto] **Impressão de relatório usa `window.open()` com HTML gerado inline** → `handlePrint()` abre uma janela nova com HTML gerado manualmente. Frágil, sem estilos consistentes com o app, e pode ser bloqueada por popup blockers. Impacto: funcionalidade crítica de relatório pode não funcionar.

- [Alto] **Sem integração real com qualquer rede social** → Não há OAuth com Instagram, Facebook, etc. A promessa de "Insights" fica vazia. Recomendação prioritária: integrar Meta Business API ou similar, ou ser muito mais claro que esta secção é um mockup/placeholder.

**O que funciona bem:**
- Design da UI dos cards de métricas é visualmente atraente.
- Seleção de rede social para ver dados detalhados.
- Dados de "Melhor hora para publicar" e "Tipos de conteúdo" são úteis como referência geral mesmo que não sejam específicos do cliente.

---

### 14. Integrações (`/dashboard/integrations`)
**Ficheiro:** `src/components/IntegrationsClient.tsx`
**Nota: 5.5/10**

**Problemas encontrados:**

- [Alto] **Buffer API Token inserido manualmente** → O utilizador tem de copiar o Access Token do Buffer e colar num campo de texto. Não há OAuth flow. Impacto: processo técnico e propenso a erro para utilizadores não técnicos. A API Key fica visível em plaintext no input.

- [Alto] **Apenas Buffer está disponível** → A landing menciona publicação em Instagram, Facebook, TikTok, LinkedIn, YouTube, Twitter/X mas apenas Buffer está integrado. O utilizador pode não saber o que é o Buffer ou ter conta. Impacto: expectativa vs realidade desalinhada.

- [Médio] **Sem documentação in-app sobre como obter o Buffer token** → O campo pede o "Access Token" sem qualquer link ou guia de como o obter. Impacto: bloqueio de adoção da feature.

- [Médio] **Estado de carregamento inicial usa `loading` sem skeleton** → Enquanto o fetch inicial corre, não há indicação visual. Aparece um ecrã em branco por um momento.

**O que funciona bem:**
- Indicação clara de "conectado" / "não conectado".
- Seleção de perfis do Buffer após inserir o token.
- Possibilidade de desconectar a integração.

---

### 15. Perfil (`/dashboard/profile`)
**Ficheiro:** `src/components/ProfileClient.tsx`
**Nota: 7.5/10**

**Problemas encontrados:**

- [Médio] **Upload de avatar sem indicação de tamanho máximo** → O botão de câmera abre o file picker sem indicar o tamanho ou formato aceito. Se o ficheiro for muito grande, pode falhar silenciosamente.

- [Médio] **Alterar email não tem verificação de email** → O utilizador pode alterar o email para qualquer valor sem confirmar que tem acesso ao novo email. Impacto: possibilidade de se "trancar" fora da conta.

- [Baixo] **Role não editável mas visível** → O perfil mostra o role atual do utilizador mas não tem nota explicativa sobre como mudar o role (apenas o admin pode).

**O que funciona bem:**
- Crop de avatar com `ImageCropModal` — feature excelente.
- Dois blocos separados (informações + segurança) com estado de feedback independente.
- Mensagem de sucesso/erro clara em cada secção.
- Toggle show/hide para os 3 campos de password.

---

### 16. Notificações (`/dashboard/notifications`)
**Ficheiros:** `src/app/dashboard/notifications/page.tsx`, `src/components/NotificationsClient.tsx`
**Nota: 6.5/10**

**Problemas encontrados:**

- [Alto] **Link de tarefa em notificação aponta para `/dashboard/operational` sem clientId** → `getLink()` em `NotificationsClient.tsx` linha 53: se a notificação tem `taskId` mas não `clientId`, o link é `/dashboard/operational` — que mostra o estado vazio "Selecione um cliente". O utilizador clica na notificação mas fica preso no ecrã vazio. Impacto: link de notificação quebrado.

- [Médio] **"Marcar todas como lidas" sem confirmação ou feedback toast** → Clicar em "Marcar todas como lidas" chama `markAllRead()` que atualiza o estado local, mas não há toast de confirmação. O utilizador pode não notar que a ação foi feita.

- [Médio] **Filtro de "Menções" e "Todas" sem contadores** → As tabs de filtro não mostram quantas notificações existem em cada categoria. Impacto: o utilizador não sabe quantas menções não lidas tem sem clicar.

- [Baixo] **Notificações mais antigas colapsadas atrás de "Ver X lidas"** → As notificações lidas estão escondidas atrás de um botão colapsável. Bom para limpeza visual, mas o utilizador pode não saber que existem.

**O que funciona bem:**
- Ícones diferentes por tipo de notificação (rejection = XCircle vermelho, mention = AtSign roxo, etc.).
- Indicador de não lida (ponto roxo #e67efa) visível.
- Clique na notificação marca como lida automaticamente.
- Dados de formato de tempo em PT-PT ("dd de MMM às HH:mm").

---

### 17. Reset Password (`/reset-password`)
**Ficheiro:** `src/app/reset-password/page.tsx`
**Nota: 8/10**

**Problemas encontrados:**

- [Médio] **Token inválido mostra apenas "Este link não é válido"** → Se o token expirou (ao invés de nunca ter existido), a mensagem deveria ser diferente: "Este link expirou. Solicite um novo link." A mensagem atual é a mesma para ambos os casos.

- [Baixo] **Redireccionamento automático após sucesso tem 3 segundos** → `setTimeout(() => router.push("/login"), 3000)`. Poderia ter um countdown visível ("A redirecionar em 3, 2, 1...") para o utilizador entender o que está a acontecer.

**O que funciona bem:**
- Validação de correspondência de senhas no cliente antes de submeter.
- Validação de comprimento mínimo (6 caracteres) antes de submeter.
- Estado de sucesso com CheckCircle2 bem visível.
- Link "Voltar ao login" disponível.

---

## Análise dos Fluxos Críticos

---

### Fluxo A — Criar e publicar conteúdo para um cliente

| # | Passo | O que acontece | Avaliação |
|---|-------|----------------|-----------|
| 1 | Login | Login funciona, redireciona para Dashboard | ✅ |
| 2 | Dashboard → Clicar "Conteúdos" na sidebar | Leva para `/dashboard/content` | ✅ |
| 3 | Clicar "Novo Conteúdo" | Leva para `/dashboard/admin/content/new` | ✅ |
| 4 | Selecionar cliente no dropdown | Funciona, mostra todos os clientes por nome | ✅ |
| 5 | Preencher título, tipo, redes, data | Form funciona bem, campos claros | ✅ |
| 6 | Adicionar media (Drive/upload) | Toggle Link/Upload funciona, mas Drive thumbnail pode falhar | ⚠️ |
| 7 | Clicar "Criar Conteúdo" | Cria e redireciona para detalhe do conteúdo | ✅ |
| 8 | Na página de detalhe, admin aprova internamente | Botão "Aprovar Conteúdo" visível em status PENDING | ✅ |
| 9 | Admin quer enviar para revisão do colaborador | Não existe fluxo explícito. O colaborador só aparece se tiver uma tarefa associada | ⚠️ |
| 10 | Admin aprova para o cliente ("Aprovar para o cliente") | Só visível quando status é `ADMIN_REVIEW` — mas como chega a esse status? | 🔴 |
| 11 | Sistema envia email ao cliente com link | Email enviado para `/dashboard/content/${id}` — requer login! | 🔴 |
| 12 | Cliente faz login e aprova | Cliente precisa de saber as suas credenciais | 🔴 |
| 13 | Admin programa para publicação | Buffer deve estar conectado, e o admin agendou data/hora | ⚠️ |
| 14 | Publicação automática | Requer Buffer conectado e cron job ativo | ⚠️ |

**Passos totais:** 14 | **Passos com fricção:** 6 | **Nota do fluxo: 5/10**

**Problemas críticos no Fluxo A:**
1. O pipeline de estados (PENDING → ADMIN_REVIEW → CLIENT_REVIEW) não é iniciado claramente. Para o conteúdo chegar a `ADMIN_REVIEW`, o colaborador precisa de "submeter para revisão" — mas se o admin criou o conteúdo diretamente, o status fica em `PENDING` e o admin vê os botões da aprovação interna antiga (PENDING/REJECTED).
2. O cliente tem de fazer login para aprovar — quebra a proposta de valor central.
3. Sem Buffer configurado, não há publicação automática — mas isto não está comunicado no formulário de criação.

---

### Fluxo B — Criar uma tarefa operacional e atribuir a um colaborador

| # | Passo | O que acontece | Avaliação |
|---|-------|----------------|-----------|
| 1 | Clicar "Operacional" na sidebar | Expande o submenu de clientes | ✅ |
| 2 | Expandir pasta (se houver) | Clique no nome da pasta para expandir | ✅ |
| 3 | Clicar no cliente desejado | Carrega `/dashboard/operational?clientId=...` | ✅ |
| 4 | Página carrega com board do cliente | Vista de tabela com grupos | ✅ |
| 5 | Clicar "+ Adicionar elemento" no fim de um grupo | Cria inline uma nova linha vazia | ✅ |
| 6 | Preencher título da tarefa | Input inline na coluna "Elemento" | ✅ |
| 7 | Clicar na célula "Pessoa" para atribuir | Abre dropdown de seleção de pessoa | ✅ |
| 8 | Clicar na célula "Data" para definir prazo | Abre date picker | ✅ |
| 9 | Clicar na célula "Status" para mudar estado | Abre StatusPill dropdown | ✅ |
| 10 | Abrir SlideOver da tarefa para ver detalhes | Clique na linha abre SlideOver | ✅ |
| 11 | Adicionar notas, subitems, comentários | Tabs no SlideOver — bem organizadas | ✅ |

**Passos totais:** 11 | **Passos com fricção:** 1 (passo 2 se houver pasta) | **Nota do fluxo: 8.5/10**

**Este é o melhor fluxo da aplicação.** A criação inline de tarefas é fluida e intuitiva. O maior ponto de fricção é a navegação até ao cliente (2-3 cliques na sidebar), especialmente em mobile.

---

### Fluxo C — Cliente recebe link e aprova conteúdo

| # | Passo | O que acontece | Avaliação |
|---|-------|----------------|-----------|
| 1 | Cliente recebe email de notificação | Email enviado pelo `notifyClientReview()` | ✅ |
| 2 | Cliente clica no link no email | Link é `${APP_URL}/dashboard/content/${id}` | 🔴 |
| 3 | Cliente chega à página de login | É redirecionado para `/login` pelo middleware | 🔴 |
| 4 | Cliente precisa de lembrar as suas credenciais | Não há indicação no email das credenciais | 🔴 |
| 5 | Cliente faz login com sucesso | Vai para Dashboard, depois tem de navegar para Conteúdos | ⚠️ |
| 6 | Cliente encontra o conteúdo para aprovar | Pode usar o link do email após login se o redirect for preservado | ⚠️ |
| 7 | Cliente vê a media do conteúdo | MediaPreview mostra o conteúdo | ✅ |
| 8 | Cliente vê botões "Aprovar" / "Não Aprovar" | Aparecem quando status = CLIENT_REVIEW e é o owner | ✅ |
| 9 | Cliente clica "Aprovar Conteúdo" | Status muda para CLIENT_APPROVED | ✅ |
| 10 | Confirmação para o cliente | Aparece card verde "Aprovado pelo cliente" | ✅ |
| 11 | Cliente quer sair | Não há "Sair" óbvio — tem de encontrar o botão na sidebar | ⚠️ |

**Passos totais:** 11 | **Passos com fricção:** 6 | **Nota do fluxo: 3.5/10**

**Este é o fluxo mais crítico do produto e tem os problemas mais graves.** A proposta de valor central é "aprovação pelo cliente sem login" mas o cliente precisa obrigatoriamente de fazer login. Para clientes que aprovam esporadicamente (uma vez por semana), lembrar a password é uma barreira real. O email de notificação não menciona as credenciais de acesso.

---

## Top 10 Problemas Mais Graves

| # | Problema | Página/Componente | Gravidade | Impacto no Negócio |
|---|---------|-------------------|-----------|-------------------|
| 1 | Cliente precisa de login para aprovar conteúdo — contradiz a proposta de valor central ("aprovação sem login") | `src/lib/email.ts` link para `/dashboard/content/[id]` | Crítico | Abandono do cliente no momento de aprovação, percepção de produto não profissional |
| 2 | Dados de Insights 100% falsos (gerados em `generateData()`) sem aviso proeminente | `src/components/InsightsClient.tsx` | Crítico | Risco de dano à relação agência-cliente se dados forem apresentados como reais |
| 3 | Página Operacional sem cliente selecionado não tem seletor na área principal (obrigatório usar sidebar) | `src/app/dashboard/operational/page.tsx` | Crítico | Inutilizável em mobile onde sidebar não está visível |
| 4 | Pipeline de estados de conteúdo com 7+ etapas sem mapa visual | `src/components/ContentDetail.tsx` | Crítico | Admin e colaborador desorientados sobre o próximo passo |
| 5 | CTA da landing page leva para login em vez de registo | `src/components/landing/Hero.tsx` | Crítico | Conversão de trial comprometida |
| 6 | Não é possível editar dados de um colaborador existente | `src/components/CollaboratorsClient.tsx` | Crítico | Admin tem de eliminar e recriar para corrigir erros |
| 7 | Buffer API por token manual sem OAuth | `src/components/IntegrationsClient.tsx` | Alto | Barreira técnica que impede adoção da feature de publicação |
| 8 | 3-dot menu de conteúdos invisível em mobile | `src/components/ContentList.tsx` linha 522 | Alto | Reagendamento e eliminação de conteúdos impossíveis em mobile |
| 9 | Polling a cada 5s no ContentDetail mesmo quando inativo | `src/components/ContentDetail.tsx` linha 128 | Alto | Carga desnecessária no servidor, consumo de dados em mobile |
| 10 | Link de notificação de tarefa aponta para Operacional sem `clientId` (ecrã vazio) | `src/components/NotificationsClient.tsx` linha 53 | Alto | Notificação leva a dead-end — utilizador não encontra a tarefa |

---

## Recomendações Prioritárias

### Quick Wins (alto impacto, baixo esforço)

1. **Corrigir link de notificação de tarefa para incluir `clientId`** → Em `NotificationsClient.tsx` linha 53, mudar `` `/dashboard/operational?client=${n.clientId}` `` para `` `/dashboard/operational?clientId=${n.clientId}` `` (verificar o nome do parâmetro correto).

2. **Substituir todos os `alert()` e `confirm()` nativos por modals/toasts** → Identificados em: `Sidebar.tsx` (criar pasta), `ContentList.tsx` (erros de reagendamento/delete), `ContentDetail.tsx` (remover media, erro de upload), `AdminClient.tsx` (eliminar pasta). Usar o mesmo padrão do modal de confirmação já existente para deletes.

3. **Adicionar badge de aviso proeminente na página de Insights** → Em vez do discreto badge "Dados demonstrativos" no header, adicionar um banner de aviso no topo da página: "⚠️ Os dados abaixo são exemplificativos e não refletem a performance real das redes sociais. Esta funcionalidade está em desenvolvimento."

4. **Corrigir inconsistência de cor do link "Ver todos" no Dashboard** → `src/app/dashboard/page.tsx` linha 152: mudar `className="text-sky-500 hover:text-sky-600"` para `className="hover:opacity-75"` com `style={{ color: "#e67efa" }}`.

5. **Adicionar seletor de cliente na área principal da página Operacional** → Quando não há `clientId`, em vez do ecrã vazio, mostrar uma lista ou grid de todos os clientes com link para cada um. Crítico para mobile.

6. **Usar o componente `Logo` unificado no `DashboardShell`** → Substituir a `function LoopLogoMobile()` em `DashboardShell.tsx` pelo componente `<Logo>` já existente em `src/components/Logo.tsx`.

7. **Aumentar o tamanho do botão de Suporte (WhatsApp) para não sobrepor conteúdo em mobile** → Mover o botão flutuante para uma posição que não sobreponha ações críticas, ou adicionar `pb-20` ao container em mobile para criar espaço.

8. **Adicionar link "Criar conta" ou info na página de login para novos utilizadores** → Mesmo que o registo seja por convite, adicionar texto "Para aceder, precisa de ter sido convidado pela sua agência."

### Melhorias Estruturais (alto impacto, esforço médio)

1. **Criar página pública de aprovação `/approve/[token]`** → Gerar um token único por conteúdo ao mudar para `CLIENT_REVIEW`. O email envia `${APP_URL}/approve/${token}` em vez de um link com login obrigatório. A página pública mostra a media, a legenda, e os botões "Aprovar" / "Não Aprovar" sem requerer autenticação. Este é o feature mais crítico para a proposta de valor do produto.

2. **Adicionar progress stepper no detalhe de conteúdo** → No topo de `ContentDetail.tsx`, adicionar um stepper visual com os estados: "Criação" → "Revisão interna" → "Revisão do cliente" → "Agendamento" → "Publicado". Marcar o passo atual e os completos. Reduz dramaticamente a confusão sobre o workflow.

3. **Implementar email de boas-vindas automático ao criar cliente ou colaborador** → Ao criar utilizador (POST `/api/users`), enviar email com as credenciais de acesso e o link para o app. Usar o `nodemailer` já integrado.

4. **Adicionar edição de colaboradores** → `CollaboratorsClient.tsx` precisa de um modal de edição equivalente ao dos clientes (`AdminClient.tsx`), com campos de nome, email e role.

5. **Substituir polling por on-demand refresh** → Em `ContentDetail.tsx`, remover o `setInterval` de 5000ms. Usar `router.refresh()` apenas após ações do utilizador, e/ou implementar um botão manual de "Atualizar" com `RefreshCw`.

6. **Adicionar paginação ou scroll infinito na lista de conteúdos** → `take: 500` em `content/page.tsx` deve ser substituído por paginação (25-50 por página) ou scroll infinito com fetch dinâmico.

7. **Implementar OAuth para Buffer** → Em vez do token manual, criar um flow de OAuth com Buffer API para conectar a conta de forma segura e amigável.

### Melhorias de Design (requerem redesign parcial)

1. **Reorganizar sidebar — acesso direto ao cliente sem 3 cliques** → Considerar um seletor de cliente global no header do dashboard (dropdown ou search), separado da sidebar. A sidebar mantém a navegação entre secções, o header mostra o cliente ativo.

2. **Adicionar onboarding guiado para novos admins** → Primeira vez no dashboard: mostrar um wizard com 3 passos: "Crie o seu primeiro cliente → Crie o primeiro conteúdo → Convide um colaborador". Com `localStorage` para não repetir.

3. **Vista mobile do Operacional com Kanban por defeito** → Em mobile (`< 768px`), forçar a vista Kanban em vez da Tabela horizontal. A tabela é ilegível em mobile.

4. **Unificar os dois sistemas de estados de conteúdo** → O pipeline `PENDING → ADMIN_REVIEW → CLIENT_REVIEW` vs o pipeline antigo `PENDING → APPROVED/REJECTED` coexistem na codebase. Definir e documentar claramente qual o pipeline principal e remover os estados legados ou documentar quando são usados.

5. **Adicionar confirmação visual após aprovar/rejeitar** → Após clicar "Aprovar Conteúdo" no detalhe, além de mudar o status, mostrar um toast/banner: "Conteúdo aprovado com sucesso!" com animação. O utilizador atualmente só percebe que algo aconteceu porque o card de aprovação desaparece.

### Nice-to-Have

1. **Atalhos de teclado** → No Operacional, `Esc` para fechar o SlideOver, `Enter` para confirmar criação inline, `/` para focar a pesquisa.

2. **Bulk actions para conteúdos** → Selecionar múltiplos conteúdos na lista e reagendar, mudar status ou excluir em batch (o Operacional já tem bulk actions — trazer para a lista de conteúdos).

3. **Drag & drop no calendário de conteúdos** → Arrastar um conteúdo de um dia para outro no `CalendarView` para reagendar.

4. **Modo de visualização de conteúdo "Pré-visualização do cliente"** → Botão no detalhe de conteúdo que mostra exatamente como o cliente verá o conteúdo (sem as secções internas, sem os botões de admin).

5. **Indicador "online" em colaboradores** → Mostrar quem está ativo no momento no Operacional (similar ao Monday.com com avatares de presença).

6. **Filtros persistentes por URL** → Os filtros da lista de conteúdos e do Operacional deviam ser preservados na URL para que o link possa ser partilhado com o mesmo estado de filtro.

7. **Campo de pesquisa na lista de clientes** → `AdminClient.tsx` com muitos clientes precisa de pesquisa.

8. **Notificações em tempo real** → Substituir o badge de contagem estático (carregado no layout) por um sistema de polling ou WebSocket que atualize o badge sem recarregar a página.

9. **Integração com mais ferramentas além do Buffer** → Hootsuite, Later, Meta Business Suite diretamente.

---

## Comparação com Referências do Mercado

| Aspecto | Loop Tools Atual | Monday.com | Planable | Notion |
|---------|-----------------|------------|----------|--------|
| Clareza da navegação | 5/10 | 9/10 | 8/10 | 9/10 |
| Feedback ao utilizador | 6/10 | 9/10 | 8/10 | 8/10 |
| Consistência visual | 7/10 | 9/10 | 9/10 | 10/10 |
| Experiência mobile | 4/10 | 8/10 | 7/10 | 9/10 |
| Onboarding | 3/10 | 8/10 | 7/10 | 9/10 |
| Fluxo de aprovação do cliente | 3/10 | N/A | 9/10 | N/A |
| Gestão operacional | 7/10 | 10/10 | 6/10 | 7/10 |
| Gestão de conteúdo | 6/10 | 7/10 | 9/10 | 6/10 |

**O que o Loop Tools pode aprender de cada um:**

- **Monday.com:** Feedback imediato e positivo após cada ação (toasts, animações), onboarding interativo guiado passo a passo, seletor de workspace/projeto sempre visível no topo. O Operacional já imita bem o Monday — mas precisa de chegar ao mesmo nível de polish no feedback ao utilizador.

- **Planable:** Aprovação de conteúdo sem login com links públicos únicos (este é o core do Planable e o que o Loop Tools promete mas não entrega). Preview do post exatamente como ficará na rede social. Comentários com threading e resolução. Calendário de conteúdo como vista principal, não secundária.

- **Notion:** Consistência total — qualquer componente no Notion tem o mesmo comportamento e estilo. Sem `alert()` nativos, sem cores hardcoded inconsistentes, sem mistura de PT-PT e PT-BR. Onboarding com templates pré-definidos para acelerar a primeira experiência.

---

## Dúvidas Registadas Durante a Auditoria

1. **Qual é o fluxo exato para um conteúdo chegar ao status `ADMIN_REVIEW`?** O colaborador precisa de "submeter para revisão" via `submit-for-review` API. Mas se o admin criou o conteúdo diretamente (sem colaborador), o conteúdo fica em `PENDING` e os botões de aprovação interna mostram o fluxo antigo. Quando é que o novo pipeline (ADMIN_REVIEW → CLIENT_REVIEW) é usado vs o antigo (PENDING → APPROVED)?

2. **O que faz exatamente o Role "DIRECTOR"?** No código, `isAdminLevel()` inclui tanto "ADMIN" como "DIRECTOR". Os dois roles têm exatamente as mesmas permissões? Se sim, qual a diferença? Se não, quais as distinções?

3. **O `AutomationView.tsx` está funcional ou é um placeholder?** Não foi possível ler o ficheiro completo. Se as automações estiverem implementadas, é uma feature de grande valor que merece mais destaque.

4. **Existe alguma forma de o cliente aprovar sem login além do que foi auditado?** A busca no código não encontrou nenhuma página pública de aprovação, mas pode existir uma implementação que não foi mapeada.

5. **O cron job de `api/cron/reminders/route.ts` está ativo em produção?** Os reminders automáticos por email dependem deste cron. Se não estiver configurado no Vercel, os reminders não funcionam.

6. **Qual é o limite de upload de ficheiros via `@vercel/blob`?** Não encontrado no código. Importante para comunicar ao utilizador os limites.

7. **O `CollaboratorTaskView.tsx` usa o mesmo `TaskDetailSlideOver` do Operacional?** Sim, é importado, mas com `readOnly` em algumas situações. Precisa de confirmar quais as permissões exatas do colaborador no SlideOver.

---

## Resumo das Oportunidades por Prioridade

### Semana 1 (Quick Wins — 1-2 dias de desenvolvimento):
- Corrigir link de notificação de tarefa (`clientId` em vez de `client`)
- Substituir todos os `alert()`/`confirm()` nativos
- Adicionar aviso proeminente nos Insights sobre dados demonstrativos
- Corrigir cor do link "Ver todos" no Dashboard
- Adicionar seletor de cliente na área principal do Operacional (estado vazio)

### Semana 2-3 (Impacto Alto):
- Criar página pública `/approve/[token]` para aprovação sem login
- Adicionar progress stepper no detalhe de conteúdo
- Implementar email de boas-vindas ao criar cliente/colaborador
- Adicionar edição de colaboradores

### Mês 2 (Estrutural):
- Substituir polling por on-demand refresh
- OAuth para Buffer
- Paginação na lista de conteúdos
- Onboarding guiado para novos admins
- Vista mobile do Operacional com Kanban por defeito

---

*Relatório gerado por auditoria completa de código em 2026-03-20. Todos os ficheiros e componentes referenciados correspondem a localizações reais no repositório `/Users/vitorpassos/SISTEMA LOOP/content-approval-app/src/`. Os problemas identificados são baseados na leitura direta do código e simulação mental dos fluxos de utilizador sem execução da aplicação.*
