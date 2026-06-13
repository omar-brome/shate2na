export function SkeletonCard() {
  return (
    <div
      className="animate-pulse overflow-hidden rounded-2xl bg-white shadow-md dark:bg-slate-900"
      aria-hidden="true"
    >
      <div className="h-44 bg-gray-200 dark:bg-slate-700" />
      <div className="space-y-3 p-4">
        <div className="h-5 w-2/3 rounded bg-gray-200 dark:bg-slate-700" />
        <div className="h-4 w-1/2 rounded bg-gray-200 dark:bg-slate-700" />
        <div className="flex items-center justify-between gap-2">
          <div className="h-4 w-20 rounded-full bg-gray-200 dark:bg-slate-700" />
          <div className="flex gap-1.5">
            <div className="h-7 w-7 rounded-full bg-gray-200 dark:bg-slate-700" />
            <div className="h-7 w-7 rounded-full bg-gray-200 dark:bg-slate-700" />
            <div className="h-7 w-7 rounded-full bg-gray-200 dark:bg-slate-700" />
          </div>
        </div>
        <div className="h-2 w-full rounded-full bg-gray-200 dark:bg-slate-700" />
      </div>
    </div>
  );
}

export function SkeletonDetail() {
  return (
    <div className="animate-pulse" aria-hidden="true">
      <div className="h-64 w-full bg-gray-200 dark:bg-slate-700" />
      <div className="space-y-6 p-4">
        <div className="space-y-3">
          <div className="h-8 w-3/4 rounded bg-gray-200 dark:bg-slate-700" />
          <div className="flex gap-2">
            <div className="h-6 w-24 rounded-full bg-gray-200 dark:bg-slate-700" />
            <div className="h-6 w-16 rounded-full bg-gray-200 dark:bg-slate-700" />
          </div>
        </div>

        <div className="space-y-3 rounded-2xl bg-white p-4 shadow-sm dark:bg-slate-900">
          <div className="h-5 w-32 rounded bg-gray-200 dark:bg-slate-700" />
          <div className="h-2 w-full rounded-full bg-gray-200 dark:bg-slate-700" />
          <div className="h-2 w-full rounded-full bg-gray-200 dark:bg-slate-700" />
          <div className="h-4 w-24 rounded bg-gray-200 dark:bg-slate-700" />
        </div>

        <div className="space-y-2">
          <div className="h-4 w-full rounded bg-gray-200 dark:bg-slate-700" />
          <div className="h-4 w-full rounded bg-gray-200 dark:bg-slate-700" />
          <div className="h-4 w-2/3 rounded bg-gray-200 dark:bg-slate-700" />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="h-10 rounded-full bg-gray-200 dark:bg-slate-700" />
          <div className="h-10 rounded-full bg-gray-200 dark:bg-slate-700" />
          <div className="h-10 rounded-full bg-gray-200 dark:bg-slate-700" />
          <div className="h-10 rounded-full bg-gray-200 dark:bg-slate-700" />
        </div>

        <div className="h-48 w-full rounded-2xl bg-gray-200 dark:bg-slate-700" />

        <div className="space-y-3">
          <div className="h-28 rounded-2xl bg-gray-200 dark:bg-slate-700" />
          <div className="h-28 rounded-2xl bg-gray-200 dark:bg-slate-700" />
        </div>
      </div>
    </div>
  );
}
