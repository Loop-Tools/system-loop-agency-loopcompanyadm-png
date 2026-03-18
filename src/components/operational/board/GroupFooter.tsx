"use client";
import { STATUS_CONFIG, COLOR } from "../constants";
import type { Task } from "../types";

interface GroupFooterProps {
  tasks: Task[];
}

export function GroupFooter({ tasks }: GroupFooterProps) {
  if (tasks.length === 0) return null;

  const counts = STATUS_CONFIG.map(s => ({
    ...s,
    count: tasks.filter(t => t.status === s.value).length,
  })).filter(s => s.count > 0);

  return (
    <div className="flex items-center gap-3 px-4 py-2" style={{ background: COLOR.subtleBg, borderTop: `1px solid ${COLOR.border}`, fontSize: 12 }}>
      <span style={{ color: COLOR.secondaryText }}>
        {tasks.length} {tasks.length === 1 ? "elemento" : "elementos"}
      </span>
      {counts.map(s => (
        <span key={s.value} className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full" style={{ background: s.bg }} />
          <span style={{ color: COLOR.secondaryText }}>{s.count} {s.label}</span>
        </span>
      ))}
    </div>
  );
}
