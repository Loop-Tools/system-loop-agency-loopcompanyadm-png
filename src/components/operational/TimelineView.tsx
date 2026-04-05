"use client";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  addDays,
  startOfWeek,
  format,
  differenceInDays,
  isToday,
  parseISO,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import { FALLBACK_STATUSES, COLOR } from "./constants";
import type { Task, TaskGroup, StatusConfig } from "./types";

interface TimelineViewProps {
  tasks: Task[];
  groups: TaskGroup[];
  statuses?: StatusConfig[];
  onTaskClick: (task: Task) => void;
}

type TimeRange = "week" | "2weeks" | "month";

const CELL_WIDTH = 40; // px per day
const ROW_HEIGHT = 34;
const LABEL_WIDTH = 220;

export function TimelineView({ tasks, groups, statuses, onTaskClick }: TimelineViewProps) {
  const statusList = statuses && statuses.length > 0 ? statuses : FALLBACK_STATUSES;
  const [rangeType, setRangeType] = useState<TimeRange>("2weeks");
  const [startDate, setStartDate] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));

  const days = useMemo(() => {
    const count = rangeType === "week" ? 7 : rangeType === "2weeks" ? 14 : 31;
    return Array.from({ length: count }, (_, i) => addDays(startDate, i));
  }, [startDate, rangeType]);

  function navigate(dir: -1 | 1) {
    const step = rangeType === "week" ? 7 : rangeType === "2weeks" ? 7 : 14;
    setStartDate(d => addDays(d, dir * step));
  }

  const sortedGroups = [...groups].sort((a, b) => a.sortOrder - b.sortOrder);
  const tasksWithDates = tasks.filter(t => t.startDate || t.endDate);

  function getBarStyle(task: Task) {
    if (!task.startDate && !task.endDate) return null;
    const start = task.startDate ? parseISO(task.startDate.split("T")[0]) : parseISO(task.endDate!.split("T")[0]);
    const end = task.endDate ? parseISO(task.endDate.split("T")[0]) : start;
    const rangeStart = days[0];
    const rangeEnd = days[days.length - 1];

    if (end < rangeStart || start > rangeEnd) return null;

    const clampedStart = start < rangeStart ? rangeStart : start;
    const clampedEnd = end > rangeEnd ? rangeEnd : end;
    const left = differenceInDays(clampedStart, rangeStart) * CELL_WIDTH;
    const width = Math.max((differenceInDays(clampedEnd, clampedStart) + 1) * CELL_WIDTH - 4, CELL_WIDTH - 4);
    const status = statusList.find(s => s.value === task.status);

    return { left, width, color: status?.bg ?? "#C4C4C4" };
  }

  return (
    <div className="rounded-xl border overflow-hidden" style={{ borderColor: COLOR.border, background: COLOR.surface }}>
      {/* Timeline header controls */}
      <div className="flex items-center gap-3 px-4 py-3 border-b" style={{ borderColor: COLOR.border }}>
        <div className="flex items-center border rounded overflow-hidden" style={{ borderColor: COLOR.border }}>
          {(["week", "2weeks", "month"] as TimeRange[]).map(r => (
            <button
              key={r}
              onClick={() => setRangeType(r)}
              className="px-3 py-1.5 text-xs transition-colors"
              style={{
                background: rangeType === r ? COLOR.blue : "transparent",
                color: rangeType === r ? "white" : COLOR.secondaryText,
              }}
            >
              {r === "week" ? "Semana" : r === "2weeks" ? "2 Semanas" : "Mês"}
            </button>
          ))}
        </div>
        <button onClick={() => navigate(-1)} className="p-1.5 rounded hover:bg-slate-100">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span style={{ fontSize: 14, color: COLOR.primaryText }}>
          {format(days[0], "d MMM", { locale: ptBR })} — {format(days[days.length - 1], "d MMM yyyy", { locale: ptBR })}
        </span>
        <button onClick={() => navigate(1)} className="p-1.5 rounded hover:bg-slate-100">
          <ChevronRight className="w-4 h-4" />
        </button>
        <button
          onClick={() => setStartDate(startOfWeek(new Date(), { weekStartsOn: 1 }))}
          className="ml-auto px-3 py-1.5 text-xs rounded border"
          style={{ borderColor: COLOR.border, color: COLOR.secondaryText }}
        >
          Hoje
        </button>
      </div>

      <div style={{ overflowX: "auto" }}>
        <div style={{ minWidth: LABEL_WIDTH + days.length * CELL_WIDTH }}>
          {/* Day headers */}
          <div
            className="flex border-b sticky top-0 z-10"
            style={{ background: COLOR.boardBg, borderColor: COLOR.border }}
          >
            <div
              className="px-4 py-2 border-r"
              style={{ width: LABEL_WIDTH, flexShrink: 0, borderColor: COLOR.border }}
            />
            {days.map((day, i) => (
              <div
                key={i}
                className="flex flex-col items-center justify-center border-r flex-shrink-0"
                style={{
                  width: CELL_WIDTH,
                  height: 40,
                  borderColor: COLOR.border,
                  background: isToday(day) ? "#EBF5FF" : undefined,
                }}
              >
                <span style={{ fontSize: 10, color: COLOR.secondaryText }}>
                  {format(day, "EEE", { locale: ptBR })}
                </span>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: isToday(day) ? 700 : 400,
                    color: isToday(day) ? "white" : COLOR.primaryText,
                    background: isToday(day) ? COLOR.blue : undefined,
                    width: 20,
                    height: 20,
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {format(day, "d")}
                </span>
              </div>
            ))}
          </div>

          {/* Group rows */}
          {sortedGroups.map(group => {
            const groupTasks = tasksWithDates.filter(t => t.groupId === group.id);
            if (groupTasks.length === 0) return null;
            return (
              <div key={group.id}>
                {/* Group label */}
                <div
                  className="flex items-center border-b"
                  style={{ borderColor: COLOR.border, height: 32, background: COLOR.boardBg }}
                >
                  <div
                    className="flex items-center gap-2 px-4 border-r"
                    style={{ width: LABEL_WIDTH, flexShrink: 0, borderColor: COLOR.border }}
                  >
                    <div className="w-2 h-2 rounded-full" style={{ background: group.color }} />
                    <span style={{ fontSize: 12, fontWeight: 700, color: group.color }}>{group.name}</span>
                  </div>
                  <div style={{ width: days.length * CELL_WIDTH, position: "relative" }}>
                    {/* Today line */}
                    {days.some(d => isToday(d)) && (
                      <div
                        className="absolute top-0 bottom-0 w-px"
                        style={{
                          background: COLOR.blue,
                          left: differenceInDays(new Date(), days[0]) * CELL_WIDTH + CELL_WIDTH / 2,
                        }}
                      />
                    )}
                  </div>
                </div>

                {/* Task rows */}
                {groupTasks.map(task => {
                  const bar = getBarStyle(task);
                  return (
                    <div
                      key={task.id}
                      className="flex items-center border-b hover:bg-slate-50 transition-colors"
                      style={{ borderColor: COLOR.border, height: ROW_HEIGHT }}
                    >
                      <div
                        className="px-4 border-r truncate"
                        style={{ width: LABEL_WIDTH, flexShrink: 0, borderColor: COLOR.border }}
                      >
                        <button
                          onClick={() => onTaskClick(task)}
                          className="text-left w-full truncate hover:underline"
                          style={{ fontSize: 13, color: COLOR.primaryText }}
                        >
                          {task.title}
                        </button>
                      </div>
                      <div style={{ width: days.length * CELL_WIDTH, position: "relative", height: ROW_HEIGHT }}>
                        {/* Grid lines */}
                        {days.map((day, i) => (
                          <div
                            key={i}
                            className="absolute top-0 bottom-0 border-r"
                            style={{
                              left: i * CELL_WIDTH,
                              width: CELL_WIDTH,
                              borderColor: COLOR.border,
                              background: isToday(day) ? "#EBF5FF" : undefined,
                            }}
                          />
                        ))}
                        {/* Bar */}
                        {bar && (
                          <div
                            onClick={() => onTaskClick(task)}
                            title={task.title}
                            className="absolute rounded cursor-pointer hover:brightness-110 transition-all flex items-center px-2"
                            style={{
                              left: bar.left + 2,
                              top: "50%",
                              transform: "translateY(-50%)",
                              width: bar.width,
                              height: 24,
                              background: bar.color,
                              zIndex: 1,
                            }}
                          >
                            <span className="text-white text-xs truncate font-medium" style={{ fontSize: 11 }}>
                              {task.title}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}

          {tasksWithDates.length === 0 && (
            <div className="text-center py-12" style={{ color: COLOR.placeholder, fontSize: 14 }}>
              Nenhuma tarefa com datas definidas.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
