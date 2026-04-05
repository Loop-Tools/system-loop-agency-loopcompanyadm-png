export interface Person {
  id: string;
  name: string;
  avatar?: string | null;
  role?: string;
}

export interface TaskGroup {
  id: string;
  clientId: string;
  name: string;
  color: string;
  sortOrder: number;
}

export interface TaskComment {
  id: string;
  text: string;
  createdAt: string;
  attachmentUrl?: string | null;
  attachmentType?: string | null;
  user: Person;
}

export interface SubItem {
  id: string;
  taskId: string;
  name: string;
  status: string;
  dueDate: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  assignee: Person | null;
  reviewer: Person | null;
}

export interface ActivityLogEntry {
  id: string;
  taskId: string;
  action: string;
  details: string;
  createdAt: string;
  user: Person;
}

export interface Task {
  id: string;
  groupId: string | null;
  clientId: string;
  collaboratorId: string | null;
  reviewerId: string | null;
  contentId: string | null;
  title: string;
  type: string;
  status: string;
  sortOrder: number;
  startDate: string | null;
  endDate: string | null;
  notes: string | null;
  address: string | null;
  videoCount: number | null;
  briefFile: string | null;
  contentFile: string | null;
  contentUrl: string | null;
  createdAt: string;
  updatedAt: string;
  client: Person;
  collaborator: Person | null;
  reviewer: Person | null;
  assignees: { id: string; user: Person }[];
  content: { id: string; title: string; status: string; scheduledAt: string | null } | null;
  group: TaskGroup | null;
  taskComments: TaskComment[];
  subItems: SubItem[];
  activityLog: ActivityLogEntry[];
}

export interface BoardFilters {
  search: string;
  assigneeIds: string[];
  statusValues: string[];
  reviewerIds: string[];
  dateFrom: string | null;
  dateTo: string | null;
}

export interface StatusConfig {
  id: string;
  value: string;
  label: string;
  bg: string;
  text: string;
  sortOrder: number;
}

export type BoardView = "board" | "kanban" | "timeline" | "calendar" | "automations";
export type GroupByOption = "default" | "status" | "person" | "reviewer" | "date";
