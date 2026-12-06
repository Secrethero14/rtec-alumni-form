"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  Building2,
  Droplets,
  GraduationCap,
  HeartHandshake,
  Lock,
  LockOpen,
  Phone,
  Search,
  ShieldCheck,
  Unlock,
  X,
} from "lucide-react";
import batchesPayload from "@/data/batches.json";
import type { JuniorAlumniRecord, PublicAlumniRecord } from "@/types/alumni";

type DirectoryRecord = PublicAlumniRecord & Partial<JuniorAlumniRecord>;

export default function DirectoryPage() {
  const [records, setRecords] = useState<DirectoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [isJuniorUnlocked, setIsJuniorUnlocked] = useState(false);
  const [juniorPasscode, setJuniorPasscode] = useState("");
  const [showPassModal, setShowPassModal] = useState(false);
  const [passInput, setPassInput] = useState("");
  const [passError, setPassError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  // Filters
  const [search, setSearch] = useState("");
  const [batchFilter, setBatchFilter] = useState("all");
  const [deptFilter, setDeptFilter] = useState("all");
  const [bloodFilter, setBloodFilter] = useState("all");

  const loadDirectory = useCallback(async (pass?: string) => {
    setLoading(true);
    try {
      if (pass) {
        const res = await fetch("/api/submissions?mode=junior", {
          headers: { "x-junior-passcode": pass },
        });
        if (res.ok) {
          const data = await res.json();
          setRecords(data.records || []);
          setIsJuniorUnlocked(true);
          setJuniorPasscode(pass);
          setLoading(false);
          return;
        }
      }
      const res = await fetch("/api/submissions?mode=public");
      const data = await res.json();
      setRecords(data.records || []);
      setIsJuniorUnlocked(false);
    } catch {
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem("rtec_junior_passcode");
    if (saved) {
      loadDirectory(saved);
    } else {
      loadDirectory();
    }
  }, [loadDirectory]);

  const handleUnlockJunior = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError(null);
    setVerifying(true);
    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: "junior", passcode: passInput }),
      });
      if (!res.ok) {
        const data = await res.json();
        setPassError(data.error || "পাসকোড সঠিক নয়।");
        return;
      }
      sessionStorage.setItem("rtec_junior_passcode", passInput.trim());
      setShowPassModal(false);
      setPassInput("");
      await loadDirectory(passInput.trim());
    } finally {
      setVerifying(false);
    }
  };

  const handleLock = () => {
    sessionStorage.removeItem("rtec_junior_passcode");
    setJuniorPasscode("");
    setBloodFilter("all");
    loadDirectory();
  };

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
      if (
        isJuniorUnlocked &&
        bloodFilter !== "all" &&
        r.bloodGroup !== bloodFilter
      ) {
        return false;
      }
      if (!q) return true;
      const hay = [
        r.name,
        r.department,
        r.currentCompany,
        r.currentPosition,
        r.studentId || "",
        r.guidelineForJuniors || "",
        r.factoryReview?.companyName || "",
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [records, batchFilter, deptFilter, bloodFilter, search, isJuniorUnlocked]);

  const batchLabel = (batchId: string) => {
    const found = batchesPayload.batches.find((b) => b.batchId === batchId);
    return found?.shortLabel || `ব্যাচ ${batchId}`;
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/"
              className="text-xs font-semibold text-teal-700 hover:underline"
            >
              ← হোম পেজ
            </Link>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              RTEC অ্যালামনাই ডিরেক্টরি
            </h1>
          </div>
          <div>
            {isJuniorUnlocked ? (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                  <LockOpen className="w-3.5 h-3.5" />
                  RTEC জুনিয়র মোড সক্রিয়
                </span>
                <button
                  type="button"
                  onClick={handleLock}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  লক করুন
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowPassModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-semibold transition cursor-pointer"
              >
                <Unlock className="w-4 h-4" />
                আমি RTEC-এর জুনিয়র — পূর্ণাঙ্গ তথ্য দেখুন
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6">
        {/* Privacy Status Note */}
        <div
          className={`mb-6 p-4 rounded-2xl border flex items-start gap-3 text-xs sm:text-sm ${
            isJuniorUnlocked
              ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
              : "bg-slate-100 border-slate-200 text-slate-700"
          }`}
        >
          {isJuniorUnlocked ? (
            <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          ) : (
            <Lock className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
          )}
          <div>
            {isJuniorUnlocked ? (
              <p>
                <strong>জুনিয়র ভেরিফায়েড:</strong> আপনি এখন ভাইদের ফোন নম্বর,
                ব্লাড গ্রুপ, LinkedIn, আগের অভিজ্ঞতা, গাইডলাইন এবং ফ্যাক্টরি
                রিভিউ দেখতে পাচ্ছেন। (কোড: <code>{juniorPasscode}</code>)
              </p>
            ) : (
              <p>
                <strong>পাবলিক ভিউ চালু আছে:</strong> প্রাইভেসির কারণে এখানে
                শুধুমাত্র ভাইদের <strong>নাম, ডিপার্টমেন্ট ও বর্তমান কোম্পানি</strong>{" "}
                দেখানো হচ্ছে। ফোন নম্বর, ব্লাড গ্রুপ, গাইডলাইন ও ফ্যাক্টরি রিভিউ
                দেখতে উপরের বাটনে ক্লিক করে RTEC ক্যাম্পাস কোড দিন।
              </p>
            )}
          </div>
        </div>

        {/* Search & Filters */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="নাম বা কোম্পানি খুঁজুন..."
              className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>
          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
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
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="all">সকল ডিপার্টমেন্ট</option>
            {allDepartments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          {isJuniorUnlocked && (
            <select
              value={bloodFilter}
              onChange={(e) => setBloodFilter(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="all">সকল ব্লাড গ্রুপ</option>
              {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Records Grid */}
        {loading ? (
          <div className="text-center py-16 text-sm text-slate-500">
            ডিরেক্টরি লোড হচ্ছে...
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
            এখনো কোনো তথ্য পাওয়া যায়নি বা আপনার সার্চের সাথে মেলেনি।
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((r) => (
              <div
                key={r.id}
                className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 text-[11px] font-bold">
                          <GraduationCap className="w-3 h-3 inline mr-1" />
                          {batchLabel(r.batchId)}
                        </span>
                        <span className="text-xs text-slate-500">
                          {r.department}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-slate-900">
                        {r.name}
                      </h3>
                    </div>

                    {isJuniorUnlocked && r.bloodGroup && r.bloodGroup !== "N/A" && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold shrink-0">
                        <Droplets className="w-3.5 h-3.5" />
                        {r.bloodGroup}
                      </span>
                    )}
                  </div>

                  <div className="mt-2 p-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-2.5">
                    <Briefcase className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <p className="font-semibold text-slate-900">
                        {r.currentCompany}
                      </p>
                      <p className="text-xs text-slate-600">
                        {r.currentPosition}
                      </p>
                    </div>
                  </div>

                  {/* Junior-only details */}
                  {isJuniorUnlocked && (
                    <div className="mt-3 space-y-2.5 text-xs sm:text-sm border-t border-slate-100 pt-3">
                      <div className="flex flex-wrap gap-3 items-center">
                        {r.phone && (
                          <a
                            href={`tel:${r.phone}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 font-semibold hover:bg-emerald-100 transition"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            {r.phone}
                          </a>
                        )}
                        {r.linkedin && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 text-sky-900 font-medium">
                            <span className="w-3.5 h-3.5 rounded-xs bg-[#0A66C2] text-white text-[9px] font-bold inline-flex items-center justify-center leading-none">
                              in
                            </span>
                            {r.linkedin}
                          </span>
                        )}
                      </div>

                      {r.previousCompanies && r.previousCompanies.length > 0 && (
                        <div className="text-xs text-slate-600">
                          <span className="font-semibold text-slate-700">
                            পূর্বের কর্মস্থল:{" "}
                          </span>
                          {r.previousCompanies
                            .map((p) =>
                              p.position
                                ? `${p.company} (${p.position})`
                                : p.company
                            )
                            .join(" • ")}
                        </div>
                      )}

                      {r.guidelineForJuniors && (
                        <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-100 text-xs text-slate-800">
                          <p className="font-semibold text-amber-900 mb-1 flex items-center gap-1">
                            <HeartHandshake className="w-3.5 h-3.5" />
                            জুনিয়রদের জন্য গাইডলাইন:
                          </p>
                          <p className="whitespace-pre-line">
                            {r.guidelineForJuniors}
                          </p>
                        </div>
                      )}

                      {r.factoryReview && (
                        <div className="p-3 rounded-xl bg-teal-50/60 border border-teal-100 text-xs text-slate-800">
                          <p className="font-semibold text-teal-900 mb-1 flex items-center gap-1">
                            <Building2 className="w-3.5 h-3.5" />
                            ফ্যাক্টরি রিভিউ ({r.factoryReview.companyName}):
                          </p>
                          <p className="whitespace-pre-line">
                            {r.factoryReview.review}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Junior Passcode Modal */}
      {showPassModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleUnlockJunior}
            className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-xl border border-slate-200"
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-bold text-slate-900">
                RTEC জুনিয়র এক্সেস কোড
              </h3>
              <button
                type="button"
                onClick={() => setShowPassModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600 mb-4 leading-relaxed">
              ক্যাম্পাসের গ্রুপ থেকে পাওয়া সিক্রেট কোডটি লিখুন — কোনো
              অ্যাকাউন্ট বা লগইন ছাড়াই ভাইদের পূর্ণাঙ্গ তথ্য দেখতে পারবেন।
            </p>
            {passError && (
              <p className="text-xs text-rose-600 mb-2 font-medium">
                {passError}
              </p>
            )}
            <input
              type="password"
              value={passInput}
              onChange={(e) => setPassInput(e.target.value)}
              placeholder="এক্সেস কোড লিখুন..."
              autoFocus
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm mb-4 focus:border-teal-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={verifying || !passInput.trim()}
              className="w-full py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white text-sm font-semibold transition"
            >
              {verifying ? "যাচাই হচ্ছে..." : "আনলক করুন"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
