export default function OnboardingLoading() {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <div className="h-16 border-b border-border/80" />
      <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-center gap-8 px-4 py-10 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-6">
          <div className="h-3 w-48 animate-pulse rounded-full bg-surface" />
          <div className="h-14 w-80 animate-pulse rounded-2xl bg-surface" />
          <div className="h-12 w-full animate-pulse rounded-full bg-surface" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse rounded-2xl bg-surface" />
            ))}
          </div>
        </div>
        <div className="lg:col-span-6 flex justify-center">
          <div className="h-72 w-full max-w-md animate-pulse rounded-3xl bg-surface" />
        </div>
      </div>
    </div>
  );
}
