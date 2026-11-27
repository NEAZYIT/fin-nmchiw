export default function Loading() {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <div className="h-16 border-b border-border/80" />
      <div className="flex flex-1 flex-col items-center justify-center px-4">
        <div className="h-56 w-full max-w-md animate-pulse rounded-3xl bg-surface" />
        <div className="mt-8 h-10 w-72 animate-pulse rounded-full bg-surface" />
        <div className="mt-3 h-5 w-80 animate-pulse rounded-full bg-surface" />
        <div className="mt-8 h-12 w-52 animate-pulse rounded-full bg-surface" />
      </div>
    </div>
  );
}
