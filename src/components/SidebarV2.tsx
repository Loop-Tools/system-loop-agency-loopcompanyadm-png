"use client";
import Link from "next/link";
import Logo from "@/components/Logo";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { signOut } from "next-auth/react";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard, FileText, Users, LogOut, UserCheck, X, BarChart2,
  ChevronLeft, ChevronRight, ChevronDown, Briefcase, ClipboardList, FolderPlus, Check, Loader2,
  Target, TrendingUp, Handshake, Settings, Settings2, PenSquare, Calculator, ListChecks, Share2, Link2,
  HardDrive,
} from "lucide-react";
import { showToast } from "@/lib/toast";
import LoopSpinner from "@/components/LoopSpinner";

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
  if (collapsed) return <Logo className="h-7 w-auto mx-auto" />;
  return <Logo className="h-8 w-auto" />;
}

export default function SidebarV2({ user, isOpen = false, onClose, collapsed = false, onToggleCollapse }: Props) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const navRef = useRef<HTMLElement>(null);

  // Persist nav scroll position across navigations
  // Save on every scroll event so we always have the latest position
  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    function onScroll() {
      sessionStorage.setItem("loop-sidebar-scroll", String(el!.scrollTop));
    }
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  // Restore scroll position after render (use layoutEffect-like timing)
  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const saved = sessionStorage.getItem("loop-sidebar-scroll");
    if (saved) {
      // Use requestAnimationFrame to ensure DOM has updated
      requestAnimationFrame(() => { el.scrollTop = parseInt(saved, 10); });
    }
  }, [pathname, searchParams]);
  const isAdmin = user.role === "ADMIN" || user.role === "DIRECTOR";
  const isCollaborator = user.role === "COLLABORATOR";
  const isComercial = user.role === "COMERCIAL";
  const isInternal = isAdmin || isCollaborator || isComercial;
  const hasCrm = isAdmin || isComercial;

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
        showToast("Erro ao criar pasta: " + (data?.error || res.status), "error");
      }
    } catch (err: any) {
      showToast("Erro ao criar pasta: " + err.message, "error");
    } finally { setSavingFolder(false); }
  }

  useEffect(() => {
    if (isOnOperational) setOperationalOpen(true);
  }, [isOnOperational]);

  useEffect(() => {
    if (!isAdmin || !operationalOpen) return;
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
      })
      .catch(() => {})
      .finally(() => {
        setClientsLoading(false);
      });
  }, [isAdmin, operationalOpen]);

  useEffect(() => {
    if (!activeClientId || folders.length === 0) return;
    const active = folders.find(f =>
      f.clients.some(c => c.id === activeClientId)
    );
    if (active) setOpenFolders(new Set([active.id]));
  }, [activeClientId, folders]);

  // Restore scroll after client list is rendered in the DOM
  useEffect(() => {
    if (clientsLoading) return;
    if (folders.length === 0 && unfiledClients.length === 0) return;
    const saved = sessionStorage.getItem("loop-sidebar-scroll");
    if (!saved || !navRef.current) return;
    // double rAF ensures React has committed the DOM
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (navRef.current) {
          navRef.current.scrollTop = parseInt(saved, 10);
        }
      });
    });
  }, [clientsLoading, folders, unfiledClients]);

  const ROLE_LABEL: Record<string, string> = {
    ADMIN: "Admin", DIRECTOR: "Diretor", COLLABORATOR: "Colaborador", COMERCIAL: "Comercial", CLIENT: "Cliente",
  };

  // ─── Nav item renderer ─────────────────────────────────────────────────────
  function NavItem({ href, label, icon: Icon, badge }: { href: string; label: string; icon: React.ComponentType<any>; badge?: string }) {
    const isActive = pathname === href;
    return (
      <Link
        href={href}
        onClick={onClose}
        title={collapsed ? label : undefined}
        className={cn(
          "flex items-center rounded-lg text-sm transition-all duration-150",
          collapsed ? "justify-center p-2.5" : "gap-3 px-3 py-2.5",
          isActive
            ? "font-semibold"
            : "font-normal hover:bg-white/[0.06] active:bg-white/10"
        )}
        style={
          isActive
            ? { background: "rgba(230,127,250,0.15)", color: "#fff", borderLeft: "3px solid #e67efa", paddingLeft: collapsed ? undefined : "calc(0.75rem - 3px)" }
            : { color: "rgba(255,255,255,0.5)" }
        }
      >
        <Icon className="w-[18px] h-[18px] flex-shrink-0" strokeWidth={isActive ? 2 : 1.5} />
        {!collapsed && (
          <span className="flex-1">{label}</span>
        )}
        {!collapsed && badge && (
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full" style={{ background: "rgba(230,127,250,0.2)", color: "#e67efa" }}>
            {badge}
          </span>
        )}
      </Link>
    );
  }

  // ─── Collapsible section state (persisted in localStorage) ──────────────────
  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() => {
    if (typeof window === "undefined") return {};
    try {
      return JSON.parse(localStorage.getItem("loop-sidebar-sections") || "{}");
    } catch { return {}; }
  });

  function toggleSection(key: string) {
    setOpenSections(prev => {
      const next = { ...prev, [key]: !prev[key] };
      localStorage.setItem("loop-sidebar-sections", JSON.stringify(next));
      return next;
    });
  }

  function isSectionOpen(key: string) {
    return openSections[key] !== false; // open by default
  }

  // ─── Section header (collapsible) ──────────────────────────────────────────
  function SectionLabel({ label, sectionKey, icon: Icon }: { label: string; sectionKey?: string; icon?: React.ComponentType<any> }) {
    if (collapsed) return <div className="my-2" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }} />;
    if (!sectionKey) {
      return (
        <div className="pt-4 pb-1 px-3">
          <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "rgba(255,255,255,0.25)" }}>
            {label}
          </span>
        </div>
      );
    }
    const open = isSectionOpen(sectionKey);
    return (
      <button
        onClick={() => toggleSection(sectionKey)}
        className="flex items-center gap-3 w-full px-3 py-2 rounded-lg transition-colors hover:bg-white/[0.04]"
      >
        {Icon && <Icon className="w-[18px] h-[18px] flex-shrink-0" strokeWidth={1.5} style={{ color: "rgba(255,255,255,0.45)" }} />}
        <span className="flex-1 text-left text-sm font-semibold" style={{ color: "rgba(255,255,255,0.55)" }}>
          {label}
        </span>
        <ChevronDown
          className={cn("w-3.5 h-3.5 flex-shrink-0 transition-transform duration-200", !open && "-rotate-90")}
          style={{ color: "rgba(255,255,255,0.2)" }}
        />
      </button>
    );
  }

  // ─── Sub nav item (smaller, indented) ─────────────────────────────────────
  function SubNavItem({ href, label, icon: Icon }: { href: string; label: string; icon: React.ComponentType<any> }) {
    const isActive = pathname === href;
    return (
      <Link
        href={href}
        onClick={onClose}
        title={collapsed ? label : undefined}
        className={cn(
          "flex items-center rounded-lg text-[13px] transition-all duration-150",
          collapsed ? "justify-center p-2" : "gap-2.5 pl-10 pr-3 py-2",
          isActive
            ? "font-semibold"
            : "font-normal hover:bg-white/[0.06] active:bg-white/10"
        )}
        style={
          isActive
            ? { background: "rgba(230,127,250,0.15)", color: "#fff" }
            : { color: "rgba(255,255,255,0.4)" }
        }
      >
        <Icon className="w-[15px] h-[15px] flex-shrink-0" strokeWidth={isActive ? 2 : 1.5} />
        {!collapsed && <span>{label}</span>}
      </Link>
    );
  }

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
      {/* Logo + collapse toggle */}
      <div
        className={cn("flex items-center border-b", collapsed ? "md:justify-center px-3 py-5" : "px-5 py-5 justify-between")}
        style={{ borderColor: "rgba(255,255,255,0.07)" }}
      >
        <LoopLogo collapsed={collapsed} />
        <button
          onClick={onToggleCollapse}
          className="hidden md:flex items-center justify-center w-7 h-7 rounded-lg text-white/30 hover:text-white/70 hover:bg-white/8 transition-all flex-shrink-0"
          title={collapsed ? "Expandir menu" : "Retrair menu"}
        >
          {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>
        <button onClick={onClose} className="md:hidden p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/8 transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* User profile + role */}
      {!collapsed ? (
        <div className="px-4 pt-4 pb-2 flex items-center gap-3">
          {user.avatar ? (
            <img src={user.avatar} alt={user.name} className="w-9 h-9 rounded-full object-cover flex-shrink-0"
              style={{ outline: "2px solid rgba(230,127,250,0.4)", outlineOffset: "1px" }} />
          ) : (
            <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
              style={{ background: "rgba(230,127,250,0.2)", color: "#e67efa", outline: "2px solid rgba(230,127,250,0.3)", outlineOffset: "1px" }}>
              {user.name?.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-medium text-white/90 truncate">{user.name}</p>
            <span
              className="inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full tracking-wide uppercase mt-0.5"
              style={{ background: "rgba(230,127,250,0.15)", color: "#e67efa", border: "1px solid rgba(230,127,250,0.25)" }}
            >
              {ROLE_LABEL[user.role] ?? user.role}
            </span>
          </div>
        </div>
      ) : (
        <div className="flex justify-center pt-4 pb-2">
          {user.avatar ? (
            <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-full object-cover"
              style={{ outline: "2px solid rgba(230,127,250,0.4)", outlineOffset: "1px" }} />
          ) : (
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
              style={{ background: "rgba(230,127,250,0.2)", color: "#e67efa", outline: "2px solid rgba(230,127,250,0.3)", outlineOffset: "1px" }}>
              {user.name?.charAt(0).toUpperCase()}
            </div>
          )}
        </div>
      )}

      {/* Navigation */}
      <nav ref={navRef} className={cn("flex-1 py-3 overflow-y-auto scrollbar-hidden", collapsed ? "px-2 space-y-0.5" : "px-3 space-y-0.5")}>

        {/* ── Geral ── */}
        <NavItem href="/dashboard" label="Dashboard" icon={LayoutDashboard} />
        {isInternal && <NavItem href="/dashboard/my-tasks" label="Minhas Tarefas" icon={ClipboardList} />}
        <NavItem href="/dashboard/drive" label="Drive" icon={HardDrive} />

        {/* Separador */}
        {!collapsed ? (
          <div className="mt-5 mb-3 mx-2" style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }} />
        ) : (
          <div className="my-3" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }} />
        )}

        {/* ── Conteúdo ── */}
        {!isCollaborator && !isComercial && (
          <>
            <SectionLabel label="Conteúdo" sectionKey="content" icon={PenSquare} />
            {(collapsed || isSectionOpen("content")) && (
              <>
                <SubNavItem href="/dashboard/content" label="Conteúdos" icon={FileText} />
                <SubNavItem href="/dashboard/insights" label="Insights" icon={BarChart2} />
              </>
            )}
          </>
        )}

        {/* ── Redes Sociais (admin) ── */}
        {isAdmin && (
          <>
            <SectionLabel label="Redes Sociais" sectionKey="social" icon={Share2} />
            {(collapsed || isSectionOpen("social")) && (
              <SubNavItem href="/dashboard/integrations" label="Integrações" icon={Link2} />
            )}
          </>
        )}

        {/* ── Gestão (admin) ── */}
        {isAdmin && (
          <>
            <SectionLabel label="Gestão" sectionKey="management" icon={Settings2} />
            {(collapsed || isSectionOpen("management")) && (
              <>
                <SubNavItem href="/dashboard/admin" label="Clientes" icon={Users} />
                <SubNavItem href="/dashboard/admin/collaborators" label="Colaboradores" icon={UserCheck} />
                <SubNavItem href="/dashboard/admin/calculadora" label="Calculadora" icon={Calculator} />
              </>
            )}
          </>
        )}

        {/* ── CRM (admin + comercial) ── */}
        {hasCrm && (
          <>
            <SectionLabel label="Comercial" sectionKey="crm" icon={Handshake} />
            {(collapsed || isSectionOpen("crm")) && (
              <>
                <SubNavItem href="/dashboard/crm" label="CRM" icon={Target} />
                <SubNavItem href="/dashboard/crm/dashboard" label="Dashboard Vendas" icon={TrendingUp} />
              </>
            )}
          </>
        )}

        {/* ── Operacional (admin) ── */}
        {isAdmin && (
          <>
            <SectionLabel label="Operacional" sectionKey="operational" icon={Briefcase} />

            {(collapsed || isSectionOpen("operational")) && (
              <SubNavItem href="/dashboard/tasks" label="Tarefas" icon={ListChecks} />
            )}

            {collapsed && isSectionOpen("operational") && (
              <Link
                href="/dashboard/operational"
                onClick={onClose}
                title="Operacional"
                className="flex items-center justify-center rounded-lg text-sm transition-all duration-150 p-2"
                style={{ color: "rgba(255,255,255,0.4)" }}
              >
                <Briefcase className="w-[15px] h-[15px] flex-shrink-0" strokeWidth={1.5} />
              </Link>
            )}

            {!collapsed && isSectionOpen("operational") && (
              <button
                onClick={() => setOperationalOpen((v) => !v)}
                className={cn(
                  "flex items-center rounded-lg text-[13px] transition-all duration-150 w-full gap-2.5 pl-10 pr-3 py-2",
                  isOnOperational ? "font-semibold" : "font-normal hover:bg-white/[0.06] active:bg-white/10"
                )}
                style={
                  isOnOperational
                    ? { background: "rgba(230,127,250,0.15)", color: "#fff" }
                    : { color: "rgba(255,255,255,0.4)" }
                }
              >
                <Users className="w-[15px] h-[15px] flex-shrink-0" strokeWidth={isOnOperational ? 2 : 1.5} />
                <span className="flex-1 text-left">Workflow</span>
                <ChevronDown className={cn("w-3 h-3 flex-shrink-0 transition-transform duration-200", operationalOpen && "rotate-180")} />
              </button>
            )}

            {!collapsed && operationalOpen && isSectionOpen("operational") && (
              <div className="ml-4 border-l pl-3 space-y-0.5" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
                {clientsLoading ? (
                  <div className="flex items-center gap-2 px-3 py-2">
                    <LoopSpinner className="w-3 h-3" style={{ color:"rgba(255,255,255,0.3)" }} />
                    <span className="text-[11px]" style={{ color: "rgba(255,255,255,0.2)" }}>A carregar...</span>
                  </div>
                ) : (
                  <>
                    {folders.map((folder) => {
                      const isFolderOpen = openFolders.has(folder.id);
                      return (
                        <div key={folder.id}>
                          <button
                            onClick={() => setOpenFolders((prev) => {
                              const next = new Set(prev);
                              isFolderOpen ? next.delete(folder.id) : next.add(folder.id);
                              return next;
                            })}
                            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[12px] transition-all hover:bg-white/[0.06]"
                            style={{ color: "rgba(255,255,255,0.55)" }}
                          >
                            <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: folder.color }} />
                            <span className="flex-1 text-left truncate">{folder.name}</span>
                            <ChevronDown className={cn("w-3 h-3 flex-shrink-0 transition-transform duration-200", isFolderOpen && "rotate-180")} />
                          </button>
                          {isFolderOpen && folder.clients.map((client) => {
                            const isActive = activeClientId === client.id;
                            return (
                              <Link
                                key={client.id}
                                href={`/dashboard/operational?clientId=${client.id}`}
                                onClick={onClose}
                                className="flex items-center gap-2 truncate rounded-lg pl-5 pr-2.5 py-1.5 text-[12px] transition-all hover:bg-white/[0.06]"
                                style={isActive ? { color: "#e67efa", fontWeight: 600 } : { color: "rgba(255,255,255,0.38)" }}
                              >
                                <span className="w-1 h-1 rounded-full flex-shrink-0" style={{ background: isActive ? "#e67efa" : "rgba(255,255,255,0.2)" }} />
                                {client.name}
                              </Link>
                            );
                          })}
                        </div>
                      );
                    })}

                    {unfiledClients.length > 0 && (
                      <>
                        {folders.length > 0 && (
                          <button
                            onClick={() => setUnfiledOpen(v => !v)}
                            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[12px] transition-all hover:bg-white/[0.06] mt-0.5"
                            style={{ color: "rgba(255,255,255,0.35)" }}
                          >
                            <span className="flex-1 text-left">Sem pasta</span>
                            <ChevronDown className={cn("w-3 h-3 flex-shrink-0 transition-transform duration-200", unfiledOpen && "rotate-180")} />
                          </button>
                        )}
                        {unfiledOpen && unfiledClients.map((client) => {
                          const isActive = activeClientId === client.id;
                          return (
                            <Link
                              key={client.id}
                              href={`/dashboard/operational?clientId=${client.id}`}
                              onClick={onClose}
                              className="flex items-center gap-2 truncate rounded-lg px-2.5 py-1.5 text-[12px] transition-all hover:bg-white/[0.06]"
                              style={isActive ? { color: "#e67efa", fontWeight: 600 } : { color: "rgba(255,255,255,0.38)" }}
                            >
                              <span className="w-1 h-1 rounded-full flex-shrink-0" style={{ background: isActive ? "#e67efa" : "rgba(255,255,255,0.2)" }} />
                              {client.name}
                            </Link>
                          );
                        })}
                      </>
                    )}

                    {showNewFolder ? (
                      <div className="px-1 py-1.5 space-y-1.5">
                        <input
                          autoFocus
                          value={newFolderName}
                          onChange={(e) => setNewFolderName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleCreateFolder();
                            if (e.key === "Escape") { setShowNewFolder(false); setNewFolderName(""); }
                          }}
                          placeholder="Nome da pasta..."
                          className="w-full rounded-lg px-2.5 py-1.5 text-xs focus:outline-none"
                          style={{ background: "rgba(255,255,255,0.08)", color: "white", border: "1px solid rgba(255,255,255,0.15)" }}
                        />
                        <div className="flex items-center gap-1.5">
                          {FOLDER_COLORS_SIDEBAR.map((c) => (
                            <button key={c} type="button" onClick={() => setNewFolderColor(c)}
                              className="w-3.5 h-3.5 rounded-full transition-transform hover:scale-110 flex-shrink-0"
                              style={{ background: c, outline: newFolderColor === c ? "2px solid white" : "none", outlineOffset: "1px" }}
                            />
                          ))}
                          <div className="flex-1" />
                          <button onClick={handleCreateFolder} disabled={savingFolder || !newFolderName.trim()}
                            className="p-0.5 rounded disabled:opacity-40" style={{ color: "#00C875" }}>
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => { setShowNewFolder(false); setNewFolderName(""); }}
                            className="p-0.5 rounded" style={{ color: "rgba(255,255,255,0.35)" }}>
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setShowNewFolder(true)}
                        className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[12px] transition-all hover:bg-white/[0.06] mt-0.5"
                        style={{ color: "rgba(255,255,255,0.28)" }}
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

      {/* Footer: Settings + Logout */}
      <div
        className={cn("py-3", collapsed ? "px-2" : "px-3")}
        style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}
      >
        <NavItem href="/dashboard/settings" label="Configurações" icon={Settings} />
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/login" })}
          title={collapsed ? "Sair" : undefined}
          className={cn(
            "flex items-center text-[13px] w-full rounded-lg transition-all hover:bg-red-500/10 active:bg-red-500/20 mt-0.5",
            collapsed ? "justify-center p-2.5" : "gap-3 px-3 py-2.5"
          )}
          style={{ color: "rgba(255,100,100,0.7)" }}
        >
          <LogOut className="w-[18px] h-[18px] flex-shrink-0" strokeWidth={1.5} />
          {!collapsed && "Sair"}
        </button>
      </div>
    </aside>
  );
}
