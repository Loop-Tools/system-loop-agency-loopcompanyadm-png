// Full include — used for task detail views (slide-over, single task page)
export const taskInclude = {
  client: { select: { id: true, name: true, email: true, avatar: true } },
  collaborator: { select: { id: true, name: true, avatar: true } },
  reviewers: { include: { user: { select: { id: true, name: true, avatar: true } } } },
  assignees: { include: { user: { select: { id: true, name: true, avatar: true } } } },
  content: { select: { id: true, title: true, status: true, scheduledAt: true } },
  group: { select: { id: true, name: true, color: true, sortOrder: true } },
  taskComments: {
    include: { user: { select: { id: true, name: true, avatar: true } } },
    orderBy: { createdAt: "asc" as const },
    take: 50,
  },
  subItems: {
    include: {
      assignee: { select: { id: true, name: true, avatar: true } },
      reviewer: { select: { id: true, name: true, avatar: true } },
    },
    orderBy: { sortOrder: "asc" as const },
  },
  activityLog: {
    include: { user: { select: { id: true, name: true, avatar: true } } },
    orderBy: { createdAt: "desc" as const },
    take: 10,
  },
} as const;

// Light include — used for list/board views (no comments, no activity log)
export const taskIncludeLight = {
  client: { select: { id: true, name: true, avatar: true } },
  collaborator: { select: { id: true, name: true, avatar: true } },
  reviewers: { include: { user: { select: { id: true, name: true, avatar: true } } } },
  assignees: { include: { user: { select: { id: true, name: true, avatar: true } } } },
  content: { select: { id: true, title: true, status: true } },
  group: { select: { id: true, name: true, color: true, sortOrder: true } },
  subItems: {
    select: { id: true, name: true, status: true, assigneeId: true, sortOrder: true },
    orderBy: { sortOrder: "asc" as const },
  },
  _count: { select: { taskComments: true, activityLog: true } },
} as const;
