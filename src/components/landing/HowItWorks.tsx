"use client";
import { useEffect, useRef, useState } from "react";

const steps = [
  {
    number: "01",
    title: "Organize a operação",
    description: "Crie tarefas, atribua à equipa e acompanhe no kanban",
  },
  {
    number: "02",
    title: "Crie o conteúdo",
    description: "Adicione textos, imagens e vídeos para cada cliente",
  },
  {
    number: "03",
    title: "Obtenha aprovação",
    description: "Revisão interna e depois o cliente aprova",
  },
  {
    number: "04",
    title: "Publique automaticamente",
    description: "O conteúdo vai ao ar na data e hora programados",
  },
];

export default function HowItWorks() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="como-funciona"
      className="py-24"
      style={{ background: "#ffffff" }}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-20">
          <span
            className="inline-block text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full mb-6"
            style={{
              background: "rgba(184,112,252,0.12)",
              color: "#b870fc",
              border: "1px solid rgba(184,112,252,0.25)",
            }}
          >
            Como Funciona
          </span>
          <h2
            className="font-bold leading-tight"
            style={{ fontSize: "clamp(36px, 4.5vw, 48px)", color: "#000000" }}
          >
            De zero a publicado em 4 passos
          </h2>
        </div>

        {/* Steps */}
        <div ref={ref} className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-0 relative">
          {/* Horizontal connector line — desktop */}
          <div
            className="hidden lg:block absolute top-[20px] left-[12.5%] right-[12.5%] h-px pointer-events-none"
            style={{ background: "rgba(184,112,252,0.2)" }}
          />

          {steps.map((step, i) => (
            <div
              key={step.number}
              className={`relative transition-all duration-700 ease-out lg:px-8 ${
                visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
              }`}
              style={{ transitionDelay: `${i * 150}ms` }}
            >
              {/* Big background number */}
              <div
                className="absolute -top-6 left-0 select-none pointer-events-none font-extrabold leading-none"
                style={{
                  fontSize: "clamp(80px, 10vw, 100px)",
                  color: "rgba(184,112,252,0.1)",
                }}
                aria-hidden
              >
                {step.number}
              </div>

              {/* Dot */}
              <div
                className="relative w-10 h-10 rounded-full flex items-center justify-center mb-6 text-sm font-bold z-10"
                style={{
                  background: "rgba(184,112,252,0.1)",
                  border: "2px solid rgba(184,112,252,0.3)",
                  color: "#b870fc",
                }}
              >
                {i + 1}
              </div>

              <h3
                className="font-bold mb-2"
                style={{ fontSize: "18px", color: "#000000" }}
              >
                {step.title}
              </h3>
              <p style={{ fontSize: "14px", color: "rgba(0,0,0,0.55)", lineHeight: "1.6" }}>
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
