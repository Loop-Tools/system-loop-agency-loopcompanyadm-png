export default function OperationalMockup() {
  const groups = [
    {
      name: "Planejamento",
      color: "#7C3AED",
      bg: "bg-violet-500",
      tasks: [
        { name: "Estratégia de conteúdo Q2", person: "A", date: "15 Abr", status: "Em Progresso", sc: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300" },
        { name: "Briefing campanha verão", person: "M", date: "18 Abr", status: "Concluído", sc: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300" },
      ],
    },
    {
      name: "Design Gráfico",
      color: "#EC4899",
      bg: "bg-pink-500",
      tasks: [
        { name: "Posts Instagram — Cliente A", person: "C", date: "20 Abr", status: "Em Aprovação", sc: "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300" },
        { name: "Stories promocionais", person: "R", date: "22 Abr", status: "Pendente", sc: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300" },
      ],
    },
    {
      name: "Captação",
      color: "#0EA5E9",
      bg: "bg-sky-500",
      tasks: [
        { name: "Shooting produto TechCorp", person: "L", date: "25 Abr", status: "Em Progresso", sc: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300" },
      ],
    },
  ];

  const clients = ["TechCorp", "ModaBrand", "StartupXYZ", "Foodie+", "GreenCo"];
  const avatarColors = ["bg-violet-500", "bg-pink-500", "bg-sky-500", "bg-emerald-500", "bg-orange-500"];

  return (
    <div className="w-full bg-white dark:bg-[#111113] rounded-xl border border-gray-100 dark:border-white/8 overflow-hidden shadow-2xl" style={{ fontSize: 11 }}>
      {/* Browser chrome */}
      <div className="flex items-center gap-1.5 px-3 py-2 bg-gray-50 dark:bg-white/5 border-b border-gray-100 dark:border-white/8">
        <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
        <div className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
        <div className="w-2.5 h-2.5 rounded-full bg-green-400" />
        <div className="flex-1 ml-2 bg-white dark:bg-white/10 rounded border border-gray-200 dark:border-white/10 px-2 py-0.5 text-gray-400 dark:text-gray-500" style={{ fontSize: 9 }}>
          app.looptools.io/operacional
        </div>
      </div>

      <div className="flex" style={{ height: 260 }}>
        {/* Sidebar */}
        <div className="w-28 border-r border-gray-100 dark:border-white/8 bg-gray-50/50 dark:bg-white/3 flex-shrink-0 py-2">
          <div className="px-2 mb-2 text-gray-400 dark:text-gray-600 font-semibold uppercase" style={{ fontSize: 8, letterSpacing: 1 }}>Clientes</div>
          {clients.map((c, i) => (
            <div key={c} className={`flex items-center gap-1.5 px-2 py-1.5 cursor-pointer rounded mx-1 ${i === 0 ? "bg-violet-50 dark:bg-violet-500/10" : "hover:bg-gray-100 dark:hover:bg-white/5"}`}>
              <div className={`w-4 h-4 rounded-md ${avatarColors[i]} flex items-center justify-center text-white font-bold`} style={{ fontSize: 8 }}>
                {c[0]}
              </div>
              <span className={`truncate ${i === 0 ? "text-violet-700 dark:text-violet-400 font-semibold" : "text-gray-600 dark:text-gray-400"}`}>{c}</span>
            </div>
          ))}
        </div>

        {/* Board */}
        <div className="flex-1 overflow-auto py-2 px-2">
          {/* Column headers */}
          <div className="flex items-center gap-1 mb-2 px-1 text-gray-400 dark:text-gray-600 font-semibold uppercase" style={{ fontSize: 8, letterSpacing: 0.8 }}>
            <div className="flex-1 pl-2">Elemento</div>
            <div className="w-12 text-center">Pessoa</div>
            <div className="w-16 text-center">Data</div>
            <div className="w-20 text-center">Status</div>
          </div>

          {groups.map((group) => (
            <div key={group.name} className="mb-2">
              {/* Group header */}
              <div className="flex items-center gap-1.5 mb-1 px-1">
                <div className="w-2 h-2 rounded-sm flex-shrink-0" style={{ background: group.color }} />
                <span className="font-bold text-gray-700 dark:text-gray-300">{group.name}</span>
                <span className="text-gray-400 dark:text-gray-600">({group.tasks.length})</span>
              </div>
              {group.tasks.map((task) => (
                <div key={task.name} className="flex items-center gap-1 px-1 py-1.5 rounded hover:bg-gray-50 dark:hover:bg-white/5 border-b border-gray-50 dark:border-white/5">
                  <div className="flex-1 flex items-center gap-1 min-w-0">
                    <div className="w-0.5 h-3 rounded-full flex-shrink-0" style={{ background: group.color }} />
                    <span className="truncate text-gray-700 dark:text-gray-300">{task.name}</span>
                  </div>
                  <div className="w-12 flex justify-center">
                    <div className={`w-5 h-5 rounded-full ${group.bg} flex items-center justify-center text-white font-bold`} style={{ fontSize: 8 }}>
                      {task.person}
                    </div>
                  </div>
                  <div className="w-16 text-center text-gray-500 dark:text-gray-500">{task.date}</div>
                  <div className="w-20 flex justify-center">
                    <span className={`px-1.5 py-0.5 rounded-full font-medium ${task.sc}`} style={{ fontSize: 9 }}>
                      {task.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
