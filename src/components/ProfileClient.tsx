"use client";
import { useState, useRef } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Camera, Save, Lock, User, Mail, Loader2, CheckCircle2, AlertCircle, Eye, EyeOff, Bell } from "lucide-react";
import ImageCropModal from "./ImageCropModal";

interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar: string | null;
  notifyEmail: boolean;
  notifyWhatsapp: boolean;
  notifyApp: boolean;
}

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Admin",
  DIRECTOR: "Diretor",
  COLLABORATOR: "Colaborador",
  CLIENT: "Cliente",
};

export default function ProfileClient({ profile }: { profile: UserProfile }) {
  const { update } = useSession();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [emailChanged, setEmailChanged] = useState(false);
  const [avatar, setAvatar] = useState<string | null>(profile.avatar);

  // Crop state
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [saving, setSaving] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [savingNotif, setSavingNotif] = useState(false);
  const [infoMsg, setInfoMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [pwdMsg, setPwdMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [notifMsg, setNotifMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Notification preferences
  const [notifyEmail, setNotifyEmail] = useState(profile.notifyEmail);
  const [notifyWhatsapp, setNotifyWhatsapp] = useState(profile.notifyWhatsapp);
  const [notifyApp, setNotifyApp] = useState(profile.notifyApp);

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

  async function handleSaveNotifications() {
    setSavingNotif(true);
    setNotifMsg(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notifyEmail, notifyWhatsapp, notifyApp }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setNotifMsg({ type: "ok", text: "Preferências de notificação atualizadas!" });
    } catch (err: any) {
      setNotifMsg({ type: "err", text: err.message || "Erro ao salvar preferências" });
    } finally {
      setSavingNotif(false);
    }
  }

  return (
    <div className="p-4 sm:p-8 max-w-2xl mx-auto space-y-6">
      {cropSrc && (
        <ImageCropModal src={cropSrc} onConfirm={handleCropConfirm} onCancel={() => setCropSrc(null)} />
      )}

      <h1 className="text-2xl font-bold" style={{ color: "#1a0d2c" }}>Meu Perfil</h1>

      {/* Avatar + info */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        <h2 className="font-semibold text-[#1a0d2c] mb-5 flex items-center gap-2">
          <User className="w-4 h-4" style={{ color: "#e67efa" }} /> Informações Pessoais
        </h2>

        <div className="flex items-center gap-4 mb-6">
          <div className="relative">
            {avatar ? (
              <img src={avatar} alt={name} className="w-20 h-20 rounded-full object-cover border-4"
                style={{ borderColor: "#e67efa" }} />
            ) : (
              <div className="w-20 h-20 rounded-full flex items-center justify-center text-2xl font-bold border-4"
                style={{ background: "#1a0d2c", color: "#e67efa", borderColor: "#e67efa" }}>
                {name.charAt(0).toUpperCase()}
              </div>
            )}
            <button onClick={() => fileRef.current?.click()} disabled={uploading}
              className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center shadow-md hover:opacity-80 transition-opacity"
              style={{ background: "#e67efa", color: "#1a0d2c" }} title="Alterar foto">
              {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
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
            <p className="text-xs text-slate-400 mt-1">Foto de perfil · JPG, PNG ou WebP</p>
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
                Certifique-se de que tem acesso ao novo email antes de salvar. Não há verificação automática.
              </p>
            )}
          </div>

          {infoMsg && (
            <div className={`flex items-center gap-2 text-sm px-3 py-2 rounded-lg ${infoMsg.type === "ok" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}>
              {infoMsg.type === "ok" ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
              {infoMsg.text}
            </div>
          )}

          <button onClick={handleSaveInfo} disabled={saving}
            className="flex items-center gap-2 font-bold text-sm px-5 py-2.5 rounded-lg disabled:opacity-50 transition-opacity hover:opacity-90"
            style={{ background: "#e67efa", color: "#1a0d2c" }}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? "Salvando..." : "Salvar alterações"}
          </button>
        </div>
      </div>

      {/* Password */}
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

          {pwdMsg && (
            <div className={`flex items-center gap-2 text-sm px-3 py-2 rounded-lg ${pwdMsg.type === "ok" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}>
              {pwdMsg.type === "ok" ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
              {pwdMsg.text}
            </div>
          )}

          <button onClick={handleSavePassword} disabled={savingPwd}
            className="flex items-center gap-2 font-bold text-sm px-5 py-2.5 rounded-lg disabled:opacity-50 transition-opacity hover:opacity-90"
            style={{ background: "#1a0d2c", color: "#e67efa" }}>
            {savingPwd ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
            {savingPwd ? "Alterando..." : "Alterar senha"}
          </button>
        </div>
      </div>

      {/* Notification Preferences */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        <h2 className="font-semibold text-[#1a0d2c] mb-5 flex items-center gap-2">
          <Bell className="w-4 h-4" style={{ color: "#e67efa" }} /> Preferências de Notificação
        </h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-[#1a0d2c]">Notificações no app</p>
              <p className="text-xs text-slate-400">Receber notificações no sino do dashboard</p>
            </div>
            <button onClick={() => setNotifyApp(!notifyApp)} type="button"
              className={`relative w-11 h-6 rounded-full transition-colors ${notifyApp ? "bg-[#e67efa]" : "bg-slate-200"}`}>
              <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${notifyApp ? "translate-x-5" : ""}`} />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-[#1a0d2c]">Notificações por email</p>
              <p className="text-xs text-slate-400">Receber notificações no email cadastrado</p>
            </div>
            <button onClick={() => setNotifyEmail(!notifyEmail)} type="button"
              className={`relative w-11 h-6 rounded-full transition-colors ${notifyEmail ? "bg-[#e67efa]" : "bg-slate-200"}`}>
              <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${notifyEmail ? "translate-x-5" : ""}`} />
            </button>
          </div>

          {profile.role === "CLIENT" && (
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-[#1a0d2c]">Notificações por WhatsApp</p>
                <p className="text-xs text-slate-400">Receber notificações via WhatsApp</p>
              </div>
              <button onClick={() => setNotifyWhatsapp(!notifyWhatsapp)} type="button"
                className={`relative w-11 h-6 rounded-full transition-colors ${notifyWhatsapp ? "bg-[#e67efa]" : "bg-slate-200"}`}>
                <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${notifyWhatsapp ? "translate-x-5" : ""}`} />
              </button>
            </div>
          )}

          {notifMsg && (
            <div className={`flex items-center gap-2 text-sm px-3 py-2 rounded-lg ${notifMsg.type === "ok" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}>
              {notifMsg.type === "ok" ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
              {notifMsg.text}
            </div>
          )}

          <button onClick={handleSaveNotifications} disabled={savingNotif}
            className="flex items-center gap-2 font-bold text-sm px-5 py-2.5 rounded-lg disabled:opacity-50 transition-opacity hover:opacity-90"
            style={{ background: "#e67efa", color: "#1a0d2c" }}>
            {savingNotif ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {savingNotif ? "Salvando..." : "Salvar preferências"}
          </button>
        </div>
      </div>
    </div>
  );
}
