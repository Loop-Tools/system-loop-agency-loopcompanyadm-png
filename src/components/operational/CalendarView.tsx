"use client";
import { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isToday,
  isSameDay,
  format,
  addMonths,
  subMonths,
  parseISO,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import { FALLBACK_STATUSES, COLOR } from "./constants";
import type { Task, StatusConfig } from "./types";

interface CalendarViewProps {
  tasks: Task[];
  statuses?: StatusConfig[];
  onTaskClick: (task: Task) => void;
}

const DAY_HEADERS = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];

interface DayCellProps {
  day: Date;
  tasks: Task[];
  isCurrentMonth: boolean;
  onTaskClick: (task: Task) => void;
  statuses: StatusConfig[];
}

function DayCell({ day, tasks, isCurrentMonth, onTaskClick, statuses }: DayCellProps) {
  const [showAll, setShowAll] = useState(false);
  const today = isToday(day);
  const visible = showAll ? tasks : tasks.slice(0, 3);
  const extra = tasks.length - 3;

  return (
    <div
      className="border-r border-b p-1.5"
      style={{
        borderColor: COLOR.border,
        background: today ? "#F0F9FF" : !isCurrentMonth ? "#FAFBFC" : "white",
        minHeight: 80,
      }}
    >
      <div className="flex justify-end mb-1">
        <span
          className="w-6 h-6 flex items-center justify-center rounded-full"
          style={{
            fontSize: 13,
            fontWeight: today ? 700 : 400,
            background: today ? COLOR.blue : "transparent",
            color: today ? "white" : isCurrentMonth ? COLOR.primaryText : COLOR.placeholder,
          }}
        >
          {format(day, "d")}
        </span>
      </div>
      <div className="space-y-0.5">
        {visible.map(task => {
          const status = statuses.find(s => s.value === task.status);
          return (
            <button
              key={task.id}
              onClick={() => onTaskClick(task)}
              className="w-full text-left rounded px-1.5 py-0.5 truncate transition-colors hover:brightness-95"
              style={{ background: status?.bg ?? COLOR.border, fontSize: 11, color: "white", fontWeight: 500 }}
            >
              {task.title}
            </button>
          );
        })}
        {!showAll && extra > 0 && (
          <button
            onClick={() => setShowAll(true)}
            className="text-xs w-full text-left px-1"
            style={{ color: COLOR.blue }}
          >
            +{extra} mais
          </button>
        )}
      </div>
    </div>
  );
}

export function CalendarView({ tasks, statuses, onTaskClick }: CalendarViewProps) {
  const statusList = statuses && statuses.length > 0 ? statuses : FALLBACK_STATUSES;
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const days = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const calStart = startOfWeek(monthStart, { weekStartsOn: 1 });
    const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
    return eachDayOfInterval({ start: calStart, end: calEnd });
  }, [currentMonth]);

  function getTasksForDay(day: Date) {
    return tasks.filter(t => {
      if (!t.endDate) return false;
      try { return isSameDay(parseISO(t.endDate.split("T")[0]), day); } catch { return false; }
    });
  }

  return (
    <div className="rounded-xl border overflow-hidden" style={{ borderColor: COLOR.border, background: COLOR.surface }}>
      {/* Month navigation */}
      <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: COLOR.border }}>
        <button
          onClick={() => setCurrentMonth(m => subMonths(m, 1))}
          className="p-1.5 rounded hover:bg-slate-100"
        >
          <ChevronLeft className="w-4 h-4" style={{ color: COLOR.secondaryText }} />
        </button>
        <h2 className="font-semibold capitalize" style={{ fontSize: 15, color: COLOR.primaryText }}>
          {format(currentMonth, "MMMM yyyy", { locale: ptBR })}
        </h2>
        <button
          onClick={() => setCurrentMonth(m => addMonths(m, 1))}
          className="p-1.5 rounded hover:bg-slate-100"
        >
          <ChevronRight className="w-4 h-4" style={{ color: COLOR.secondaryText }} />
        </button>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 border-b" style={{ borderColor: COLOR.border }}>
        {DAY_HEADERS.map(h => (
          <div key={h} className="py-2 text-center" style={{ fontSize: 12, color: COLOR.secondaryText }}>
            {h}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7" style={{ gridAutoRows: "minmax(80px, auto)" }}>
        {days.map((day, i) => {
          const dayTasks = getTasksForDay(day);
          const isCurrentMonth = isSameMonth(day, currentMonth);
          return (
            <DayCell
              key={i}
              day={day}
              tasks={dayTasks}
              isCurrentMonth={isCurrentMonth}
              onTaskClick={onTaskClick}
              statuses={statusList}
            />
          );
        })}
      </div>
    </div>
  );
}
