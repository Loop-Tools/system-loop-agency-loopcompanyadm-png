export default function ApprovalMockup() {
  return (
    <div className="w-full bg-white dark:bg-[#111113] rounded-xl border border-gray-100 dark:border-white/8 overflow-hidden shadow-2xl" style={{ fontSize: 11 }}>
      {/* Header */}
      <div className="flex items-center gap-1.5 px-3 py-2 bg-gray-50 dark:bg-white/5 border-b border-gray-100 dark:border-white/8">
        <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
        <div className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
        <div className="w-2.5 h-2.5 rounded-full bg-green-400" />
        <div className="flex-1 ml-2 bg-white dark:bg-white/10 rounded border border-gray-200 dark:border-white/10 px-2 py-0.5 text-gray-400 dark:text-gray-500" style={{ fontSize: 9 }}>
          looptools.io/aprovar/abc123
        </div>
      </div>

      <div className="flex" style={{ height: 240 }}>
        {/* Preview */}
        <div className="flex-1 bg-gray-900 flex items-center justify-center relative overflow-hidden">
          {/* Simulated video/image */}
          <div className="absolute inset-0 bg-gradient-to-br from-violet-900/60 to-purple-900/60" />
          <div className="relative text-center">
            <div className="w-10 h-10 rounded-full bg-white/10 border border-white/20 flex items-center justify-center mx-auto mb-1">
              <div className="w-0 h-0 border-y-4 border-y-transparent border-l-6 border-l-white/70 ml-0.5" />
            </div>
            <p className="text-white/50" style={{ fontSize: 9 }}>Prévia do Conteúdo</p>
          </div>
          {/* Overlay info */}
          <div className="absolute bottom-2 left-2 right-2">
            <div className="bg-black/50 backdrop-blur-sm rounded-lg px-2 py-1.5">
              <p className="text-white font-semibold" style={{ fontSize: 10 }}>Reels — Lançamento Produto X</p>
              <p className="text-white/60" style={{ fontSize: 9 }}>Instagram · 22 Abr · 14:00</p>
            </div>
          </div>
        </div>

        {/* Side panel */}
        <div className="w-40 border-l border-gray-100 dark:border-white/8 flex flex-col p-2.5 gap-2">
          {/* Client */}
          <div>
            <p className="text-gray-400 dark:text-gray-600 uppercase font-semibold mb-1" style={{ fontSize: 8, letterSpacing: 0.8 }}>Cliente</p>
            <div className="flex items-center gap-1.5">
              <div className="w-5 h-5 rounded-full bg-violet-500 flex items-center justify-center text-white font-bold" style={{ fontSize: 8 }}>T</div>
              <span className="text-gray-700 dark:text-gray-300 font-medium">TechCorp</span>
            </div>
          </div>

          {/* Info */}
          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span className="text-gray-400 dark:text-gray-600">Data</span>
              <span className="text-gray-700 dark:text-gray-300">22 Abr</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400 dark:text-gray-600">Hora</span>
              <span className="text-gray-700 dark:text-gray-300">14:00</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400 dark:text-gray-600">Rede</span>
              <span className="text-gray-700 dark:text-gray-300">Instagram</span>
            </div>
          </div>

          {/* Spacer */}
          <div className="flex-1" />

          {/* Action buttons */}
          <div className="space-y-1.5">
            <button className="w-full py-2 rounded-lg bg-emerald-500 text-white font-bold text-center hover:bg-emerald-600 transition-colors" style={{ fontSize: 10 }}>
              ✓ Aprovar
            </button>
            <button className="w-full py-2 rounded-lg bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 font-semibold text-center hover:bg-red-100 dark:hover:bg-red-500/20 transition-colors border border-red-100 dark:border-red-500/20" style={{ fontSize: 10 }}>
              ✗ Não Aprovar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
