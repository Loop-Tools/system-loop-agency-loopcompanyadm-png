"use client";
import { useState, useRef, useEffect } from "react";
import { ChevronDown } from "lucide-react";

const COUNTRIES = [
  { code: "+351", flag: "🇵🇹", name: "Portugal" },
  { code: "+55",  flag: "🇧🇷", name: "Brasil" },
  { code: "+34",  flag: "🇪🇸", name: "Espanha" },
  { code: "+44",  flag: "🇬🇧", name: "Reino Unido" },
  { code: "+33",  flag: "🇫🇷", name: "França" },
  { code: "+49",  flag: "🇩🇪", name: "Alemanha" },
  { code: "+39",  flag: "🇮🇹", name: "Itália" },
  { code: "+1",   flag: "🇺🇸", name: "EUA" },
  { code: "+31",  flag: "🇳🇱", name: "Países Baixos" },
  { code: "+41",  flag: "🇨🇭", name: "Suíça" },
  { code: "+32",  flag: "🇧🇪", name: "Bélgica" },
  { code: "+352", flag: "🇱🇺", name: "Luxemburgo" },
  { code: "+244", flag: "🇦🇴", name: "Angola" },
  { code: "+258", flag: "🇲🇿", name: "Moçambique" },
  { code: "+238", flag: "🇨🇻", name: "Cabo Verde" },
];

interface PhoneInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

function parsePhone(raw: string): { code: string; number: string } {
  const cleaned = raw.replace(/\s+/g, "");
  // Try to match known country codes (longest first)
  const sorted = [...COUNTRIES].sort((a, b) => b.code.length - a.code.length);
  for (const c of sorted) {
    const digits = c.code.replace("+", "");
    if (cleaned.startsWith("+") && cleaned.startsWith(c.code)) {
      return { code: c.code, number: cleaned.slice(c.code.length) };
    }
    if (cleaned.startsWith(digits)) {
      return { code: c.code, number: cleaned.slice(digits.length) };
    }
  }
  return { code: "+351", number: cleaned };
}

const PHONE_FORMATS: Record<string, (d: string) => string> = {
  "+351": d => { // Portugal: 999 999 999
    if (d.length <= 3) return d;
    if (d.length <= 6) return `${d.slice(0, 3)} ${d.slice(3)}`;
    return `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6, 9)}`;
  },
  "+55": d => { // Brasil: (99) 99999-9999
    if (d.length <= 2) return `(${d}`;
    if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7, 11)}`;
  },
  "+1": d => { // EUA/Canadá: (999) 999-9999
    if (d.length <= 3) return `(${d}`;
    if (d.length <= 6) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
    return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6, 10)}`;
  },
  "+44": d => { // UK: 9999 999 9999
    if (d.length <= 4) return d;
    if (d.length <= 7) return `${d.slice(0, 4)} ${d.slice(4)}`;
    return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7, 11)}`;
  },
};

function formatPhoneDisplay(num: string, countryCode: string): string {
  const d = num.replace(/\D/g, "");
  const formatter = PHONE_FORMATS[countryCode];
  if (formatter) return formatter(d);
  // Default: groups of 3
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)} ${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
  return `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6, 9)} ${d.slice(9)}`;
}

export default function PhoneInput({ value, onChange, placeholder = "Telefone", className = "" }: PhoneInputProps) {
  const parsed = parsePhone(value || "");
  const [countryCode, setCountryCode] = useState(parsed.code);
  const [number, setNumber] = useState(parsed.number);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!value) return;
    const p = parsePhone(value);
    setCountryCode(p.code);
    setNumber(p.number);
  }, [value]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function emitChange(code: string, num: string) {
    const digits = num.replace(/\D/g, "");
    onChange(digits ? `${code}${digits}` : "");
  }

  const selected = COUNTRIES.find(c => c.code === countryCode) || COUNTRIES[0];
  const filtered = search
    ? COUNTRIES.filter(c => c.name.toLowerCase().includes(search.toLowerCase()) || c.code.includes(search))
    : COUNTRIES;

  const baseClass = "w-full border border-slate-200 rounded-lg text-sm focus-within:ring-2 focus-within:ring-[#e67efa] focus-within:border-transparent transition-all";

  return (
    <div ref={ref} className={`relative ${className}`}>
      <div className={baseClass}>
        <div className="flex items-center">
          <button
            type="button"
            onClick={() => { setOpen(!open); setSearch(""); }}
            className="flex items-center gap-1 px-2.5 py-2 border-r border-slate-200 hover:bg-slate-50 transition-colors rounded-l-lg flex-shrink-0"
          >
            <span className="text-base leading-none">{selected.flag}</span>
            <span className="text-xs text-slate-500 font-medium">{selected.code}</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>
          <input
            type="tel"
            value={formatPhoneDisplay(number, countryCode)}
            onChange={(e) => {
              const maxLen = countryCode === "+55" ? 11 : countryCode === "+1" ? 10 : countryCode === "+44" ? 11 : 15;
              const raw = e.target.value.replace(/\D/g, "").slice(0, maxLen);
              setNumber(raw);
              emitChange(countryCode, raw);
            }}
            placeholder={placeholder}
            className="flex-1 px-3 py-2 text-sm focus:outline-none bg-transparent rounded-r-lg"
          />
        </div>
      </div>

      {open && (
        <div className="absolute top-full left-0 mt-1 z-50 w-64 rounded-xl overflow-hidden liq-surface liq-dropdown">
          <div className="p-2 border-b border-slate-100">
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Pesquisar país..."
              className="w-full px-2.5 py-1.5 text-sm rounded-lg focus:outline-none"
              style={{ background: "rgba(0,0,0,0.04)" }}
            />
          </div>
          <div className="max-h-48 overflow-y-auto py-1">
            {filtered.map((c) => (
              <button
                key={c.code}
                type="button"
                onClick={() => {
                  setCountryCode(c.code);
                  setOpen(false);
                  emitChange(c.code, number);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm transition-colors hover:bg-slate-50 ${
                  c.code === countryCode ? "bg-purple-50 font-semibold" : ""
                }`}
              >
                <span className="text-base">{c.flag}</span>
                <span className="flex-1 text-left text-slate-700">{c.name}</span>
                <span className="text-xs text-slate-400">{c.code}</span>
              </button>
            ))}
            {filtered.length === 0 && (
              <p className="text-center text-xs text-slate-400 py-3">Nenhum resultado</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
