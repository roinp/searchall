/** Loading placeholder shaped like a result card. */
export function CardSkeleton() {
  return (
    <div aria-hidden="true" className="overflow-hidden rounded-[28px] bg-navy-900 shadow-[0_10px_40px_-18px_rgba(15,23,42,0.25)] ring-1 ring-white/10">
      <div className="skeleton aspect-[4/3]" />
      <div className="space-y-3 p-5">
        <div className="flex gap-1.5">
          <div className="skeleton h-6 w-14 rounded-full" />
          <div className="skeleton h-6 w-20 rounded-full" />
        </div>
        <div className="skeleton h-3.5 w-3/4 rounded-full" />
        <div className="skeleton h-3.5 w-1/2 rounded-full" />
        <div className="skeleton h-16 rounded-2xl" />
        <div className="grid grid-cols-2 gap-2">
          <div className="skeleton h-12 rounded-2xl" />
          <div className="skeleton h-12 rounded-2xl" />
        </div>
        <div className="skeleton h-12 rounded-2xl" />
      </div>
    </div>
  );
}
