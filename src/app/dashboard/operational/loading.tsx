export default function Loading() {
  return (
    <div className="p-4 sm:p-6 animate-pulse">
      <div className="h-8 bg-slate-100 rounded-lg w-48 mb-6" />
      {/* Board skeleton */}
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="bg-white rounded-xl border border-slate-100 overflow-hidden">
            <div className="h-10 bg-slate-50 border-b border-slate-100 px-4 flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-slate-200" />
              <div className="h-4 bg-slate-200 rounded w-32" />
            </div>
            {Array.from({ length: 3 }).map((_, j) => (
              <div key={j} className="flex items-center gap-4 px-4 py-3 border-b border-slate-50">
                <div className="w-4 h-4 bg-slate-100 rounded flex-shrink-0" />
                <div className="flex-1 h-4 bg-slate-100 rounded" />
                <div className="h-6 bg-slate-100 rounded-full w-20 hidden sm:block" />
                <div className="h-4 bg-slate-100 rounded w-16 hidden md:block" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
