"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { signOut } from "next-auth/react";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard, FileText, Link2, Users, LogOut, UserCheck, X, BarChart2,
  ChevronLeft, ChevronRight, ChevronDown, Briefcase, ClipboardList, ListChecks, FolderPlus, Check,
} from "lucide-react";

interface Props {
  user: { name?: string; email?: string; role: string; avatar?: string | null };
  isOpen?: boolean;
  onClose?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

interface Client { id: string; name: string; }
interface ClientFolder { id: string; name: string; color: string; clients: Client[]; }

function LoopLogo({ collapsed }: { collapsed: boolean }) {
  if (collapsed) {
    return (
      <svg viewBox="0 0 54 22" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-6 mx-auto">
        <path
          d="M40 11 C40 5.5, 32.5 2, 27 5.5 C23 8, 21 12, 17 14.5 C13 17, 8 15.5, 8 11 C8 6.5, 13 4, 17 4 C21 4, 23 8, 27 10.5 C31 13, 36 16.5, 40 11Z"
          fill="none" stroke="#e67efa" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <div className="flex items-center gap-1">
      <span style={{ fontFamily: "Arial, sans-serif", fontWeight: 900, fontSize: 26, color: "#ffffff", letterSpacing: 3 }}>L</span>
      <svg viewBox="0 0 54 22" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-7">
        <path
          d="M40 11 C40 5.5, 32.5 2, 27 5.5 C23 8, 21 12, 17 14.5 C13 17, 8 15.5, 8 11 C8 6.5, 13 4, 17 4 C21 4, 23 8, 27 10.5 C31 13, 36 16.5, 40 11Z"
          fill="none" stroke="#e67efa" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"
        />
      </svg>
      <span style={{ fontFamily: "Arial, sans-serif", fontWeight: 900, fontSize: 26, color: "#ffffff", letterSpacing: 3 }}>P</span>
    </div>
  );
}

export default function Sidebar({ user, isOpen = false, onClose, collapsed = false, onToggleCollapse }: Props) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isAdmin = user.role === "ADMIN" || user.role === "DIRECTOR";
  const isCollaborator = user.role === "COLLABORATOR";
  const isInternal = isAdmin || isCollaborator;

  const isOnOperational = pathname.startsWith("/dashboard/operational");
  const activeClientId = searchParams.get("clientId");

  const [operationalOpen, setOperationalOpen] = useState(isOnOperational);
  const [folders, setFolders] = useState<ClientFolder[]>([]);
  const [unfiledClients, setUnfiledClients] = useState<Client[]>([]);
  const [openFolders, setOpenFolders] = useState<Set<string>>(new Set());
  const [unfiledOpen, setUnfiledOpen] = useState(true);
  const [clientsLoading, setClientsLoading] = useState(false);
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [savingFolder, setSavingFolder] = useState(false);

  const FOLDER_COLORS_SIDEBAR = ["#579BFC", "#A25DDC", "#FDAB3D", "#E2445C", "#00C875", "#0086C0"];
  const [newFolderColor, setNewFolderColor] = useState(FOLDER_COLORS_SIDEBAR[0]);

  async function handleCreateFolder() {
    if (!newFolderName.trim() || savingFolder) return;
    setSavingFolder(true);
    try {
      const res = await fetch("/api/client-folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newFolderName.trim(), color: newFolderColor }),
      });
      const data = await res.json();
      if (res.ok) {
        setFolders((prev) => [...prev, data]);
        setNewFolderName("");
        setNewFolderColor(FOLDER_COLORS_SIDEBAR[0]);
        setShowNewFolder(false);
      } else {
        alert("Erro ao criar pasta: " + (data?.error || res.status));
      }
    } catch (err: any) {
      alert("Erro ao criar pasta: " + err.message);
    } finally { setSavingFolder(false); }
  }

  useEffect(() => {
    if (isOnOperational) setOperationalOpen(true);
  }, [isOnOperational]);

  useEffect(() => {
    if (!isAdmin || !operationalOpen || folders.length > 0) return;
    setClientsLoading(true);
    Promise.all([
      fetch("/api/client-folders").then((r) => r.json()),
      fetch("/api/users?role=CLIENT").then((r) => r.json()),
    ])
      .then(([foldersData, allClients]) => {
        const folderList: ClientFolder[] = Array.isArray(foldersData) ? foldersData : [];
        setFolders(folderList);
        const filedIds = new Set(folderList.flatMap((f) => f.clients.map((c) => c.id)));
        setUnfiledClients((Array.isArray(allClients) ? allClients : []).filter((c: Client) => !filedIds.has(c.id)));
        // Auto-open folder containing the active client
        if (activeClientId) {
          const active = folderList.find((f) => f.clients.some((c) => c.id === activeClientId));
          if (active) setOpenFolders(new Set([active.id]));
        }
      })
      .catch(() => {})
      .finally(() => setClientsLoading(false));
  }, [isAdmin, operationalOpen, folders.length, activeClientId]);

  const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    ...(!isCollaborator ? [{ href: "/dashboard/content", label: "Conteúdos", icon: FileText }] : []),
    ...(!isCollaborator ? [{ href: "/dashboard/insights", label: "Insights", icon: BarChart2 }] : []),
    ...(isCollaborator
      ? [{ href: "/dashboard/my-tasks", label: "Minhas Tarefas", icon: ClipboardList }]
      : []),
    ...(isAdmin ? [{ href: "/dashboard/integrations", label: "Integrações", icon: Link2 }] : []),
    ...(isAdmin
      ? [
          { href: "/dashboard/admin", label: "Clientes", icon: Users },
          { href: "/dashboard/admin/collaborators", label: "Colaboradores", icon: UserCheck },
        ]
      : []),
  ];

  return (
    <aside
      className={cn(
        "flex flex-col flex-shrink-0 transition-all duration-300 ease-in-out",
        "fixed inset-y-0 left-0 z-50",
        isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
        "md:sticky md:top-0",
        collapsed ? "md:w-16 w-64" : "w-64"
      )}
      style={{ background: "#1a0d2c", height: "100dvh" }}
    >
      {/* Logo + toggle */}
      <div className={cn("py-5 border-b flex items-center", collapsed ? "md:justify-center px-3" : "px-6 justify-between")}
        style={{ borderColor: "rgba(255,255,255,0.08)" }}>
        <LoopLogo collapsed={collapsed} />
        <button
          onClick={onToggleCollapse}
          className="hidden md:flex p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors flex-shrink-0"
          title={collapsed ? "Expandir menu" : "Retrair menu"}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
        <button onClick={onClose} className="md:hidden p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Role badge */}
      {!collapsed && (
        <div className="px-6 pt-4 pb-1">
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
            style={{ background: "rgba(230,127,250,0.15)", color: "#e67efa", border: "1px solid rgba(230,127,250,0.3)" }}>
            {user.role === "ADMIN" ? "Admin" : user.role === "DIRECTOR" ? "Diretor" : isCollaborator ? "Colaborador" : "Cliente"}
          </span>
        </div>
      )}

      {/* Navigation */}
      <nav className={cn("flex-1 py-3 space-y-1 overflow-y-auto scrollbar-hidden", collapsed ? "px-2" : "px-4")}>
        {/* Regular nav items */}
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link key={item.href} href={item.href} onClick={onClose}
              title={collapsed ? item.label : undefined}
              className={cn(
                "flex items-center rounded-lg text-sm font-medium transition-all",
                collapsed ? "justify-center px-2 py-2.5" : "gap-3 px-3 py-2.5",
                isActive ? "font-bold" : "hover:bg-white/10"
              )}
              style={isActive ? { background: "#e67efa", color: "#1a0d2c" } : { color: "rgba(255,255,255,0.55)" }}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {!collapsed && item.label}
            </Link>
          );
        })}

        {/* Divider before Tarefas + Operacional */}
        {isAdmin && (
          <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", margin: "6px 0" }} />
        )}

        {/* Tarefas */}
        {isAdmin && (() => {
          const isActive = pathname === "/dashboard/tasks";
          return (
            <Link href="/dashboard/tasks" onClick={onClose}
              title={collapsed ? "Tarefas" : undefined}
              className={cn(
                "flex items-center rounded-lg text-sm font-medium transition-all",
                collapsed ? "justify-center px-2 py-2.5" : "gap-3 px-3 py-2.5",
                isActive ? "font-bold" : "hover:bg-white/10"
              )}
              style={isActive ? { background: "#e67efa", color: "#1a0d2c" } : { color: "rgba(255,255,255,0.55)" }}
            >
              <ListChecks className="w-4 h-4 flex-shrink-0" />
              {!collapsed && "Tarefas"}
            </Link>
          );
        })()}

        {/* Operacional — expandable, last item */}
        {isAdmin && (
          <>
            <button
              onClick={() => setOperationalOpen((v) => !v)}
              title={collapsed ? "Operacional" : undefined}
              className={cn(
                "flex items-center rounded-lg text-sm font-medium transition-all w-full",
                collapsed ? "justify-center px-2 py-2.5" : "gap-3 px-3 py-2.5",
                isOnOperational ? "font-bold" : "hover:bg-white/10"
              )}
              style={isOnOperational ? { background: "#e67efa", color: "#1a0d2c" } : { color: "rgba(255,255,255,0.55)" }}
            >
              <Briefcase className="w-4 h-4 flex-shrink-0" />
              {!collapsed && (
                <>
                  <span className="flex-1 text-left">Operacional</span>
                  <ChevronDown className={cn("w-3 h-3 transition-transform flex-shrink-0", operationalOpen && "rotate-180")} />
                </>
              )}
            </button>

            {/* Client list — only when expanded and sidebar not collapsed */}
            {!collapsed && operationalOpen && (
              <div className="ml-3 border-l pl-3 space-y-0.5" style={{ borderColor: "rgba(255,255,255,0.1)" }}>
                {clientsLoading ? (
                  <p className="text-xs px-3 py-1" style={{ color: "rgba(255,255,255,0.25)" }}>...</p>
                ) : (
                  <>
                    {/* Folders */}
                    {folders.map((folder) => {
                      const isOpen = openFolders.has(folder.id);
                      return (
                        <div key={folder.id}>
                          <button
                            onClick={() => setOpenFolders((prev) => {
                              const next = new Set(prev);
                              isOpen ? next.delete(folder.id) : next.add(folder.id);
                              return next;
                            })}
                            className="w-full flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-all hover:bg-white/10"
                            style={{ color: "rgba(255,255,255,0.6)" }}
                          >
                            <span className="w-2 h-2 rounded-sm flex-shrink-0" style={{ background: folder.color }} />
                            <span className="flex-1 text-left truncate">{folder.name}</span>
                            <ChevronDown className={cn("w-3 h-3 flex-shrink-0 transition-transform", isOpen && "rotate-180")} />
                          </button>
                          {isOpen && folder.clients.map((client) => {
                            const isActive = activeClientId === client.id;
                            return (
                              <Link
                                key={client.id}
                                href={`/dashboard/operational?clientId=${client.id}`}
                                onClick={onClose}
                                className="block truncate rounded-lg pl-6 pr-3 py-1.5 text-xs transition-all hover:bg-white/10"
                                style={isActive
                                  ? { background: "rgba(230,127,250,0.2)", color: "#e67efa", fontWeight: 600 }
                                  : { color: "rgba(255,255,255,0.4)" }}
                              >
                                {client.name}
                              </Link>
                            );
                          })}
                        </div>
                      );
                    })}
                    {/* Unfiled clients */}
                    {unfiledClients.length > 0 && (
                      <>
                        {folders.length > 0 && (
                          <button
                            onClick={() => setUnfiledOpen(v => !v)}
                            className="w-full flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-all hover:bg-white/10 mt-0.5"
                            style={{ color: "rgba(255,255,255,0.45)" }}
                          >
                            <span className="flex-1 text-left">Sem pasta</span>
                            <ChevronDown className={cn("w-3 h-3 flex-shrink-0 transition-transform", unfiledOpen && "rotate-180")} />
                          </button>
                        )}
                        {unfiledOpen && unfiledClients.map((client) => {
                          const isActive = activeClientId === client.id;
                          return (
                            <Link
                              key={client.id}
                              href={`/dashboard/operational?clientId=${client.id}`}
                              onClick={onClose}
                              className="block truncate rounded-lg px-3 py-1.5 text-xs transition-all hover:bg-white/10"
                              style={isActive
                                ? { background: "rgba(230,127,250,0.2)", color: "#e67efa", fontWeight: 600 }
                                : { color: "rgba(255,255,255,0.45)" }}
                            >
                              {client.name}
                            </Link>
                          );
                        })}
                      </>
                    )}

                    {/* New folder inline */}
                    {showNewFolder ? (
                      <div className="px-1 py-1.5 space-y-1.5">
                        <input
                          autoFocus
                          value={newFolderName}
                          onChange={(e) => setNewFolderName(e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter") handleCreateFolder(); if (e.key === "Escape") { setShowNewFolder(false); setNewFolderName(""); } }}
                          placeholder="Nome da pasta..."
                          className="w-full rounded px-2 py-1 text-xs focus:outline-none"
                          style={{ background: "rgba(255,255,255,0.1)", color: "white", border: "1px solid rgba(255,255,255,0.2)" }}
                        />
                        <div className="flex items-center gap-1.5">
                          {FOLDER_COLORS_SIDEBAR.map((c) => (
                            <button key={c} type="button" onClick={() => setNewFolderColor(c)}
                              className="w-3.5 h-3.5 rounded-full border transition-transform hover:scale-110 flex-shrink-0"
                              style={{ background: c, borderColor: newFolderColor === c ? "white" : "transparent" }}
                            />
                          ))}
                          <div className="flex-1" />
                          <button onClick={handleCreateFolder} disabled={savingFolder || !newFolderName.trim()}
                            className="p-0.5 rounded disabled:opacity-40"
                            style={{ color: "#00C875" }}>
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => { setShowNewFolder(false); setNewFolderName(""); }}
                            className="p-0.5 rounded" style={{ color: "rgba(255,255,255,0.4)" }}>
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setShowNewFolder(true)}
                        className="w-full flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-all hover:bg-white/10 mt-0.5"
                        style={{ color: "rgba(255,255,255,0.35)" }}
                      >
                        <FolderPlus className="w-3 h-3 flex-shrink-0" />
                        Nova pasta
                      </button>
                    )}
                  </>
                )}
              </div>
            )}
          </>
        )}
      </nav>

      {/* User */}
      <div className={cn("py-4", collapsed ? "px-2" : "px-4")} style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }}>
        {!collapsed && (
          <Link href="/dashboard/profile" onClick={onClose}
            className="flex items-center gap-3 mb-3 rounded-lg p-1.5 -mx-1.5 transition-colors hover:bg-white/10 cursor-pointer">
            {user.avatar ? (
              <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-full object-cover flex-shrink-0 border-2"
                style={{ borderColor: "#e67efa" }} />
            ) : (
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
                style={{ background: "#e67efa", color: "#1a0d2c" }}>
                {user.name?.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium truncate">{user.name}</p>
              <p className="text-xs truncate" style={{ color: "rgba(255,255,255,0.35)" }}>{user.email}</p>
            </div>
          </Link>
        )}
        {collapsed && (
          <Link href="/dashboard/profile" onClick={onClose}
            className="flex justify-center mb-2 p-1 rounded-lg hover:bg-white/10 transition-colors" title="Meu perfil">
            {user.avatar ? (
              <img src={user.avatar} alt={user.name} className="w-7 h-7 rounded-full object-cover border-2"
                style={{ borderColor: "#e67efa" }} />
            ) : (
              <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
                style={{ background: "#e67efa", color: "#1a0d2c" }}>
                {user.name?.charAt(0).toUpperCase()}
              </div>
            )}
          </Link>
        )}
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          title={collapsed ? "Sair" : undefined}
          className={cn(
            "flex items-center text-sm w-full rounded-lg transition-colors hover:bg-white/10",
            collapsed ? "justify-center p-2" : "gap-2 px-3 py-2"
          )}
          style={{ color: "rgba(255,255,255,0.4)" }}
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          {!collapsed && "Sair"}
        </button>
      </div>
    </aside>
  );
}
