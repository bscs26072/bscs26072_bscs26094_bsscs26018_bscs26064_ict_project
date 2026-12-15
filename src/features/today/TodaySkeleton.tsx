import { Skeleton } from '../../components/ui'
import { useT } from '../../hooks/useT'

/* grey shapes in the place of the cards while the first data loads, never a blank page */
export function TodaySkeleton() {
  const t = useT()
  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:items-start" aria-busy="true">
      <p className="sr-only" role="status">
        {t.today.loading}
      </p>
      <div className="space-y-4">
        <div className="card p-5">
          <Skeleton className="mb-4 h-4 w-28" />
          <Skeleton className="mb-4 h-20 w-40" />
          <Skeleton className="mb-4 h-8 w-48 rounded-full" />
          <Skeleton className="mb-2 h-3 w-full" />
          <Skeleton className="h-5 w-3/4" />
        </div>
        <div className="card p-5">
          <Skeleton className="mb-4 h-4 w-32" />
          <div className="grid grid-cols-5 gap-2">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        </div>
        <div className="card p-5">
          <Skeleton className="mb-4 h-4 w-36" />
          <Skeleton className="mb-3 h-2 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </div>
      <div className="space-y-4">
        <div className="card p-5">
          <Skeleton className="mb-4 h-4 w-40" />
          <Skeleton className="mb-3 h-9 w-32" />
          <Skeleton className="h-2.5 w-full" />
        </div>
        <div className="card p-5">
          <Skeleton className="mb-4 h-4 w-28" />
          <Skeleton className="mb-2 h-4 w-full" />
          <Skeleton className="mb-2 h-4 w-5/6" />
          <Skeleton className="h-4 w-4/6" />
        </div>
      </div>
    </div>
  )
}
