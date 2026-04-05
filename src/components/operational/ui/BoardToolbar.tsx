"use client";
import { useState } from "react";
import { Search, SlidersHorizontal, LayoutGrid, List, Calendar, GitBranch, X, Zap, Sparkles } from "lucide-react";
import { FALLBACK_STATUSES, COLOR } from "../constants";
import { Avatar } from "./Avatar";
import type { Person, BoardView, BoardFilters, StatusConfig } from "../types";

interface BoardToolbarProps {
  activeView: BoardView;
  onViewChange: (v: BoardView) => void;
  filters: BoardFilters;
  onFiltersChange: (f: BoardFilters) => void;
  internalUsers: Person[];
  statuses?: StatusConfig[];
  onAgentOpen?: () => void;
}

export function BoardToolbar({ activeView, onViewChange, filters, onFiltersChange, internalUsers, statuses, onAgentOpen }: BoardToolbarProps) {
  const statusList = statuses && statuses.length > 0 ? statuses : FALLBACK_STATUSES;
  const [filterOpen, setFilterOpen] = useState(false);

  const hasActiveFilters = filters.search || filters.assigneeIds.length > 0 || filters.statusValues.length > 0 || filters.reviewerIds.length > 0;

  const views: { id: BoardView; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "board", label: "Tabela", Icon: List },
    { id: "kanban", label: "Kanban", Icon: LayoutGrid },
    { id: "timeline", label: "Timeline", Icon: GitBranch },
    { id: "calendar", label: "Calendário", Icon: Calendar },
    { id: "automations", label: "Automações", Icon: Zap },
  ];

  return (
    <div>
      {/* Main toolbar */}
      <div className="flex items-center gap-2 px-4 py-2 border-b" style={{ background: COLOR.surface, borderColor: COLOR.border, height: 44 }}>
        {/* Search */}
        <div className="flex items-center gap-2 rounded px-2 py-1 border flex-1 max-w-xs" style={{ borderColor: COLOR.border }}>
          <Search className="w-3.5 h-3.5 flex-shrink-0" style={{ color: COLOR.secondaryText }} />
          <input
            value={filters.search}
            onChange={e => onFiltersChange({ ...filters, search: e.target.value })}
            placeholder="Pesquisar..."
            className="bg-transparent focus:outline-none flex-1 text-sm"
            style={{ color: COLOR.primaryText, fontSize: 13 }}
          />
          {filters.search && (
            <button onClick={() => onFiltersChange({ ...filters, search: "" })}>
              <X className="w-3 h-3" style={{ color: COLOR.secondaryText }} />
            </button>
          )}
        </div>

        {/* Filter button */}
        <button
          onClick={() => setFilterOpen(v => !v)}
          className="relative flex items-center gap-1.5 px-3 py-1.5 rounded border transition-colors"
          style={{ borderColor: filterOpen ? COLOR.blue : COLOR.border, color: filterOpen ? COLOR.blue : COLOR.secondaryText, fontSize: 13 }}>
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Filtrar</span>
          {hasActiveFilters && (
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full" style={{ background: COLOR.blue }} />
          )}
        </button>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Agent button */}
        {onAgentOpen && (
          <button
            onClick={onAgentOpen}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all hover:opacity-90"
            style={{ background: "#e67efa", color: "#1a0d2c" }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Loop IA</span>
          </button>
        )}

        {/* View toggle */}
        <div className="flex items-center border rounded overflow-hidden" style={{ borderColor: COLOR.border }}>
          {views.map(v => (
            <button key={v.id}
              onClick={() => onViewChange(v.id)}
              title={v.label}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs transition-colors"
              style={{
                background: activeView === v.id ? COLOR.blue : "transparent",
                color: activeView === v.id ? "#FFFFFF" : COLOR.secondaryText,
                fontSize: 12,
                borderRight: v.id !== "automations" ? `1px solid ${COLOR.border}` : undefined,
              }}>
              <v.Icon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{v.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Filter panel */}
      {filterOpen && (
        <div className="px-4 py-3 border-b flex flex-wrap gap-4" style={{ background: "#F9FAFC", borderColor: COLOR.border }}>
          {/* Status filter */}
          <div>
            <p className="text-xs font-semibold mb-1.5" style={{ color: COLOR.secondaryText }}>Status</p>
            <div className="flex flex-wrap gap-1">
              {statusList.map(s => (
                <button key={s.value}
                  onClick={() => {
                    const isActive = filters.statusValues.includes(s.value);
                    onFiltersChange({
                      ...filters,
                      statusValues: isActive
                        ? filters.statusValues.filter(v => v !== s.value)
                        : [...filters.statusValues, s.value],
                    });
                  }}
                  className="flex items-center gap-1 px-2 py-1 rounded border text-xs transition-all"
                  style={{
                    borderColor: filters.statusValues.includes(s.value) ? s.bg : COLOR.border,
                    background: filters.statusValues.includes(s.value) ? s.bg : "white",
                    color: filters.statusValues.includes(s.value) ? "white" : COLOR.primaryText,
                  }}>
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Pessoa filter */}
          <div>
            <p className="text-xs font-semibold mb-1.5" style={{ color: COLOR.secondaryText }}>Pessoa</p>
            <div className="flex flex-wrap gap-1">
              {internalUsers.map(u => (
                <button key={u.id}
                  onClick={() => {
                    const isActive = filters.assigneeIds.includes(u.id);
                    onFiltersChange({
                      ...filters,
                      assigneeIds: isActive
                        ? filters.assigneeIds.filter(id => id !== u.id)
                        : [...filters.assigneeIds, u.id],
                    });
                  }}
                  className="flex items-center gap-1.5 px-2 py-1 rounded border text-xs transition-all"
                  style={{
                    borderColor: filters.assigneeIds.includes(u.id) ? COLOR.blue : COLOR.border,
                    background: filters.assigneeIds.includes(u.id) ? COLOR.rowSelected : "white",
                    color: COLOR.primaryText,
                  }}>
                  <Avatar name={u.name} avatar={u.avatar} size={16} />
                  {u.name}
                </button>
              ))}
            </div>
          </div>

          {/* Clear */}
          {hasActiveFilters && (
            <div className="flex items-end">
              <button
                onClick={() => onFiltersChange({ search: "", assigneeIds: [], statusValues: [], reviewerIds: [], dateFrom: null, dateTo: null })}
                className="text-xs underline"
                style={{ color: COLOR.danger }}>
                Limpar filtros
              </button>
            </div>
          )}
        </div>
      )}

      {/* Active filter chips */}
      {hasActiveFilters && !filterOpen && (
        <div className="flex flex-wrap gap-2 px-4 py-2 border-b" style={{ borderColor: COLOR.border }}>
          {filters.search && (
            <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border"
              style={{ borderColor: COLOR.blue, color: COLOR.blue, background: COLOR.rowSelected }}>
              Pesquisa: &quot;{filters.search}&quot;
              <button onClick={() => onFiltersChange({ ...filters, search: "" })}><X className="w-3 h-3" /></button>
            </span>
          )}
          {filters.statusValues.map(v => {
            const s = statusList.find(x => x.value === v);
            return s ? (
              <span key={v} className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs"
                style={{ background: s.bg, color: "white" }}>
                {s.label}
                <button onClick={() => onFiltersChange({ ...filters, statusValues: filters.statusValues.filter(x => x !== v) })}>
                  <X className="w-3 h-3" />
                </button>
              </span>
            ) : null;
          })}
          {filters.assigneeIds.map(id => {
            const u = internalUsers.find(x => x.id === id);
            return u ? (
              <span key={id} className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border"
                style={{ borderColor: COLOR.blue, color: COLOR.blue, background: COLOR.rowSelected }}>
                Pessoa: {u.name}
                <button onClick={() => onFiltersChange({ ...filters, assigneeIds: filters.assigneeIds.filter(x => x !== id) })}>
                  <X className="w-3 h-3" />
                </button>
              </span>
            ) : null;
          })}
        </div>
      )}
    </div>
  );
}
