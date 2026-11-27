export default function PreparingLoading() {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <div className="h-20" />
      <div className="mx-auto w-full max-w-[1440px] space-y-6 px-5 py-6 sm:px-10">
        <div className="h-12 w-96 animate-pulse rounded-2xl bg-surface" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-96 animate-pulse rounded-3xl bg-surface lg:col-span-6" />
          <div className="h-96 animate-pulse rounded-3xl bg-surface lg:col-span-6" />
        </div>
      </div>
    </div>
  );
}
