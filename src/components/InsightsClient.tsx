"use client";
import { TrendingUp } from "lucide-react";

interface Client { id: string; name: string; }
interface Props { clients: Client[]; }

export default function InsightsClient({ clients: _ }: Props) {
  return (
    <div className="flex flex-col items-center justify-center py-32 px-8 text-center">
      <div className="w-20 h-20 rounded-2xl bg-[#e67efa]/10 flex items-center justify-center mb-6">
        <TrendingUp className="w-10 h-10 text-[#e67efa]" />
      </div>
      <h1 className="text-2xl font-bold text-[#1a0d2c] mb-3">Insights — Em breve</h1>
      <p className="text-slate-500 max-w-md leading-relaxed">
        Estamos a trabalhar para trazer métricas reais das suas redes sociais. Esta funcionalidade estará disponível em breve.
      </p>
    </div>
  );
}
