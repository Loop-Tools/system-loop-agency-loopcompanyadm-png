export default function ContentMockup() {
  const clients = ["TechCorp", "ModaBrand", "StartupXYZ"];
  const contents = [
    {
      type: "Reels",
      title: "Lançamento Produto X — Campanha Verão",
      status: "Aprovado",
      sc: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
      date: "22 Abr · 14:00",
      network: "IG",
      nc: "bg-gradient-to-br from-pink-500 to-orange-400",
      thumb: "bg-gradient-to-br from-violet-400 to-purple-600",
    },
    {
      type: "Carrossel",
      title: "5 Dicas de Produtividade para Empreendedores",
      status: "Em Revisão",
      sc: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
      date: "24 Abr · 09:00",
      network: "FB",
      nc: "bg-blue-600",
      thumb: "bg-gradient-to-br from-sky-400 to-blue-600",
    },
    {
      type: "Post",
      title: "Novidade: Feature exclusiva disponível já",
      status: "Pendente",
      sc: "bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-gray-400",
      date: "26 Abr · 11:00",
      network: "LI",
      nc: "bg-sky-700",
      thumb: "bg-gradient-to-br from-emerald-400 to-teal-600",
    },
  ];

  return (
    <div className="w-full bg-white dark:bg-[#111113] rounded-xl border border-gray-100 dark:border-white/8 overflow-hidden shadow-2xl" style={{ fontSize: 11 }}>
      {/* Browser chrome */}
      <div className="flex items-center gap-1.5 px-3 py-2 bg-gray-50 dark:bg-white/5 border-b border-gray-100 dark:border-white/8">
        <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
        <div className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
        <div className="w-2.5 h-2.5 rounded-full bg-green-400" />
        <div className="flex-1 ml-2 bg-white dark:bg-white/10 rounded border border-gray-200 dark:border-white/10 px-2 py-0.5 text-gray-400 dark:text-gray-500" style={{ fontSize: 9 }}>
          app.looptools.io/conteudos
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100 dark:border-white/8">
        <div className="flex gap-0.5">
          {clients.map((c, i) => (
            <div key={c} className={`px-2.5 py-1 rounded-md font-medium ${i === 0 ? "bg-violet-100 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300" : "text-gray-500 dark:text-gray-500 hover:bg-gray-50 dark:hover:bg-white/5"}`}>
              {c} {i === 0 && <span className="ml-1 bg-violet-200 dark:bg-violet-500/30 text-violet-700 dark:text-violet-300 px-1 rounded-full" style={{ fontSize: 9 }}>3</span>}
            </div>
          ))}
        </div>
        <div className="flex items-center gap-0.5 bg-violet-600 text-white px-2 py-1 rounded-md font-semibold cursor-pointer hover:bg-violet-700">
          <span style={{ fontSize: 12 }}>+</span> <span>Novo</span>
        </div>
      </div>

      {/* Content list */}
      <div className="p-2 space-y-1.5">
        {contents.map((item) => (
          <div key={item.title} className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5 border border-gray-50 dark:border-white/5 cursor-pointer group">
            {/* Thumbnail */}
            <div className={`w-10 h-10 rounded-lg flex-shrink-0 ${item.thumb} flex items-center justify-center`}>
              <div className="w-3 h-3 rounded-sm bg-white/30" />
            </div>
            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 mb-0.5">
                <span className="bg-gray-100 dark:bg-white/10 text-gray-500 dark:text-gray-400 px-1.5 py-0.5 rounded font-medium" style={{ fontSize: 9 }}>{item.type}</span>
                <span className={`px-1.5 py-0.5 rounded-full font-medium ${item.sc}`} style={{ fontSize: 9 }}>{item.status}</span>
              </div>
              <p className="text-gray-700 dark:text-gray-300 truncate font-medium">{item.title}</p>
            </div>
            {/* Right */}
            <div className="flex items-center gap-2 flex-shrink-0">
              <span className="text-gray-400 dark:text-gray-600">{item.date}</span>
              <div className={`w-5 h-5 rounded-full ${item.nc} flex items-center justify-center text-white font-bold`} style={{ fontSize: 7 }}>{item.network}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
