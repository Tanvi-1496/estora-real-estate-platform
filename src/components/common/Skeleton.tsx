import { ui } from '../../utils/constants'

export function PropertyCardSkeleton() {
  return (
    <div className={`${ui.panel} overflow-hidden animate-pulse`}>
      <div className="aspect-[1.69] bg-line" />
      <div className="space-y-3 p-4 sm:p-5">
        <div className="flex justify-between gap-2">
          <div className="h-3.5 w-28 rounded bg-line" />
          <div className="h-4 w-20 rounded bg-line" />
        </div>
        <div className="h-6 w-3/4 rounded bg-line" />
        <div className="h-4 w-1/2 rounded bg-line" />
        <div className="h-10 border-y border-line bg-ivory/60" />
        <div className="h-5 w-28 rounded bg-line" />
      </div>
    </div>
  )
}

export function PropertyGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <PropertyCardSkeleton key={i} />
      ))}
    </div>
  )
}
