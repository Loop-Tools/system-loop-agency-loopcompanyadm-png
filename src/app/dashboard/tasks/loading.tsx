export default function Loading() {
  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto animate-pulse">
      <div className="h-8 bg-slate-100 rounded-lg w-32 mb-6" />
      <div className="flex gap-2 mb-4">
        <div className="h-9 bg-slate-100 rounded-lg flex-1 max-w-xs" />
        <div className="h-9 bg-slate-100 rounded-lg w-32" />
        <div className="h-9 bg-slate-100 rounded-lg w-32" />
      </div>
      <div className="bg-white rounded-xl border border-slate-100 overflow-hidden">
        <div className="h-10 bg-slate-50 border-b border-slate-100" />
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 px-4 py-3 border-b border-slate-50">
            <div className="flex-1 h-4 bg-slate-100 rounded w-2/3" />
            <div className="h-4 bg-slate-100 rounded w-24 hidden sm:block" />
            <div className="h-6 bg-slate-100 rounded-full w-20 hidden md:block" />
            <div className="h-4 bg-slate-100 rounded w-16 hidden md:block" />
          </div>
        ))}
      </div>
    </div>
  );
}
