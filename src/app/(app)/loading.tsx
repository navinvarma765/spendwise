export default function Loading() {
  return (
    <div className="animate-pulse space-y-6" role="status" aria-label="Loading">
      <div className="h-7 w-48 rounded-lg bg-white/10" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="card h-24" />
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="card h-80 xl:col-span-2" />
        <div className="card h-80" />
      </div>
      <span className="sr-only">Loading</span>
    </div>
  );
}
