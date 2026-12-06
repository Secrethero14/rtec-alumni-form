"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Copy,
  GraduationCap,
  Shield,
  Users,
  Wrench,
} from "lucide-react";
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
      <header className="bg-white border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-teal-700 text-white flex items-center justify-center font-bold text-lg">
              R
            </div>
            <div>
              <h1 className="font-bold text-slate-900 text-base sm:text-lg leading-tight">
                RTEC অ্যালামনাই নেটওয়ার্ক
              </h1>
              <p className="text-xs text-slate-500">
                ব্যাচভিত্তিক তথ্য ফর্ম, ডিরেক্টরি ও অ্যাডমিন প্যানেল
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/directory"
              className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-teal-800 bg-teal-50 border border-teal-200 hover:bg-teal-100 transition"
            >
              ডিরেক্টরি
            </Link>
            <Link
              href="/admin"
              className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
            >
              অ্যাডমিন
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8 sm:py-12">
        <div className="max-w-2xl mb-8">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200 mb-3">
            <GraduationCap className="w-3.5 h-3.5" />
            ক্যাম্পাস অ্যালামনাই কানেক্ট
          </span>
          <h2 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight mb-3">
            প্রতিটি ব্যাচের জন্য আলাদা ফর্ম লিংক
          </h2>
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
            যেই ব্যাচের ভাইদের কাছে ফর্ম পাঠাবেন, নিচ থেকে শুধু সেই ব্যাচের
            লিংক কপি করে মেসেঞ্জার বা হোয়াটসঅ্যাপ গ্রুপে দিয়ে দিন। ব্যাচ
            আগে থেকেই সিলেক্ট করা থাকবে, লগইন লাগবে না।
          </p>
        </div>

        {batchesPayload.isDemoData && (
          <div className="mb-7 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-950 flex items-start gap-2.5">
            <Wrench className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              <strong>ডেমো তালিকা সক্রিয়:</strong> বর্তমানে টেস্ট করার জন্য
              নমুনা নাম ও আইডি লোড করা আছে। আপনি ৩টি Excel ফাইল দিলে আসল সব
              ভাইয়ের নাম ও আইডি এখানে যুক্ত হয়ে যাবে।
            </span>
          </div>
        )}

        {/* 3 Batch Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
          {batches.map((b) => (
            <div
              key={b.batchId}
              className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-800 text-xs font-bold">
                    {b.shortLabel}
                  </span>
                  <span className="text-xs text-slate-500 font-mono">
                    /batch/{b.batchId}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-1">
                  {b.label}
                </h3>
                <p className="text-xs text-slate-500 mb-4">
                  {b.departments.length}টি ডিপার্টমেন্ট • {b.students.length} জন
                  শিক্ষার্থী তালিকাভুক্ত
                </p>
              </div>

              <div className="space-y-2">
                <Link
                  href={`/batch/${b.batchId}`}
                  className="w-full py-2.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition flex items-center justify-center gap-1.5"
                >
                  ফর্ম খুলুন
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => copyLink(b.batchId)}
                  className="w-full py-2 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedBatch === b.batchId ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      লিংক কপি হয়েছে!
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

        {/* Directory & Admin Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link
            href="/directory"
            className="group bg-white rounded-3xl border border-slate-200 p-6 hover:border-teal-300 transition shadow-xs"
          >
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center mb-3">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-1 group-hover:text-teal-800">
              সংক্ষিপ্ত অ্যালামনাই তালিকা
            </h3>
            <p className="text-sm text-slate-600">
              বাইরের ভিজিটররা এখানে কেবল নাম, ব্যাচ, ডিপার্টমেন্ট ও বর্তমান
              কর্মস্থল দেখবে। মূল ওয়েবসাইটে আপলোডের পর ক্যাম্পাসের জুনিয়ররা
              সম্পূর্ণ তথ্য দেখতে পারবে।
            </p>
          </Link>

          <Link
            href="/admin"
            className="group bg-white rounded-3xl border border-slate-200 p-6 hover:border-teal-300 transition shadow-xs"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mb-3">
              <Shield className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-1 group-hover:text-teal-800">
              অ্যাডমিন প্যানেল ও ডুপ্লিকেট যাচাই
            </h3>
            <p className="text-sm text-slate-600">
              কোনো পাসওয়ার্ড ছাড়াই এখানে ডুপ্লিকেট এন্ট্রি যাচাই করে ঠিক করা
              এবং সব ডেটা Excel (`.xlsx`) বা CSV হিসেবে ডাউনলোড করে মূল
              ওয়েবসাইটে আপলোড করা যাবে।
            </p>
          </Link>
        </div>
      </main>
    </div>
  );
}
