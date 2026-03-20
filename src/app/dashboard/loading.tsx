export default function Loading() {
  return (
    <div className="p-4 sm:p-8 max-w-5xl mx-auto animate-pulse">
      {/* Greeting */}
      <div className="h-8 bg-slate-100 rounded-lg w-48 mb-8" />

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-white rounded-xl border border-slate-100 p-5">
            <div className="h-4 bg-slate-100 rounded w-20 mb-3" />
            <div className="h-8 bg-slate-100 rounded w-12" />
          </div>
        ))}
      </div>

      {/* Recent content */}
      <div className="bg-white rounded-xl border border-slate-100 p-6">
        <div className="h-5 bg-slate-100 rounded w-40 mb-4" />
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 py-3 border-t border-slate-50">
            <div className="w-10 h-10 rounded-lg bg-slate-100 flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-slate-100 rounded w-3/4" />
              <div className="h-3 bg-slate-100 rounded w-1/2" />
            </div>
            <div className="h-6 bg-slate-100 rounded-full w-20 flex-shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}
