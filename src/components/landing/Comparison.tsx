import { X, Check } from "lucide-react";

const withoutLoop = [
  { text: "Monday.com para tarefas", cost: "$9/utilizador/mês" },
  { text: "Planable para conteúdo", cost: "$33/mês" },
  { text: "Emails para aprovação", cost: "confusão garantida" },
  { text: "Planilhas para organizar", cost: "sem controlo" },
];

const withLoop = [
  { text: "Operacional integrado — kanban, tarefas, prazos" },
  { text: "Conteúdo e aprovação — tudo num só lugar" },
  { text: "Cliente aprova com link — sem conta necessária" },
  { text: "Publicação automática — nas redes sociais" },
];

export default function Comparison() {
  return (
    <section className="py-24" style={{ background: "#ffffff" }}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-14">
          <h2
            className="font-bold leading-tight mb-3"
            style={{ fontSize: "clamp(28px, 4vw, 40px)", color: "#000000" }}
          >
            Loop Tools vs. múltiplas ferramentas
          </h2>
          <p style={{ color: "rgba(0,0,0,0.5)" }}>Compare e decida você mesmo.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Without Loop */}
          <div
            className="p-8 rounded-2xl"
            style={{
              background: "rgba(239,68,68,0.04)",
              border: "1px solid rgba(239,68,68,0.15)",
              borderRadius: "16px",
            }}
          >
            <div className="flex items-center gap-3 mb-6">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                style={{ background: "rgba(239,68,68,0.1)" }}
              >
                <X className="w-4 h-4" style={{ color: "#ef4444" }} />
              </div>
              <p className="font-bold" style={{ color: "#000" }}>
                Sem Loop Tools
              </p>
            </div>

            <div className="space-y-3 mb-6">
              {withoutLoop.map((item) => (
                <div key={item.text} className="flex items-center gap-3">
                  <X className="w-3.5 h-3.5 flex-shrink-0" style={{ color: "#ef4444" }} />
                  <span className="text-sm flex-1" style={{ color: "rgba(0,0,0,0.7)" }}>
                    {item.text}
                  </span>
                  <span className="text-xs font-semibold flex-shrink-0" style={{ color: "#ef4444" }}>
                    {item.cost}
                  </span>
                </div>
              ))}
            </div>

            <div
              className="rounded-lg p-3 text-center"
              style={{ background: "rgba(239,68,68,0.08)", borderRadius: "8px" }}
            >
              <p className="font-bold" style={{ color: "#ef4444", fontSize: "18px" }}>
                +R$ 200/mês, 4 ferramentas diferentes
              </p>
            </div>
          </div>

          {/* With Loop */}
          <div
            className="p-8 rounded-2xl"
            style={{
              background: "rgba(184,112,252,0.04)",
              border: "1px solid rgba(184,112,252,0.2)",
              borderRadius: "16px",
            }}
          >
            <div className="flex items-center gap-3 mb-6">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                style={{ background: "rgba(184,112,252,0.15)" }}
              >
                <Check className="w-4 h-4" style={{ color: "#b870fc" }} />
              </div>
              <p className="font-bold" style={{ color: "#000" }}>
                Com Loop Tools
              </p>
            </div>

            <div className="space-y-3 mb-6">
              {withLoop.map((item) => (
                <div key={item.text} className="flex items-center gap-3">
                  <Check className="w-3.5 h-3.5 flex-shrink-0" style={{ color: "#b870fc" }} />
                  <span className="text-sm" style={{ color: "rgba(0,0,0,0.7)" }}>
                    {item.text}
                  </span>
                </div>
              ))}
            </div>

            <div
              className="rounded-lg p-3 text-center"
              style={{ background: "rgba(184,112,252,0.1)", borderRadius: "8px" }}
            >
              <p className="font-bold" style={{ color: "#b870fc", fontSize: "18px" }}>
                R$ 19,90/mês, 1 ferramenta
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
