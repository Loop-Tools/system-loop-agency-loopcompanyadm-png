export default function Loading() {
  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto animate-pulse">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="h-8 bg-slate-100 rounded-lg w-36" />
        <div className="h-9 bg-slate-100 rounded-lg w-36" />
      </div>

      {/* Client tabs */}
      <div className="flex gap-2 mb-4 overflow-hidden">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-8 bg-slate-100 rounded-full w-24 flex-shrink-0" />
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-4">
        <div className="h-9 bg-slate-100 rounded-lg flex-1 max-w-xs" />
        <div className="h-9 bg-slate-100 rounded-lg w-32" />
      </div>

      {/* Table rows */}
      <div className="bg-white rounded-xl border border-slate-100 overflow-hidden">
        <div className="h-10 bg-slate-50 border-b border-slate-100" />
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 px-4 py-3 border-b border-slate-50">
            <div className="w-10 h-10 rounded-lg bg-slate-100 flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-slate-100 rounded w-2/3" />
              <div className="h-3 bg-slate-100 rounded w-1/3" />
            </div>
            <div className="h-6 bg-slate-100 rounded-full w-20 hidden sm:block" />
            <div className="h-4 bg-slate-100 rounded w-16 hidden md:block" />
          </div>
        ))}
      </div>
    </div>
  );
}
