export default function Loading() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 select-none">
      <div className="flex flex-col items-center gap-3 text-center">
        <div
          aria-hidden="true"
          className="w-8 h-8 rounded-full border-2 border-slate-200 dark:border-slate-800 border-t-teal-700 dark:border-t-teal-400 animate-spin"
        />
        <div className="space-y-0.5">
          <p className="text-xs font-semibold tracking-widest uppercase text-slate-300 dark:text-slate-700">
            RTEC ALUMNI
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            লোড হচ্ছে, একটু অপেক্ষা করুন...
          </p>
        </div>
      </div>
    </div>
  );
}
