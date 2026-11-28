export default function HowItWorksLoading() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-10 sm:px-8 lg:px-12">
      <div className="h-40 animate-pulse rounded-3xl bg-surface" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="h-96 animate-pulse rounded-3xl bg-surface lg:col-span-8" />
        <div className="h-72 animate-pulse rounded-3xl bg-surface lg:col-span-4" />
      </div>
    </div>
  );
}
