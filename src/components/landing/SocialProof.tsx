"use client";
import { useEffect, useRef, useState } from "react";

const metrics = [
  { target: 500, prefix: "+", suffix: "", label: "Conteúdos aprovados" },
  { target: 50,  prefix: "+", suffix: "", label: "Agências ativas" },
  { target: 4.9, prefix: "",  suffix: "★", label: "Satisfação dos clientes", isFloat: true },
  { target: 1,   prefix: "",  suffix: "", label: "Ferramenta para tudo" },
];

function useCountUp(target: number, isFloat = false, active: boolean) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!active) return;
    const duration = 1200;
    const steps = 60;
    const increment = target / steps;
    let current = 0;
    let step = 0;
    const timer = setInterval(() => {
      step++;
      current += increment;
      if (step >= steps) {
        setValue(target);
        clearInterval(timer);
      } else {
        setValue(isFloat ? parseFloat(current.toFixed(1)) : Math.floor(current));
      }
    }, duration / steps);
    return () => clearInterval(timer);
  }, [active, target, isFloat]);
  return value;
}

function MetricItem({
  metric,
  active,
  last,
}: {
  metric: typeof metrics[0];
  active: boolean;
  last: boolean;
}) {
  const value = useCountUp(metric.target, metric.isFloat, active);
  return (
    <div
      className="text-center py-8 px-6 relative"
      style={
        !last
          ? { borderRight: "1px solid rgba(0,0,0,0.08)" }
          : {}
      }
    >
      <p
        className="font-bold mb-1"
        style={{
          fontSize: "clamp(32px, 4vw, 44px)",
          color: "#1a0d2c",
          lineHeight: 1.1,
        }}
      >
        {metric.prefix}
        {metric.isFloat ? value.toFixed(1) : value}
        {metric.suffix}
      </p>
      <p className="text-sm mt-1" style={{ color: "rgba(0,0,0,0.5)" }}>
        {metric.label}
      </p>
    </div>
  );
}

export default function SocialProof() {
  const [active, setActive] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setActive(true);
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="py-20" style={{ background: "#ffffff" }}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <p
          className="text-center text-sm uppercase tracking-widest mb-12"
          style={{ color: "rgba(0,0,0,0.45)" }}
        >
          Usado por agências e freelancers no Brasil e Portugal
        </p>
        <div ref={ref} className="grid grid-cols-2 lg:grid-cols-4">
          {metrics.map((metric, i) => (
            <MetricItem
              key={metric.label}
              metric={metric}
              active={active}
              last={i === metrics.length - 1}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
