import { Check, Minus } from "lucide-react";

const features = [
  { name: "Workspaces de clientes", starter: "3", agencia: "10", scale: "Ilimitados" },
  { name: "Usuários da equipa", starter: "Ilimitados", agencia: "Ilimitados", scale: "Ilimitados" },
  { name: "Aprovação de conteúdo", starter: "Básica (1 nível)", agencia: "Multi-nível", scale: "Multi-nível" },
  { name: "Board operacional", starter: null, agencia: true, scale: true },
  { name: "Briefings", starter: "1 por cliente", agencia: "Ilimitados", scale: "Ilimitados" },
  { name: "Relatórios", starter: null, agencia: "Básico", scale: "Avançado (PDF)" },
  { name: "White-label", starter: null, agencia: null, scale: true },
  { name: "Integrações", starter: null, agencia: null, scale: "Monday + Slack" },
  { name: "Suporte", starter: "E-mail", agencia: "Chat", scale: "Prioritário 4h" },
];

function CellValue({ value }: { value: string | boolean | null }) {
  if (value === null) return <Minus className="w-4 h-4 mx-auto" style={{ color: "rgba(0,0,0,0.2)" }} />;
  if (value === true) return <Check className="w-4 h-4 mx-auto" style={{ color: "#b870fc" }} />;
  return <span className="text-sm" style={{ color: "rgba(0,0,0,0.7)" }}>{value}</span>;
}

export default function Comparison() {
  return (
    <section className="py-24" style={{ background: "#ffffff" }}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-14">
          <h2
            className="font-bold leading-tight mb-3"
            style={{ fontSize: "clamp(28px, 4vw, 40px)", color: "#000000" }}
          >
            Compare os planos
          </h2>
          <p style={{ color: "rgba(0,0,0,0.5)" }}>
            Encontre o plano ideal para o tamanho da sua agência.
          </p>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-2xl" style={{ border: "1px solid rgba(0,0,0,0.08)" }}>
          <table className="w-full" style={{ minWidth: "600px" }}>
            <thead>
              <tr style={{ background: "rgba(184,112,252,0.04)" }}>
                <th className="text-left px-6 py-4 text-sm font-semibold" style={{ color: "rgba(0,0,0,0.5)" }}>
                  Funcionalidade
                </th>
                <th className="text-center px-4 py-4 text-sm font-bold" style={{ color: "#000" }}>
                  Starter
                  <span className="block text-xs font-normal mt-0.5" style={{ color: "rgba(0,0,0,0.4)" }}>R$ 97/mês</span>
                </th>
                <th className="text-center px-4 py-4 text-sm font-bold relative" style={{ color: "#b870fc" }}>
                  Agência
                  <span className="block text-xs font-normal mt-0.5" style={{ color: "rgba(184,112,252,0.7)" }}>R$ 197/mês</span>
                </th>
                <th className="text-center px-4 py-4 text-sm font-bold" style={{ color: "#000" }}>
                  Scale
                  <span className="block text-xs font-normal mt-0.5" style={{ color: "rgba(0,0,0,0.4)" }}>R$ 397/mês</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {features.map((row, i) => (
                <tr
                  key={row.name}
                  style={{ background: i % 2 === 0 ? "#fff" : "rgba(0,0,0,0.015)", borderTop: "1px solid rgba(0,0,0,0.06)" }}
                >
                  <td className="px-6 py-3.5 text-sm font-medium" style={{ color: "rgba(0,0,0,0.75)" }}>
                    {row.name}
                  </td>
                  <td className="px-4 py-3.5 text-center"><CellValue value={row.starter} /></td>
                  <td className="px-4 py-3.5 text-center" style={{ background: "rgba(184,112,252,0.03)" }}>
                    <CellValue value={row.agencia} />
                  </td>
                  <td className="px-4 py-3.5 text-center"><CellValue value={row.scale} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
