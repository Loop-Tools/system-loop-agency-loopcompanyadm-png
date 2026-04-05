"use client";
import { useSignupModal } from "./LandingWrapper";

export default function CTAFinal() {
  const openSignup = useSignupModal();

  return (
    <section
      className="relative overflow-hidden py-32"
      style={{
        background: "linear-gradient(135deg, #b870fc 0%, #9333ea 50%, #7c3aed 100%)",
      }}
    >
      {/* Decorative glow */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none rounded-full"
        style={{
          width: "384px",
          height: "384px",
          background: "rgba(255,255,255,0.1)",
          filter: "blur(100px)",
        }}
      />

      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2
          className="font-bold text-white text-center mb-5"
          style={{ fontSize: "clamp(36px, 5vw, 52px)", lineHeight: 1.1 }}
        >
          Pronto para simplificar a sua agência?
        </h2>
        <p
          className="text-center mb-10 mx-auto"
          style={{
            fontSize: "18px",
            color: "rgba(255,255,255,0.85)",
            maxWidth: "520px",
          }}
        >
          Junte-se a centenas de equipas que já trocaram 4 ferramentas por uma.
        </p>

        <button
          onClick={openSignup}
          className="inline-flex items-center justify-center font-bold rounded-full transition-all hover:scale-[1.04]"
          style={{
            background: "#ffffff",
            color: "#1a0d2c",
            fontSize: "18px",
            paddingTop: "16px",
            paddingBottom: "16px",
            paddingLeft: "40px",
            paddingRight: "40px",
            boxShadow: "0 8px 40px rgba(0,0,0,0.2)",
          }}
        >
          Comece grátis por 14 dias
        </button>

        <p
          className="mt-4 text-center"
          style={{ fontSize: "13px", color: "rgba(255,255,255,0.6)" }}
        >
          14 dias grátis. 7 dias de garantia. Cancele quando quiser.
        </p>
      </div>
    </section>
  );
}
