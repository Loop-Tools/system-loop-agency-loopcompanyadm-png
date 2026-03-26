"use client";
import { MessageSquare } from "lucide-react";
import { buildBoardCols, getVisibleHeaders, COLOR } from "../constants";

interface ColumnHeadersProps {
  sortBy: string | null;
  sortDir: "asc" | "desc";
  onSort: (col: string) => void;
  hiddenCols?: Set<string>;
}

// Columns that use justify-center in TaskRow (Pessoa, Data, Revisor, Anexo, 💬)
const CENTERED_COLS = new Set(["💬", "Pessoa", "Data", "Revisor", "Anexo"]);

export function ColumnHeaders({ sortBy, sortDir, onSort, hiddenCols = new Set() }: ColumnHeadersProps) {
  const sortableColumns = ["Elemento", "Pessoa", "Data", "Status", "Revisor", "Atualizado"];
  const visibleHeaders = getVisibleHeaders(hiddenCols);

  return (
    <div className="sticky top-0 z-10 border-b select-none"
      style={{ background: COLOR.boardBg, borderColor: COLOR.border, height: 36, display: "grid", gridTemplateColumns: buildBoardCols(hiddenCols) }}>
      {visibleHeaders.map((h, i) => {
        const isSorted = sortBy === h;
        const canSort = sortableColumns.includes(h);
        const centered = CENTERED_COLS.has(h);
        return (
          <div key={i}
            onClick={() => canSort && onSort(h)}
            className={`flex items-center gap-1 px-2 truncate ${centered ? "justify-center" : ""} ${canSort ? "cursor-pointer hover:bg-slate-100 rounded" : ""}`}
            style={{ fontSize: 13, color: COLOR.secondaryText, userSelect: "none" }}>
            {h === "💬" ? <MessageSquare className="w-3.5 h-3.5" /> : h}
            {isSorted && (
              <span style={{ fontSize: 10, color: COLOR.blue }}>
                {sortDir === "asc" ? "↑" : "↓"}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
