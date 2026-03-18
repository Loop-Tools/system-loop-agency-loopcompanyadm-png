export const taskInclude = {
  client: { select: { id: true, name: true, email: true, avatar: true } },
  collaborator: { select: { id: true, name: true, avatar: true } },
  reviewer: { select: { id: true, name: true, avatar: true } },
  assignees: { include: { user: { select: { id: true, name: true, avatar: true } } } },
  content: { select: { id: true, title: true, status: true, scheduledAt: true } },
  group: { select: { id: true, name: true, color: true, sortOrder: true } },
  taskComments: {
    include: { user: { select: { id: true, name: true, avatar: true } } },
    orderBy: { createdAt: "asc" as const },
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
    take: 20,
  },
} as const;
