"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Copy, Lock } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import batchesPayload from "@/data/batches.json";

export default function HomePage() {
  const [copiedBatch, setCopiedBatch] = useState<string | null>(null);
  const batches = batchesPayload.batches;
  const totalStudents = batches.reduce((acc, b) => acc + b.students.length, 0);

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
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-5xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-teal-700 text-white flex items-center justify-center font-bold text-base shrink-0">
              R
            </div>
            <span className="font-bold text-slate-900 dark:text-slate-100 text-sm sm:text-base truncate">
              RTEC অ্যালামনাই তথ্য ফর্ম
            </span>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8 sm:py-12">
        <div className="max-w-2xl mb-8">
          <p className="text-xs font-semibold text-teal-800 dark:text-teal-400 mb-2">
            {batches.length}টি ব্যাচ • {totalStudents} জন শিক্ষার্থী তালিকাভুক্ত
          </p>
          <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mb-3">
            ব্যাচ অনুযায়ী অ্যালামনাই তথ্য ফর্ম
          </h1>
          <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed">
            আপনার ব্যাচ সিলেক্ট করে তথ্য জমা দিন।{" "}
            <strong className="font-semibold text-slate-900 dark:text-slate-100">
              কোনো লগইন লাগবে না
            </strong>
            , আর এখানে{" "}
            <strong className="font-semibold text-slate-900 dark:text-slate-100">
              কেউ অন্যের তথ্য দেখতে পাবে না
            </strong>
            ।
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {batches.map((b) => (
            <div
              key={b.batchId}
              className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div>
                <p className="text-xs font-semibold text-teal-800 dark:text-teal-400 mb-1.5">
                  {b.shortLabel}
                </p>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-1">
                  {b.label}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
                  {b.departments.length}টি ডিপার্টমেন্ট • {b.students.length} জন
                </p>
              </div>

              <div className="space-y-2">
                <Link
                  href={`/batch/${b.batchId}`}
                  className="w-full min-h-[44px] px-4 rounded-lg bg-teal-700 hover:bg-teal-800 active:scale-[0.99] text-white text-sm font-semibold transition flex items-center justify-center gap-1.5"
                >
                  ফর্ম খুলুন
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => copyLink(b.batchId)}
                  className="w-full min-h-[40px] px-4 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedBatch === b.batchId ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      লিংক কপি হয়েছে
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      লিংক কপি করুন
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex gap-3 items-start text-xs sm:text-sm text-slate-700 dark:text-slate-300">
          <Lock className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong className="font-semibold text-slate-900 dark:text-slate-100">
              আপনার ডাটা সম্পূর্ণ সুরক্ষিত থাকবে।
            </strong>{" "}
            <span className="font-semibold text-teal-900 dark:text-teal-200 bg-teal-50 dark:bg-teal-950/70 px-1.5 py-0.5 rounded">
              ফোন নম্বর, গাইডলাইন বা অন্যান্য তথ্য আরটেকের (RTEC) রেজিস্টার্ড
              ক্যাম্পাস শিক্ষার্থী ছাড়া অন্য কেউ দেখতে পারবে না।
            </span>{" "}
            সাধারণ পাবলিক ভিজিটররা শুধু আপনার{" "}
            <strong className="font-semibold text-slate-900 dark:text-slate-100">
              নাম ও বর্তমান পজিশনের ডেজিগনেশন
            </strong>{" "}
            দেখতে পারবেন।
          </p>
        </div>
      </main>
    </div>
  );
}
