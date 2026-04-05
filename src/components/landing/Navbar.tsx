"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import Logo from "@/components/Logo";
import { useSignupModal } from "./LandingWrapper";

export default function Navbar() {
  const openSignup = useSignupModal();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollTo = (id: string) => {
    setMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const navLinks = [
    { label: "Funcionalidades", id: "funcionalidades" },
    { label: "Como Funciona", id: "como-funciona" },
    { label: "Preços", id: "precos" },
    { label: "FAQ", id: "faq" },
  ];

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
      style={
        scrolled
          ? {
              background: "rgba(26,13,44,0.92)",
              backdropFilter: "blur(20px)",
              borderBottom: "1px solid rgba(255,255,255,0.08)",
            }
          : { background: "transparent" }
      }
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Logo className="h-8 w-auto" color="#b870fc" />

          {/* Nav links — desktop */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((item) => (
              <button
                key={item.id}
                onClick={() => scrollTo(item.id)}
                className="text-sm font-medium px-4 py-2 rounded-lg transition-colors"
                style={{ color: "rgba(255,255,255,0.65)" }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.color = "#ffffff";
                  (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.07)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.65)";
                  (e.currentTarget as HTMLButtonElement).style.background = "transparent";
                }}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Right side — desktop */}
          <div className="hidden md:flex items-center gap-2">
            <Link
              href="/login"
              className="text-sm font-medium text-white px-4 py-2 rounded-lg transition-all"
              style={{ border: "1px solid rgba(255,255,255,0.2)" }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLAnchorElement).style.background = "rgba(255,255,255,0.08)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLAnchorElement).style.background = "transparent";
              }}
            >
              Entrar
            </Link>
            <button
              onClick={openSignup}
              className="text-sm font-semibold text-white px-5 py-2 transition-all"
              style={{
                background: "#b870fc",
                borderRadius: "8px",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background = "#a855f7";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background = "#b870fc";
              }}
            >
              Comece Grátis
            </button>
          </div>

          {/* Mobile: hamburger */}
          <button
            className="md:hidden w-9 h-9 flex items-center justify-center rounded-lg transition-colors"
            style={{ color: "rgba(255,255,255,0.8)" }}
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Menu"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu drawer */}
      {menuOpen && (
        <div
          className="md:hidden"
          style={{
            background: "#1a0d2c",
            borderTop: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          <div className="px-4 py-4 space-y-0.5">
            {navLinks.map((item) => (
              <button
                key={item.id}
                onClick={() => scrollTo(item.id)}
                className="block w-full text-left text-sm py-3 px-3 rounded-lg transition-colors font-medium"
                style={{ color: "rgba(255,255,255,0.75)" }}
              >
                {item.label}
              </button>
            ))}
            <div
              className="flex flex-col gap-2 pt-3 mt-2"
              style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }}
            >
              <Link
                href="/login"
                className="text-center text-sm font-medium text-white py-2.5 rounded-lg transition-all"
                style={{ border: "1px solid rgba(255,255,255,0.2)" }}
                onClick={() => setMenuOpen(false)}
              >
                Entrar
              </Link>
              <button
                className="text-center text-sm font-semibold text-white py-2.5 rounded-lg transition-all"
                style={{ background: "#b870fc" }}
                onClick={() => { setMenuOpen(false); openSignup(); }}
              >
                Comece Grátis
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
