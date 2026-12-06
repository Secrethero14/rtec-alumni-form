"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Briefcase, GraduationCap, Search, ShieldCheck } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import batchesPayload from "@/data/batches.json";
import type { PublicAlumniRecord } from "@/types/alumni";

export default function DirectoryPage() {
  const [records, setRecords] = useState<PublicAlumniRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [batchFilter, setBatchFilter] = useState("all");
  const [deptFilter, setDeptFilter] = useState("all");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/submissions?mode=public");
        const data = await res.json();
        setRecords(data.records || []);
      } catch {
        setRecords([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const allDepartments = useMemo(() => {
    const set = new Set<string>();
    for (const b of batchesPayload.batches) {
      for (const d of b.departments) set.add(d);
    }
    for (const r of records) {
      if (r.department) set.add(r.department);
    }
    return Array.from(set).sort();
  }, [records]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (batchFilter !== "all" && r.batchId !== batchFilter) return false;
      if (deptFilter !== "all" && r.department !== deptFilter) return false;
      if (!q) return true;
      const hay = [r.name, r.department, r.currentCompany, r.currentPosition]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [records, batchFilter, deptFilter, search]);

  const batchLabel = (batchId: string) => {
    const found = batchesPayload.batches.find((b) => b.batchId === batchId);
    return found?.shortLabel || `ব্যাচ ${batchId}`;
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-5xl mx-auto px-3 sm:px-4 py-3.5 sm:py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/"
              className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline"
            >
              ← হোম পেজ
            </Link>
            <h1 className="text-lg sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
              অ্যালামনাই তালিকা (সংক্ষিপ্ত ভিউ)
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/admin"
              className="px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              ডাটা ও Excel ডাউনলোড →
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-3 sm:px-4 py-5 sm:py-6">
        <div className="mb-5 p-3.5 sm:p-4 rounded-2xl bg-teal-50/70 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 flex items-start gap-3 text-xs sm:text-sm text-teal-950 dark:text-teal-100">
          <ShieldCheck className="w-5 h-5 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
          <p>
            প্রাইভেসির কারণে এখানে শুধুমাত্র{" "}
            <strong>নাম, ব্যাচ, ডিপার্টমেন্ট ও বর্তমান কর্মস্থল</strong>{" "}
            দেখানো হচ্ছে। পূর্ণাঙ্গ তথ্য আমাদের মূল RTEC ওয়েবসাইটে সংরক্ষিত
            থাকবে (যেখানে শুধু ক্যাম্পাসের জুনিয়ররাই সব তথ্য দেখতে পারবে)।
          </p>
        </div>

        {/* Search & Filters */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 sm:p-4 mb-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="নাম বা কোম্পানি খুঁজুন..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 pl-9 pr-3 py-2 text-base sm:text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>
          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 px-3 py-2 text-base sm:text-sm"
          >
            <option value="all">সকল ব্যাচ</option>
            {batchesPayload.batches.map((b) => (
              <option key={b.batchId} value={b.batchId}>
                {b.label}
              </option>
            ))}
          </select>
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 px-3 py-2 text-base sm:text-sm"
          >
            <option value="all">সকল ডিপার্টমেন্ট</option>
            {allDepartments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="text-center py-16 text-sm text-slate-500 dark:text-slate-400">
            তালিকা লোড হচ্ছে...
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 sm:p-10 text-center text-slate-500 dark:text-slate-400 text-sm">
            এখনো কোনো তথ্য পাওয়া যায়নি বা আপনার সার্চের সাথে মেলেনি।
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((r) => (
              <div
                key={r.id}
                className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950 text-teal-800 dark:text-teal-300 text-[11px] font-bold">
                    <GraduationCap className="w-3 h-3 inline mr-1" />
                    {batchLabel(r.batchId)}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {r.department}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                  {r.name}
                </h3>
                <div className="mt-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-700 flex items-start gap-2.5">
                  <Briefcase className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
                  <div className="text-sm min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-slate-100 break-words">
                      {r.currentCompany}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 break-words">
                      {r.currentPosition}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
