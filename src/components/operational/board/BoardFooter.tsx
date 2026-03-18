"use client";
import { STATUS_CONFIG, COLOR } from "../constants";
import type { Task } from "../types";

interface BoardFooterProps {
  tasks: Task[];
}

export function BoardFooter({ tasks }: BoardFooterProps) {
  if (tasks.length === 0) return null;

  const counts = STATUS_CONFIG.map(s => ({
    ...s,
    count: tasks.filter(t => t.status === s.value).length,
  })).filter(s => s.count > 0);

  return (
    <div className="flex items-center gap-4 px-4 py-3 rounded-xl mt-2"
      style={{ background: "#F0F1F3", fontSize: 13, fontWeight: 500 }}>
      <span style={{ color: COLOR.primaryText }}>
        {tasks.length} {tasks.length === 1 ? "elemento" : "elementos"}
      </span>
      <span style={{ color: COLOR.border }}>│</span>
      {counts.map(s => (
        <span key={s.value} className="flex items-center gap-1.5">
          <span className="rounded-full" style={{ background: s.bg, width: 10, height: 10 }} />
          <span style={{ color: COLOR.secondaryText }}>{s.count} {s.label}</span>
        </span>
      ))}
    </div>
  );
}
