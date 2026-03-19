"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

export default function Navbar() {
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

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? "bg-white/90 backdrop-blur-md shadow-sm" : "bg-transparent"}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-purple-700 flex items-center justify-center shadow-md">
              <span className="text-white font-bold text-sm">L</span>
            </div>
            <span className="font-bold text-xl text-gray-900">Loop Tools</span>
          </div>

          <nav className="hidden md:flex items-center gap-8">
            {[
              { label: "Funcionalidades", id: "funcionalidades" },
              { label: "Como Funciona", id: "como-funciona" },
              { label: "Preços", id: "precos" },
              { label: "FAQ", id: "faq" },
            ].map((item) => (
              <button key={item.id} onClick={() => scrollTo(item.id)}
                className="text-sm text-gray-600 hover:text-violet-700 transition-colors font-medium">
                {item.label}
              </button>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <Link href="/login"
              className="text-sm font-medium text-gray-700 hover:text-violet-700 px-4 py-2 rounded-lg border border-gray-200 hover:border-violet-300 transition-all">
              Entrar
            </Link>
            <Link href="/login"
              className="text-sm font-semibold text-white px-5 py-2 rounded-lg bg-gradient-to-r from-violet-600 to-purple-700 hover:from-violet-700 hover:to-purple-800 transition-all shadow-md shadow-violet-200">
              Começar Grátis
            </Link>
          </div>

          <button className="md:hidden p-2 text-gray-600" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden bg-white border-t border-gray-100 shadow-lg">
          <div className="px-4 py-4 space-y-1">
            {[
              { label: "Funcionalidades", id: "funcionalidades" },
              { label: "Como Funciona", id: "como-funciona" },
              { label: "Preços", id: "precos" },
              { label: "FAQ", id: "faq" },
            ].map((item) => (
              <button key={item.id} onClick={() => scrollTo(item.id)}
                className="block w-full text-left text-sm text-gray-700 py-3 border-b border-gray-50 font-medium">
                {item.label}
              </button>
            ))}
            <div className="flex flex-col gap-2 pt-3">
              <Link href="/login" className="text-center text-sm font-medium text-gray-700 py-2.5 rounded-lg border border-gray-200">Entrar</Link>
              <Link href="/login" className="text-center text-sm font-semibold text-white py-2.5 rounded-lg bg-gradient-to-r from-violet-600 to-purple-700">Começar Grátis</Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
