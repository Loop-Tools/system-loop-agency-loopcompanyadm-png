"use client";
import { useState, useRef, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Camera, Save, Lock, User, Mail, CheckCircle2, AlertCircle,
  Eye, EyeOff, Bell, Settings, Sun, Moon, Monitor,
  Building2, Users, CreditCard, ExternalLink, Zap,
  Upload,
} from "lucide-react";
import ImageCropModal from "./ImageCropModal";
import LoopSpinner from "@/components/LoopSpinner";
import { useTheme } from "@/lib/theme";

interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar: string | null;
}

interface TenantInfo {
  name: string;
  slug: string;
  logoUrl: string | null;
  primaryColor: string;
  darkBg: string;
  plan: string;
  planExpiresAt: string | null;
  hasSubscription: boolean;
  maxUsers: number;
  maxContents: number;
  maxStorageMb: number;
  currentUsers: number;
}

interface Props {
  profile: UserProfile;
  isAdmin: boolean;
  tenant?: TenantInfo;
}

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Admin",
  DIRECTOR: "Diretor",
  COLLABORATOR: "Colaborador",
  COMERCIAL: "Comercial",
  CLIENT: "Cliente",
};

const PLAN_LABELS: Record<string, string> = {
  TRIAL: "Trial",
  STARTER: "Starter",
  AGENCIA: "Agencia",
  SCALE: "Scale",
};

type TabKey = "profile" | "password" | "notifications" | "appearance" | "company" | "team" | "billing";

interface NotifPrefs {
  approval: boolean;
  rejection: boolean;
  mention: boolean;
  reminder: boolean;
  taskApproval: boolean;
  emailNotifs: boolean;
}

const DEFAULT_NOTIF_PREFS: NotifPrefs = {
  approval: true,
  rejection: true,
  mention: true,
  reminder: true,
  taskApproval: true,
  emailNotifs: true,
};

export default function SettingsClient({ profile, isAdmin, tenant }: Props) {
  const { update } = useSession();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const logoRef = useRef<HTMLInputElement>(null);
  const { theme, toggle: toggleTheme } = useTheme();

  const [tab, setTab] = useState<TabKey>("profile");

  // Profile
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [emailChanged, setEmailChanged] = useState(false);
  const [avatar, setAvatar] = useState<string | null>(profile.avatar);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [infoMsg, setInfoMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Notifications
  const [notifPrefs, setNotifPrefs] = useState<NotifPrefs>(DEFAULT_NOTIF_PREFS);
  const [notifLoading, setNotifLoading] = useState(true);
  const [savingNotif, setSavingNotif] = useState(false);
  const [notifMsg, setNotifMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Company
  const [companyName, setCompanyName] = useState(tenant?.name ?? "");
  const [companyLogo, setCompanyLogo] = useState<string | null>(tenant?.logoUrl ?? null);
  const [primaryColor, setPrimaryColor] = useState(tenant?.primaryColor ?? "#e67efa");
  const [darkBg, setDarkBg] = useState(tenant?.darkBg ?? "#1a0d2c");
  const [savingCompany, setSavingCompany] = useState(false);
  const [companyMsg, setCompanyMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoCropSrc, setLogoCropSrc] = useState<string | null>(null);

  // Billing
  const [loadingPortal, setLoadingPortal] = useState(false);

  // Load notification prefs
  useEffect(() => {
    fetch("/api/settings/notifications")
      .then(r => r.ok ? r.json() : DEFAULT_NOTIF_PREFS)
      .then(data => setNotifPrefs({ ...DEFAULT_NOTIF_PREFS, ...data }))
      .catch(() => {})
      .finally(() => setNotifLoading(false));
  }, []);

  // --- Profile handlers ---
  function handleFileSelect(file: File) {
    const reader = new FileReader();
    reader.onload = (e) => setCropSrc(e.target?.result as string);
    reader.readAsDataURL(file);
  }

  async function handleCropConfirm(blob: Blob) {
    setCropSrc(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", blob, "avatar.jpg");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setAvatar(data.url);
    } finally {
      setUploading(false);
    }
  }

  async function handleSaveInfo() {
    setSaving(true);
    setInfoMsg(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, avatar }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await update();
      router.refresh();
      setInfoMsg({ type: "ok", text: "Perfil atualizado com sucesso!" });
    } catch (err: any) {
      setInfoMsg({ type: "err", text: err.message || "Erro ao salvar" });
    } finally {
      setSaving(false);
    }
  }

  // --- Password handlers ---
  async function handleSavePassword() {
    if (!newPassword || !currentPassword) { setPwdMsg({ type: "err", text: "Preencha todos os campos." }); return; }
    if (newPassword !== confirmPassword) { setPwdMsg({ type: "err", text: "As senhas não coincidem." }); return; }
    if (newPassword.length < 6) { setPwdMsg({ type: "err", text: "A nova senha deve ter pelo menos 6 caracteres." }); return; }
    setSavingPwd(true);
    setPwdMsg(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
      setPwdMsg({ type: "ok", text: "Senha alterada com sucesso!" });
    } catch (err: any) {
      setPwdMsg({ type: "err", text: err.message || "Erro ao alterar senha" });
    } finally {
      setSavingPwd(false);
    }
  }

  // --- Notification handlers ---
  function toggleNotifPref(key: keyof NotifPrefs) {
    setNotifPrefs(prev => ({ ...prev, [key]: !prev[key] }));
  }

  async function handleSaveNotifs() {
    setSavingNotif(true);
    setNotifMsg(null);
    try {
      const res = await fetch("/api/settings/notifications", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(notifPrefs),
      });
      if (!res.ok) throw new Error("Erro ao salvar");
      setNotifMsg({ type: "ok", text: "Preferências salvas!" });
    } catch (err: any) {
      setNotifMsg({ type: "err", text: err.message });
    } finally {
      setSavingNotif(false);
    }
  }

  // --- Company handlers ---
  async function handleLogoUpload(file: File) {
    setUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCompanyLogo(data.url);
    } finally {
      setUploadingLogo(false);
    }
  }

  async function handleSaveCompany() {
    setSavingCompany(true);
    setCompanyMsg(null);
    try {
      const res = await fetch("/api/settings/tenant", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: companyName, logoUrl: companyLogo, primaryColor, darkBg }),
      });
      if (!res.ok) throw new Error("Erro ao salvar");
      router.refresh();
      setCompanyMsg({ type: "ok", text: "Empresa atualizada!" });
    } catch (err: any) {
      setCompanyMsg({ type: "err", text: err.message });
    } finally {
      setSavingCompany(false);
    }
  }

  // --- Billing handlers ---
  async function openBillingPortal() {
    setLoadingPortal(true);
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
    } catch {
    } finally {
      setLoadingPortal(false);
    }
  }

  // --- Tabs ---
  const allTabs: { key: TabKey; label: string; icon: React.ComponentType<any>; adminOnly?: boolean }[] = [
    { key: "profile", label: "Perfil", icon: User },
    { key: "password", label: "Senha", icon: Lock },
    { key: "notifications", label: "Notificações", icon: Bell },
    { key: "appearance", label: "Aparência", icon: Sun },
    { key: "company", label: "Empresa", icon: Building2, adminOnly: true },
    { key: "team", label: "Equipe", icon: Users, adminOnly: true },
    { key: "billing", label: "Plano", icon: CreditCard, adminOnly: true },
  ];

  const tabs = allTabs.filter(t => !t.adminOnly || isAdmin);

  function Msg({ msg }: { msg: { type: "ok" | "err"; text: string } | null }) {
    if (!msg) return null;
    return (
      <div className={`flex items-center gap-2 text-sm px-3 py-2 rounded-lg ${msg.type === "ok" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}>
        {msg.type === "ok" ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
        {msg.text}
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-8 max-w-3xl mx-auto">
      {cropSrc && (
        <ImageCropModal src={cropSrc} onConfirm={handleCropConfirm} onCancel={() => setCropSrc(null)} />
      )}

      <div className="flex items-center gap-3 mb-6">
        <Settings className="w-6 h-6" style={{ color: "#e67efa" }} />
        <h1 className="text-2xl font-bold" style={{ color: "#1a0d2c" }}>Configurações</h1>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1 mb-6 overflow-x-auto">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${tab === t.key ? "bg-white shadow-sm text-[#1a0d2c]" : "text-slate-500 hover:text-slate-700"}`}>
            <t.icon className="w-3.5 h-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      {/* ═══ PROFILE ═══ */}
      {tab === "profile" && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h2 className="font-semibold text-[#1a0d2c] mb-5 flex items-center gap-2">
            <User className="w-4 h-4" style={{ color: "#e67efa" }} /> Informações Pessoais
          </h2>
          <div className="flex items-center gap-4 mb-6">
            <div className="relative">
              {avatar ? (
                <img src={avatar} alt={name} className="w-20 h-20 rounded-full object-cover border-4" style={{ borderColor: "#e67efa" }} />
              ) : (
                <div className="w-20 h-20 rounded-full flex items-center justify-center text-2xl font-bold border-4"
                  style={{ background: "#1a0d2c", color: "#e67efa", borderColor: "#e67efa" }}>
                  {name.charAt(0).toUpperCase()}
                </div>
              )}
              <button onClick={() => fileRef.current?.click()} disabled={uploading}
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center shadow-md hover:opacity-80 transition-opacity"
                style={{ background: "#e67efa", color: "#1a0d2c" }} title="Alterar foto">
                {uploading ? <LoopSpinner className="w-3.5 h-3.5" /> : <Camera className="w-3.5 h-3.5" />}
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileSelect(f); e.target.value = ""; }} />
            </div>
            <div>
              <p className="font-semibold text-[#1a0d2c]">{name}</p>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
                style={{ background: "rgba(230,127,250,0.15)", color: "#e67efa", border: "1px solid rgba(230,127,250,0.3)" }}>
                {ROLE_LABELS[profile.role] || profile.role}
              </span>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#1a0d2c] mb-1">Nome</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1a0d2c] mb-1 flex items-center gap-1">
                <Mail className="w-3.5 h-3.5" /> Email
              </label>
              <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); setEmailChanged(e.target.value !== profile.email); }}
                className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
              {emailChanged && (
                <p className="mt-1 text-xs text-amber-600 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  Certifique-se de que tem acesso ao novo email antes de salvar.
                </p>
              )}
            </div>
            <Msg msg={infoMsg} />
            <button onClick={handleSaveInfo} disabled={saving}
              className="flex items-center gap-2 font-bold text-sm px-5 py-2.5 rounded-lg disabled:opacity-50 transition-opacity hover:opacity-90"
              style={{ background: "#e67efa", color: "#1a0d2c" }}>
              {saving ? <LoopSpinner className="w-4 h-4" /> : <Save className="w-4 h-4" />}
              {saving ? "Salvando..." : "Salvar alterações"}
            </button>
          </div>
        </div>
      )}

      {/* ═══ PASSWORD ═══ */}
      {tab === "password" && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h2 className="font-semibold text-[#1a0d2c] mb-5 flex items-center gap-2">
            <Lock className="w-4 h-4" style={{ color: "#e67efa" }} /> Alterar Senha
          </h2>
          <div className="space-y-4">
            {[
              { label: "Senha atual", value: currentPassword, set: setCurrentPassword, show: showCurrent, toggle: () => setShowCurrent(v => !v) },
              { label: "Nova senha", value: newPassword, set: setNewPassword, show: showNew, toggle: () => setShowNew(v => !v) },
              { label: "Confirmar nova senha", value: confirmPassword, set: setConfirmPassword, show: showConfirm, toggle: () => setShowConfirm(v => !v) },
            ].map(({ label, value, set, show, toggle }) => (
              <div key={label}>
                <label className="block text-sm font-medium text-[#1a0d2c] mb-1">{label}</label>
                <div className="relative">
                  <input type={show ? "text" : "password"} value={value} onChange={(e) => set(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]"
                    placeholder="••••••••" />
                  <button type="button" onClick={toggle}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                    {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            ))}
            <Msg msg={pwdMsg} />
            <button onClick={handleSavePassword} disabled={savingPwd}
              className="flex items-center gap-2 font-bold text-sm px-5 py-2.5 rounded-lg disabled:opacity-50 transition-opacity hover:opacity-90"
              style={{ background: "#1a0d2c", color: "#e67efa" }}>
              {savingPwd ? <LoopSpinner className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              {savingPwd ? "Alterando..." : "Alterar senha"}
            </button>
          </div>
        </div>
      )}

      {/* ═══ NOTIFICATIONS ═══ */}
      {tab === "notifications" && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h2 className="font-semibold text-[#1a0d2c] mb-5 flex items-center gap-2">
            <Bell className="w-4 h-4" style={{ color: "#e67efa" }} /> Preferências de Notificação
          </h2>
          {notifLoading ? (
            <div className="flex items-center justify-center py-8">
              <LoopSpinner className="w-6 h-6" style={{ color: "#e67efa" }} />
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-slate-500 mb-2">Escolha quais notificações deseja receber.</p>
              {([
                { key: "approval" as const, label: "Aprovações", desc: "Quando um conteudo for aprovado" },
                { key: "rejection" as const, label: "Rejeições", desc: "Quando um conteudo for rejeitado" },
                { key: "mention" as const, label: "Menções", desc: "Quando alguem te mencionar em um comentario" },
                { key: "reminder" as const, label: "Lembretes", desc: "Lembretes de prazos e tarefas" },
                { key: "taskApproval" as const, label: "Tarefas", desc: "Atualizações sobre tarefas atribuidas" },
              ]).map(item => (
                <label key={item.key} className="flex items-center justify-between py-3 border-b border-slate-100 last:border-0 cursor-pointer">
                  <div>
                    <p className="text-sm font-medium text-[#1a0d2c]">{item.label}</p>
                    <p className="text-xs text-slate-400">{item.desc}</p>
                  </div>
                  <button type="button" onClick={() => toggleNotifPref(item.key)}
                    className="relative w-10 h-6 rounded-full transition-colors flex-shrink-0"
                    style={{ background: notifPrefs[item.key] ? "#e67efa" : "#e2e8f0" }}>
                    <span className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform"
                      style={{ transform: notifPrefs[item.key] ? "translateX(16px)" : "translateX(0)" }} />
                  </button>
                </label>
              ))}

              <div className="pt-3 border-t border-slate-200">
                <label className="flex items-center justify-between py-3 cursor-pointer">
                  <div>
                    <p className="text-sm font-medium text-[#1a0d2c] flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5" /> Notificações por email
                    </p>
                    <p className="text-xs text-slate-400">Receber notificações tambem por email</p>
                  </div>
                  <button type="button" onClick={() => toggleNotifPref("emailNotifs")}
                    className="relative w-10 h-6 rounded-full transition-colors flex-shrink-0"
                    style={{ background: notifPrefs.emailNotifs ? "#e67efa" : "#e2e8f0" }}>
                    <span className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform"
                      style={{ transform: notifPrefs.emailNotifs ? "translateX(16px)" : "translateX(0)" }} />
                  </button>
                </label>
              </div>

              <Msg msg={notifMsg} />
              <button onClick={handleSaveNotifs} disabled={savingNotif}
                className="flex items-center gap-2 font-bold text-sm px-5 py-2.5 rounded-lg disabled:opacity-50 transition-opacity hover:opacity-90"
                style={{ background: "#e67efa", color: "#1a0d2c" }}>
                {savingNotif ? <LoopSpinner className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                {savingNotif ? "Salvando..." : "Salvar preferências"}
              </button>
            </div>
          )}
        </div>
      )}

      {/* ═══ APPEARANCE ═══ */}
      {tab === "appearance" && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h2 className="font-semibold text-[#1a0d2c] mb-5 flex items-center gap-2">
            <Sun className="w-4 h-4" style={{ color: "#e67efa" }} /> Aparência
          </h2>
          <p className="text-sm text-slate-500 mb-4">Escolha o tema da interface.</p>
          <div className="grid grid-cols-3 gap-3">
            {([
              { key: "light", label: "Claro", icon: Sun, active: theme === "light" },
              { key: "dark", label: "Escuro", icon: Moon, active: theme === "dark" },
            ] as const).map(opt => (
              <button key={opt.key}
                onClick={() => { if (!opt.active) toggleTheme(); }}
                className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${opt.active ? "border-[#e67efa] bg-[#fdf6ff]" : "border-slate-200 hover:border-slate-300"}`}
              >
                <opt.icon className="w-6 h-6" style={{ color: opt.active ? "#e67efa" : "#94a3b8" }} />
                <span className={`text-sm font-medium ${opt.active ? "text-[#1a0d2c]" : "text-slate-500"}`}>{opt.label}</span>
                {opt.active && <CheckCircle2 className="w-4 h-4" style={{ color: "#e67efa" }} />}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-400 mt-3">A preferência é salva automaticamente no navegador.</p>
        </div>
      )}

      {/* ═══ COMPANY (admin) ═══ */}
      {tab === "company" && isAdmin && tenant && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h2 className="font-semibold text-[#1a0d2c] mb-5 flex items-center gap-2">
            <Building2 className="w-4 h-4" style={{ color: "#e67efa" }} /> Dados da Empresa
          </h2>
          <div className="space-y-5">
            {/* Logo */}
            <div>
              <label className="block text-sm font-medium text-[#1a0d2c] mb-2">Logo da empresa</label>
              <div className="flex items-center gap-4">
                {companyLogo ? (
                  <img src={companyLogo} alt="Logo" className="w-16 h-16 rounded-xl object-contain border border-slate-200 bg-slate-50 p-1" />
                ) : (
                  <div className="w-16 h-16 rounded-xl border-2 border-dashed border-slate-200 flex items-center justify-center">
                    <Building2 className="w-6 h-6 text-slate-300" />
                  </div>
                )}
                <div>
                  <button onClick={() => logoRef.current?.click()} disabled={uploadingLogo}
                    className="flex items-center gap-1.5 text-sm font-medium px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors">
                    {uploadingLogo ? <LoopSpinner className="w-3.5 h-3.5" /> : <Upload className="w-3.5 h-3.5" />}
                    {uploadingLogo ? "Enviando..." : "Enviar logo"}
                  </button>
                  {companyLogo && (
                    <button onClick={() => setCompanyLogo(null)} className="text-xs text-red-400 hover:text-red-500 mt-1 block">
                      Remover
                    </button>
                  )}
                </div>
                <input ref={logoRef} type="file" accept="image/*" className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) handleLogoUpload(f); e.target.value = ""; }} />
              </div>
            </div>

            {/* Name */}
            <div>
              <label className="block text-sm font-medium text-[#1a0d2c] mb-1">Nome da empresa</label>
              <input type="text" value={companyName} onChange={(e) => setCompanyName(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
            </div>

            {/* Colors */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#1a0d2c] mb-1">Cor primária</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)}
                    className="w-10 h-10 rounded-lg border border-slate-200 cursor-pointer" />
                  <input type="text" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)}
                    className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#1a0d2c] mb-1">Fundo escuro</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={darkBg} onChange={(e) => setDarkBg(e.target.value)}
                    className="w-10 h-10 rounded-lg border border-slate-200 cursor-pointer" />
                  <input type="text" value={darkBg} onChange={(e) => setDarkBg(e.target.value)}
                    className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
                </div>
              </div>
            </div>

            {/* Preview */}
            <div className="rounded-xl p-4 flex items-center gap-3" style={{ background: darkBg }}>
              {companyLogo ? (
                <img src={companyLogo} alt="Logo" className="w-8 h-8 rounded object-contain" />
              ) : (
                <div className="w-8 h-8 rounded flex items-center justify-center text-xs font-bold" style={{ background: primaryColor, color: darkBg }}>
                  {companyName.charAt(0).toUpperCase()}
                </div>
              )}
              <span className="text-sm font-semibold" style={{ color: primaryColor }}>{companyName || "Nome da empresa"}</span>
              <span className="text-[10px] ml-auto" style={{ color: "rgba(255,255,255,0.4)" }}>Preview</span>
            </div>

            <Msg msg={companyMsg} />
            <button onClick={handleSaveCompany} disabled={savingCompany}
              className="flex items-center gap-2 font-bold text-sm px-5 py-2.5 rounded-lg disabled:opacity-50 transition-opacity hover:opacity-90"
              style={{ background: "#e67efa", color: "#1a0d2c" }}>
              {savingCompany ? <LoopSpinner className="w-4 h-4" /> : <Save className="w-4 h-4" />}
              {savingCompany ? "Salvando..." : "Salvar empresa"}
            </button>
          </div>
        </div>
      )}

      {/* ═══ TEAM (admin) ═══ */}
      {tab === "team" && isAdmin && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h2 className="font-semibold text-[#1a0d2c] mb-5 flex items-center gap-2">
            <Users className="w-4 h-4" style={{ color: "#e67efa" }} /> Equipe
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-100">
              <div>
                <p className="text-sm font-medium text-[#1a0d2c]">Membros da equipe</p>
                <p className="text-xs text-slate-400">
                  {tenant?.currentUsers ?? 0} de {tenant?.maxUsers ?? 0} utilizadores
                </p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold" style={{ color: "#e67efa" }}>{tenant?.currentUsers ?? 0}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Link href="/dashboard/admin"
                className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 hover:border-[#e67efa] hover:bg-[#fdf6ff] transition-all group">
                <User className="w-5 h-5 text-slate-400 group-hover:text-[#e67efa] transition-colors" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#1a0d2c]">Gerir Clientes</p>
                  <p className="text-xs text-slate-400">Adicionar, editar e remover clientes</p>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-slate-300 group-hover:text-[#e67efa] transition-colors" />
              </Link>
              <Link href="/dashboard/admin/collaborators"
                className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 hover:border-[#e67efa] hover:bg-[#fdf6ff] transition-all group">
                <Users className="w-5 h-5 text-slate-400 group-hover:text-[#e67efa] transition-colors" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#1a0d2c]">Gerir Colaboradores</p>
                  <p className="text-xs text-slate-400">Adicionar, editar e gerir permissoes</p>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-slate-300 group-hover:text-[#e67efa] transition-colors" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ═══ BILLING (admin) ═══ */}
      {tab === "billing" && isAdmin && tenant && (
        <div className="space-y-4">
          {/* Current plan */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
            <h2 className="font-semibold text-[#1a0d2c] mb-5 flex items-center gap-2">
              <CreditCard className="w-4 h-4" style={{ color: "#e67efa" }} /> Plano Atual
            </h2>
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center"
                style={{ background: "rgba(230,127,250,0.15)" }}>
                <Zap className="w-6 h-6" style={{ color: "#e67efa" }} />
              </div>
              <div>
                <p className="text-lg font-bold text-[#1a0d2c]">{PLAN_LABELS[tenant.plan] || tenant.plan}</p>
                {tenant.planExpiresAt && (
                  <p className="text-xs text-slate-400">
                    {tenant.hasSubscription ? "Renova" : "Expira"} em {new Date(tenant.planExpiresAt).toLocaleDateString("pt-BR")}
                  </p>
                )}
                {!tenant.hasSubscription && tenant.plan === "TRIAL" && (
                  <p className="text-xs text-amber-500 font-medium mt-0.5">Periodo de teste</p>
                )}
              </div>
            </div>

            {/* Usage */}
            <div className="grid grid-cols-3 gap-3 mb-5">
              {([
                { label: "Utilizadores", current: tenant.currentUsers, max: tenant.maxUsers },
                { label: "Conteudos", current: null, max: tenant.maxContents },
                { label: "Armazenamento", current: null, max: tenant.maxStorageMb, suffix: "MB" },
              ]).map(u => (
                <div key={u.label} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-center">
                  <p className="text-[10px] text-slate-400 uppercase tracking-wide font-semibold">{u.label}</p>
                  <p className="text-lg font-bold text-[#1a0d2c] mt-1">
                    {u.current !== null ? u.current : "-"} <span className="text-xs font-normal text-slate-400">/ {u.max === 9999 ? "Ilimitado" : `${u.max}${u.suffix ?? ""}`}</span>
                  </p>
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3">
              {tenant.hasSubscription && (
                <button onClick={openBillingPortal} disabled={loadingPortal}
                  className="flex items-center justify-center gap-2 font-bold text-sm px-5 py-2.5 rounded-lg disabled:opacity-50 transition-opacity hover:opacity-90"
                  style={{ background: "#1a0d2c", color: "#e67efa" }}>
                  {loadingPortal ? <LoopSpinner className="w-4 h-4" /> : <ExternalLink className="w-4 h-4" />}
                  Gerir assinatura
                </button>
              )}
              {!tenant.hasSubscription && (
                <Link href="/dashboard?upgrade=true"
                  className="flex items-center justify-center gap-2 font-bold text-sm px-5 py-2.5 rounded-lg transition-opacity hover:opacity-90"
                  style={{ background: "#e67efa", color: "#1a0d2c" }}>
                  <Zap className="w-4 h-4" />
                  Fazer upgrade
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
