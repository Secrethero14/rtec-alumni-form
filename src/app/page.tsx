"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Copy, GraduationCap, ShieldCheck } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import batchesPayload from "@/data/batches.json";

export default function HomePage() {
  const [copiedBatch, setCopiedBatch] = useState<string | null>(null);
  const batches = batchesPayload.batches;

  const copyLink = async (batchId: string) => {
    const url = `${window.location.origin}/batch/${batchId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedBatch(batchId);
      setTimeout(() => setCopiedBatch(null), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-5xl mx-auto px-3 sm:px-4 py-3.5 sm:py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-teal-700 text-white flex items-center justify-center font-bold text-base sm:text-lg shrink-0">
              R
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-slate-900 dark:text-slate-100 text-sm sm:text-lg leading-tight truncate">
                RTEC অ্যালামনাই তথ্য সংগ্রহ
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                ব্যাচভিত্তিক তথ্য ফর্ম
              </p>
            </div>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-3 sm:px-4 py-6 sm:py-12">
        <div className="max-w-2xl mb-7 sm:mb-8">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 dark:bg-teal-950 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800 mb-3">
            <GraduationCap className="w-3.5 h-3.5" />
            RTEC ক্যাম্পাস অ্যালামনাই
          </span>
          <h2 className="text-2xl sm:text-4xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mb-2.5">
            আপনার ব্যাচ অনুযায়ী ফর্ম পূরণ করুন
          </h2>
          <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed">
            নিচ থেকে আপনার ব্যাচ সিলেক্ট করে মাত্র ১-২ মিনিটে তথ্য দিন। কোনো
            লগইন লাগবে না।
          </p>
        </div>

        {/* 3 Batch Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {batches.map((b) => (
            <div
              key={b.batchId}
              className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950 text-teal-800 dark:text-teal-300 text-xs font-bold">
                    {b.shortLabel}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-1">
                  {b.label}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                  {b.departments.length}টি ডিপার্টমেন্ট • {b.students.length} জন
                  শিক্ষার্থী তালিকাভুক্ত
                </p>
              </div>

              <div className="space-y-2">
                <Link
                  href={`/batch/${b.batchId}`}
                  className="w-full py-2.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition flex items-center justify-center gap-1.5"
                >
                  ফর্ম পূরণ করুন
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => copyLink(b.batchId)}
                  className="w-full py-2 px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedBatch === b.batchId ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      লিংক কপি হয়েছে!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      ব্যাচ লিংক কপি করুন
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="p-4 rounded-2xl bg-teal-50/70 dark:bg-teal-950/40 border border-teal-200/80 dark:border-teal-800/80 flex gap-3 items-start text-xs sm:text-sm text-teal-950 dark:text-teal-100">
          <ShieldCheck className="w-5 h-5 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>তথ্যের গোপনীয়তা:</strong> এখানে দেওয়া কোনো তথ্য অন্য
            ব্যবহারকারীরা দেখতে পারবে না। মূল ওয়েবসাইটে প্রকাশের পর বাইরের মানুষ
            শুধু নাম, ডিপার্টমেন্ট ও বর্তমান কর্মস্থল দেখবে; ফোন নম্বর, ব্লাড
            গ্রুপ, গাইডলাইন ও রিভিউ কেবল RTEC ক্যাম্পাসের জুনিয়রদের জন্য সংরক্ষিত
            থাকবে।
          </p>
        </div>
      </main>
    </div>
  );
}
