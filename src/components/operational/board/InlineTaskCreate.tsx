"use client";
import { useState } from "react";
import { Plus, Paperclip } from "lucide-react";
import { PersonCell } from "../ui/PersonCell";
import { DateBadge } from "../ui/DateBadge";
import { StatusPill } from "../ui/StatusPill";
import { buildBoardCols, COLOR } from "../constants";
import type { Person, Task } from "../types";

interface InlineTaskCreateProps {
  groupId: string;
  clientId: string;
  internalUsers: Person[];
  onCreate: (task: Task) => void;
  hiddenCols?: Set<string>;
}

export function InlineTaskCreate({ groupId, clientId, internalUsers, onCreate, hiddenCols = new Set() }: InlineTaskCreateProps) {
  const [active, setActive] = useState(false);
  const [name, setName] = useState("");
  const [status, setStatus] = useState("PENDING");
  const [collaboratorId, setCollaboratorId] = useState<string | null>(null);
  const [reviewerId, setReviewerId] = useState<string | null>(null);
  const [endDate, setEndDate] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!name.trim() || saving) return;
    setSaving(true);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId, groupId,
          title: name.trim(),
          status,
          collaboratorId,
          reviewerId,
          endDate,
        }),
      });
      if (res.ok) {
        onCreate(await res.json());
        setName("");
        setStatus("PENDING");
        setCollaboratorId(null);
        setReviewerId(null);
        setEndDate(null);
      }
    } finally { setSaving(false); }
  }

  function cancel() {
    setActive(false);
    setName("");
    setStatus("PENDING");
    setCollaboratorId(null);
    setReviewerId(null);
    setEndDate(null);
  }

  if (!active) {
    return (
      <div
        onClick={() => setActive(true)}
        className="flex items-center gap-2 px-3 py-2 cursor-pointer transition-colors border-t"
        style={{ borderColor: COLOR.border, borderTopStyle: "dashed", borderTopWidth: 1 }}>
        <Plus className="w-4 h-4 flex-shrink-0" style={{ color: COLOR.secondaryText }} />
        <span style={{ fontSize: 14, color: COLOR.secondaryText }}>Adicionar elemento</span>
      </div>
    );
  }

  return (
    <div
      style={{
        borderTop: `1px solid ${COLOR.border}`,
        display: "grid",
        gridTemplateColumns: buildBoardCols(hiddenCols),
        height: 36,
        alignItems: "center",
        background: "#F0F6FF",
        position: "relative",
        zIndex: 20,
      }}>
      {/* Checkbox/icon col */}
      <div className="flex items-center justify-center px-1">
        <Plus className="w-4 h-4" style={{ color: COLOR.blue }} />
      </div>

      {/* Elemento (name input) */}
      <div className="px-2 border-r" style={{ borderColor: COLOR.border }}>
        <input
          autoFocus
          value={name}
          onChange={e => setName(e.target.value)}
          onKeyDown={e => {
            if (e.key === "Enter") submit();
            if (e.key === "Escape") cancel();
          }}
          placeholder="Nome do elemento..."
          disabled={saving}
          className="w-full focus:outline-none bg-transparent"
          style={{ fontSize: 14, color: COLOR.primaryText }}
        />
      </div>

      {/* Comentários — empty placeholder */}
      {!hiddenCols.has("comments") && <div />}

      {/* Pessoa */}
      {!hiddenCols.has("person") && (
      <div className="flex items-center justify-center px-1 border-r" style={{ borderColor: COLOR.border }}>
        <PersonCell
          value={internalUsers.find(u => u.id === collaboratorId) ?? null}
          options={internalUsers}
          onChange={id => setCollaboratorId(id)}
          size={26}
        />
      </div>
      )}

      {/* Data */}
      {!hiddenCols.has("date") && (
      <div className="flex items-center justify-center px-1 border-r" style={{ borderColor: COLOR.border }}>
        <DateBadge value={endDate} onChange={setEndDate} minDate={new Date().toISOString().split("T")[0]} />
      </div>
      )}

      {/* Status */}
      {!hiddenCols.has("status") && (
      <div className="px-2 border-r" style={{ borderColor: COLOR.border }}>
        <StatusPill status={status} onChange={setStatus} />
      </div>
      )}

      {/* Revisor */}
      {!hiddenCols.has("reviewer") && (
      <div className="flex items-center justify-center px-1 border-r" style={{ borderColor: COLOR.border }}>
        <PersonCell
          value={internalUsers.find(u => u.id === reviewerId) ?? null}
          options={internalUsers}
          onChange={id => setReviewerId(id)}
          placeholder="Revisor"
          size={26}
        />
      </div>
      )}

      {/* Conteúdo — placeholder */}
      {!hiddenCols.has("content") && (
      <div className="flex items-center justify-center px-1 border-r" style={{ borderColor: COLOR.border }}>
        <span style={{ fontSize: 12, color: COLOR.placeholder }}>+ Criar</span>
      </div>
      )}

      {/* Anexo — placeholder */}
      {!hiddenCols.has("attachment") && (
      <div className="flex items-center justify-center px-1 border-r" style={{ borderColor: COLOR.border }}>
        <Paperclip className="w-3.5 h-3.5" style={{ color: COLOR.placeholder }} />
      </div>
      )}

      {/* Submit button (in updated column) */}
      {!hiddenCols.has("updated") && (
      <div className="px-2 flex items-center gap-1.5">
        <button
          onClick={submit}
          disabled={!name.trim() || saving}
          className="px-2.5 py-1 rounded-lg text-white text-xs font-semibold disabled:opacity-40 transition-opacity"
          style={{ background: COLOR.blue, fontSize: 12 }}
        >
          {saving ? "..." : "Criar"}
        </button>
        <button
          onClick={cancel}
          className="px-2 py-1 rounded-lg text-xs"
          style={{ color: COLOR.secondaryText, fontSize: 12 }}
        >
          Esc
        </button>
      </div>
      )}
    </div>
  );
}
