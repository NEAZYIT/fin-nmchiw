export default function PlanLoading() {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <div className="h-20" />
      <div className="mx-auto grid w-full max-w-[1600px] flex-1 grid-cols-1 gap-5 px-6 pb-6 lg:grid-cols-12">
        <div className="h-[78vh] animate-pulse rounded-[22px] bg-surface lg:col-span-3" />
        <div className="h-[78vh] animate-pulse rounded-[22px] bg-surface lg:col-span-5" />
        <div className="h-[78vh] animate-pulse rounded-[22px] bg-surface lg:col-span-4" />
      </div>
    </div>
  );
}
