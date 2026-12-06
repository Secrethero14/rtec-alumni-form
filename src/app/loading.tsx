"use client";

import React, { useEffect, useState } from "react";

function toBanglaDigits(num: number): string {
  const digits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return String(num).replace(/\d/g, (d) => digits[Number(d)]);
}

export default function Loading() {
  const [percent, setPercent] = useState(1);

  useEffect(() => {
    const timer = setInterval(() => {
      setPercent((prev) => {
        if (prev >= 92) return 92;
        if (prev >= 75) return prev + 1;
        if (prev >= 45) return prev + 2;
        return prev + 4;
      });
    }, 120);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 select-none">
      <div className="w-full max-w-xs flex flex-col items-center gap-3 text-center">
        <div className="relative flex items-center justify-center">
          <div
            aria-hidden="true"
            className="w-10 h-10 rounded-full border-2 border-slate-200 dark:border-slate-800 border-t-teal-700 dark:border-t-teal-400 animate-spin"
          />
          <span className="absolute text-[10px] font-bold text-slate-600 dark:text-slate-300 tabular-nums">
            {toBanglaDigits(percent)}%
          </span>
        </div>

        <div className="w-40 h-1 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-teal-700 dark:bg-teal-500 transition-all duration-150"
            style={{ width: `${percent}%` }}
          />
        </div>

        <div className="space-y-0.5">
          <p className="text-[11px] font-semibold tracking-widest uppercase text-slate-300 dark:text-slate-700">
            RTEC ALUMNI
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            লোড হচ্ছে, একটু অপেক্ষা করুন... ({toBanglaDigits(percent)}%)
          </p>
        </div>
      </div>
    </div>
  );
}
