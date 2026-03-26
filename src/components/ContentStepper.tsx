"use client";
import { Check } from "lucide-react";

const STEPS = [
  { label: "Criação",             statuses: ["PENDING", "REJECTED"] },
  { label: "Revisão Interna",     statuses: ["ADMIN_REVIEW", "AWAITING_DATE"] },
  { label: "Revisão do Cliente",  statuses: ["CLIENT_REVIEW", "CLIENT_REJECTED", "CLIENT_APPROVED"] },
  { label: "Aprovado",            statuses: ["APPROVED"] },
  { label: "Agendado",            statuses: ["SCHEDULED"] },
  { label: "Publicado",           statuses: ["PUBLISHED"] },
];

function getStepIndex(status: string): number {
  return STEPS.findIndex((s) => s.statuses.includes(status));
}

export default function ContentStepper({ status }: { status: string }) {
  const currentIndex = getStepIndex(status);

  return (
    <div className="bg-white rounded-xl border border-slate-100 shadow-sm px-4 py-4 overflow-x-auto">
      <div className="flex items-center min-w-max mx-auto w-fit">
        {STEPS.map((step, i) => {
          const isDone = i < currentIndex;
          const isCurrent = i === currentIndex;

          return (
            <div key={step.label} className="flex items-center">
              {/* Step */}
              <div className="flex flex-col items-center gap-1.5">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                    isDone
                      ? "bg-[#e67efa] text-[#1a0d2c]"
                      : isCurrent
                      ? "bg-[#e67efa]/20 border-2 border-[#e67efa] text-[#1a0d2c]"
                      : "bg-slate-100 text-slate-400"
                  }`}
                >
                  {isDone ? <Check className="w-3.5 h-3.5" strokeWidth={3} /> : <span>{i + 1}</span>}
                </div>
                <span
                  className={`text-xs whitespace-nowrap font-medium ${
                    isCurrent ? "text-[#1a0d2c]" : isDone ? "text-slate-500" : "text-slate-300"
                  }`}
                >
                  {step.label}
                </span>
              </div>

              {/* Connector */}
              {i < STEPS.length - 1 && (
                <div
                  className={`h-0.5 w-10 sm:w-14 mx-1 mb-5 rounded-full transition-colors ${
                    i < currentIndex ? "bg-[#e67efa]" : "bg-slate-100"
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
