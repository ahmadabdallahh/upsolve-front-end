import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse bg-[var(--surface-2)]", className)} aria-hidden />;
}

export function PageSkeleton({ label = "Loading page" }: { label?: string }) {
  return (
    <main id="main-content" className="mx-auto grid w-full max-w-7xl gap-8 px-5 py-12 sm:px-8" role="status" aria-label={label}>
      <span className="sr-only">{label}</span>
      <div className="grid gap-3">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-12 w-2/3" />
        <Skeleton className="h-5 w-1/2" />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Skeleton className="h-36" />
        <Skeleton className="h-36" />
        <Skeleton className="h-36" />
      </div>
      <Skeleton className="h-72" />
    </main>
  );
}
