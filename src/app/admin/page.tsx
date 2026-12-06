"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  Edit3,
  FileSpreadsheet,
  Lock,
  Phone,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import batchesPayload from "@/data/batches.json";
import type { DuplicateGroup, SubmissionRecord } from "@/types/alumni";

export default function AdminPage() {
  const [passcode, setPasscode] = useState("");
  const [passInput, setPassInput] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [storageMode, setStorageMode] = useState<"firebase" | "local">("local");
  const [sheetSyncEnabled, setSheetSyncEnabled] = useState(false);
  const [records, setRecords] = useState<SubmissionRecord[]>([]);
  const [duplicates, setDuplicates] = useState<DuplicateGroup[]>([]);
  const [activeTab, setActiveTab] = useState<"duplicates" | "all">("duplicates");

  const [search, setSearch] = useState("");
  const [batchFilter, setBatchFilter] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchAdminData = useCallback(async (code: string) => {
    setLoading(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/submissions?mode=admin", {
        headers: { "x-admin-passcode": code },
      });
      if (!res.ok) {
        const err = await res.json();
        setAuthError(err.error || "অ্যাডমিন পাসকোড সঠিক নয়।");
        setUnlocked(false);
        return false;
      }
      const data = await res.json();
      setRecords(data.records || []);
      setDuplicates(data.duplicates || []);
      setStorageMode(data.storageMode || "local");
      setSheetSyncEnabled(Boolean(data.sheetSyncEnabled));
      setUnlocked(true);
      setPasscode(code);
      if ((data.duplicates || []).length === 0) {
        setActiveTab("all");
      }
      return true;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem("rtec_admin_passcode");
    if (saved) {
      fetchAdminData(saved);
    }
  }, [fetchAdminData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await fetchAdminData(passInput.trim());
    if (ok) {
      sessionStorage.setItem("rtec_admin_passcode", passInput.trim());
      setPassInput("");
    }
  };

  const handleDeleteRecord = async (id: string) => {
    if (!confirm("আপনি কি নিশ্চিতভাবে এই এন্ট্রিটি মুছে ফেলতে চান?")) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/submissions/${id}`, {
        method: "DELETE",
        headers: { "x-admin-passcode": passcode },
      });
      if (res.ok) {
        await fetchAdminData(passcode);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleKeepOneDeleteOthers = async (
    group: DuplicateGroup,
    keepId: string
  ) => {
    if (
      !confirm(
        `আপনি কি "${group.name}"-এর সিলেক্ট করা এন্ট্রিটি রেখে বাকি ${group.records.length - 1}টি ডুপ্লিকেট মুছে ফেলতে চান?`
      )
    ) {
      return;
    }
    setBusyId(keepId);
    try {
      const toDelete = group.records.filter((r) => r.id !== keepId);
      await Promise.all(
        toDelete.map((r) =>
          fetch(`/api/submissions/${r.id}`, {
            method: "DELETE",
            headers: { "x-admin-passcode": passcode },
          })
        )
      );
      await fetchAdminData(passcode);
    } finally {
      setBusyId(null);
    }
  };

  const batchDisplayName = (batchId: string) => {
    if (batchId === "1") return "1st Batch (2018-19)";
    if (batchId === "2") return "2nd Batch (2019-20)";
    if (batchId === "3") return "3rd Batch (2020-21)";
    return `Batch ${batchId}`;
  };

  const handleExportExcel = async () => {
    const XLSX = await import("xlsx");
    const mapRow = (r: SubmissionRecord) => ({
      "Dept_SL": r.roll || "",
      "Exam_Roll_RegNo_ID": r.studentId,
      "Student_Name": r.name,
      "Department": r.department,
      "Department_BN": r.departmentBn || "",
      "Batch": batchDisplayName(r.batchId),
      "Session": r.session || "",
      "Job_Title_Designation": r.currentPosition,
      "Company_Organization": r.currentCompany,
      "Previous_Companies": r.previousCompanies
        .map((p) => `${p.company}${p.position ? ` (${p.position})` : ""}`)
        .join("; "),
      "LinkedIn": r.linkedin || "",
      "Blood_Group": r.bloodGroup,
      "Phone": r.phone,
      "Guideline_For_Juniors": r.guidelineForJuniors || "",
      "Factory_Review_Target": r.factoryReview?.targetType || "",
      "Factory_Review_Company": r.factoryReview?.companyName || "",
      "Factory_Review": r.factoryReview?.review || "",
      "Submitted_At": r.createdAt,
      "Updated_At": r.updatedAt,
    });

    const wb = XLSX.utils.book_new();
    const addSheet = (name: string, list: SubmissionRecord[]) => {
      const rows = list.map(mapRow);
      const ws = XLSX.utils.json_to_sheet(
        rows.length > 0
          ? rows
          : [
              {
                Dept_SL: "",
                Exam_Roll_RegNo_ID: "",
                Student_Name: "",
                Department: "",
                Department_BN: "",
                Batch: "",
                Session: "",
                Job_Title_Designation: "",
                Company_Organization: "",
                Previous_Companies: "",
                LinkedIn: "",
                Blood_Group: "",
                Phone: "",
                Guideline_For_Juniors: "",
                Factory_Review_Target: "",
                Factory_Review_Company: "",
                Factory_Review: "",
                Submitted_At: "",
                Updated_At: "",
              },
            ]
      );
      ws["!cols"] = [
        { wch: 9 },
        { wch: 18 },
        { wch: 26 },
        { wch: 22 },
        { wch: 22 },
        { wch: 20 },
        { wch: 12 },
        { wch: 24 },
        { wch: 26 },
        { wch: 28 },
        { wch: 20 },
        { wch: 12 },
        { wch: 15 },
        { wch: 34 },
        { wch: 18 },
        { wch: 22 },
        { wch: 36 },
        { wch: 22 },
        { wch: 22 },
      ];
      XLSX.utils.book_append_sheet(wb, ws, name);
    };

    addSheet("All Submissions", records);
    addSheet(
      "Batch 1",
      records.filter((r) => r.batchId === "1")
    );
    addSheet(
      "Batch 2",
      records.filter((r) => r.batchId === "2")
    );
    addSheet(
      "Batch 3",
      records.filter((r) => r.batchId === "3")
    );

    XLSX.writeFile(
      wb,
      `rtec-alumni-responses-${new Date().toISOString().slice(0, 10)}.xlsx`
    );
  };

  const handleExportCsv = () => {
    const headers = [
      "Dept_SL",
      "Exam_Roll_RegNo_ID",
      "Student_Name",
      "Department",
      "Department_BN",
      "Batch",
      "Session",
      "Job_Title_Designation",
      "Company_Organization",
      "Previous_Companies",
      "LinkedIn",
      "Blood_Group",
      "Phone",
      "Guideline_For_Juniors",
      "Factory_Review_Target",
      "Factory_Review_Company",
      "Factory_Review",
      "Submitted_At",
    ];
    const escape = (val: string) =>
      `"${String(val || "").replace(/"/g, '""')}"`;

    const rows = records.map((r) =>
      [
        r.roll || "",
        r.studentId,
        r.name,
        r.department,
        r.departmentBn || "",
        batchDisplayName(r.batchId),
        r.session || "",
        r.currentPosition,
        r.currentCompany,
        r.previousCompanies
          .map((p) => `${p.company}${p.position ? ` (${p.position})` : ""}`)
          .join("; "),
        r.linkedin || "",
        r.bloodGroup,
        r.phone,
        r.guidelineForJuniors || "",
        r.factoryReview?.targetType || "",
        r.factoryReview?.companyName || "",
        r.factoryReview?.review || "",
        r.createdAt,
      ]
        .map(escape)
        .join(",")
    );

    const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `rtec-alumni-export-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (batchFilter !== "all" && r.batchId !== batchFilter) return false;
      if (!q) return true;
      return [
        r.name,
        r.studentId,
        r.department,
        r.currentCompany,
        r.phone,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [records, batchFilter, search]);

  const uniqueStudentCount = useMemo(() => {
    return new Set(records.map((r) => `${r.batchId}::${r.studentId}`)).size;
  }, [records]);

  const batchLabel = (batchId: string) =>
    batchesPayload.batches.find((b) => b.batchId === batchId)?.shortLabel ||
    `ব্যাচ ${batchId}`;

  if (!unlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <form
          onSubmit={handleLogin}
          className="bg-white rounded-3xl border border-slate-200 max-w-sm w-full p-6 sm:p-8 shadow-sm"
        >
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mb-4">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 mb-1">
            অ্যাডমিন প্যানেল
          </h1>
          <p className="text-xs text-slate-500 mb-5">
            ডুপ্লিকেট এন্ট্রি যাচাই এবং সকল তথ্য ম্যানেজ করতে অ্যাডমিন পাসকোড
            দিন।
          </p>
          {authError && (
            <p className="text-xs text-rose-600 mb-3 font-medium">
              {authError}
            </p>
          )}
          <input
            type="password"
            value={passInput}
            onChange={(e) => setPassInput(e.target.value)}
            placeholder="অ্যাডমিন পাসকোড..."
            autoFocus
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm mb-4 focus:border-teal-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !passInput.trim()}
            className="w-full py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white text-sm font-semibold transition"
          >
            {loading ? "লোড হচ্ছে..." : "প্রবেশ করুন"}
          </button>
          <div className="mt-4 text-center">
            <Link
              href="/"
              className="text-xs text-slate-500 hover:text-slate-800"
            >
              ← হোম পেজে ফিরুন
            </Link>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/"
              className="text-xs font-semibold text-teal-700 hover:underline"
            >
              ← হোম পেজ
            </Link>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              অ্যাডমিন প্যানেল ও ডুপ্লিকেট যাচাই
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                storageMode === "firebase"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : "bg-amber-50 border-amber-200 text-amber-800"
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              {storageMode === "firebase"
                ? "Firebase Firestore সংযুক্ত"
                : "Local Dev Storage (Firebase Env বাকি)"}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                sheetSyncEnabled
                  ? "bg-teal-50 border-teal-200 text-teal-800"
                  : "bg-slate-50 border-slate-200 text-slate-600"
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              {sheetSyncEnabled
                ? "Google Sheet লাইভ সিঙ্ক চালু"
                : "Google Sheet সিঙ্ক ঐচ্ছিক"}
            </span>
            <button
              type="button"
              onClick={() => fetchAdminData(passcode)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              রিফ্রেশ
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Excel (.xlsx) ডাউনলোড
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              CSV ডাউনলোড
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <p className="text-xs text-slate-500">মোট সাবমিশন</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {records.length}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <p className="text-xs text-slate-500">ইউনিক শিক্ষার্থী</p>
            <p className="text-2xl font-bold text-teal-700 mt-1">
              {uniqueStudentCount}
            </p>
          </div>
          <div
            className={`rounded-2xl border p-4 ${
              duplicates.length > 0
                ? "bg-amber-50 border-amber-200"
                : "bg-white border-slate-200"
            }`}
          >
            <p className="text-xs text-amber-800 font-medium">
              ডুপ্লিকেট আইডি গ্রুপ
            </p>
            <p className="text-2xl font-bold text-amber-900 mt-1">
              {duplicates.length}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <p className="text-xs text-slate-500">ব্যাচ ১ / ২ / ৩</p>
            <p className="text-lg font-bold text-slate-900 mt-1.5">
              {records.filter((r) => r.batchId === "1").length} /{" "}
              {records.filter((r) => r.batchId === "2").length} /{" "}
              {records.filter((r) => r.batchId === "3").length}
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-5">
          <button
            type="button"
            onClick={() => setActiveTab("duplicates")}
            className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition ${
              activeTab === "duplicates"
                ? "bg-amber-600 text-white"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
            ডুপ্লিকেট যাচাই ({duplicates.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("all")}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
              activeTab === "all"
                ? "bg-teal-700 text-white"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            সব এন্ট্রি ({records.length})
          </button>
        </div>

        {/* DUPLICATE RESOLVER TAB */}
        {activeTab === "duplicates" && (
          <div className="space-y-5">
            {duplicates.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-3" />
                <p className="font-bold text-slate-900">
                  কোনো ডুপ্লিকেট এন্ট্রি নেই!
                </p>
                <p className="text-sm text-slate-500 mt-1">
                  কেউ একই আইডি দিয়ে একাধিকবার সাবমিট করলে এখানে পাশাপাশি দেখা
                  যাবে।
                </p>
              </div>
            ) : (
              duplicates.map((group) => (
                <div
                  key={group.key}
                  className="bg-white rounded-3xl border border-amber-300 p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-amber-100">
                    <div className="flex items-center gap-2.5">
                      <ShieldAlert className="w-5 h-5 text-amber-600" />
                      <div>
                        <h3 className="font-bold text-slate-900">
                          {group.name}{" "}
                          <span className="text-xs font-mono text-slate-500">
                            ({group.studentId})
                          </span>
                        </h3>
                        <p className="text-xs text-slate-600">
                          {batchLabel(group.batchId)} • {group.department} •{" "}
                          <strong>{group.records.length} বার সাবমিট হয়েছে</strong>
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {group.records.map((rec, idx) => (
                      <div
                        key={rec.id}
                        className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1.5 text-xs sm:text-sm">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-800">
                              এন্ট্রি #{idx + 1}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {new Date(rec.createdAt).toLocaleString("bn-BD")}
                            </span>
                          </div>
                          <p>
                            <strong>বর্তমান কর্মস্থল:</strong>{" "}
                            {rec.currentCompany} ({rec.currentPosition})
                          </p>
                          <p className="flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-teal-700" />
                            <a
                              href={`tel:${rec.phone}`}
                              className="font-semibold text-teal-800 underline"
                            >
                              {rec.phone}
                            </a>
                            <span className="text-slate-500">
                              • ব্লাড: {rec.bloodGroup}
                            </span>
                          </p>
                          {rec.previousCompanies.length > 0 && (
                            <p className="text-xs text-slate-600">
                              <strong>পূর্বের কোম্পানি:</strong>{" "}
                              {rec.previousCompanies
                                .map((p) => p.company)
                                .join(", ")}
                            </p>
                          )}
                          {rec.guidelineForJuniors && (
                            <p className="text-xs text-slate-600">
                              <strong>গাইডলাইন:</strong>{" "}
                              {rec.guidelineForJuniors}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200">
                          <button
                            type="button"
                            disabled={busyId === rec.id}
                            onClick={() =>
                              handleKeepOneDeleteOthers(group, rec.id)
                            }
                            className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
                          >
                            এটি সঠিক — বাকিগুলো মুছুন
                          </button>
                          <Link
                            href={`/edit/${rec.id}?token=${rec.editToken}`}
                            className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 inline-flex items-center gap-1"
                          >
                            <Edit3 className="w-3 h-3" />
                            এডিট
                          </Link>
                          <button
                            type="button"
                            disabled={busyId === rec.id}
                            onClick={() => handleDeleteRecord(rec.id)}
                            className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold hover:bg-rose-100"
                          >
                            মুছুন
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ALL ENTRIES TAB */}
        {activeTab === "all" && (
          <div>
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 mb-4 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="নাম, আইডি, ফোন বা কোম্পানি দিয়ে খুঁজুন..."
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
            </div>

            {filteredRecords.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                কোনো এন্ট্রি পাওয়া যায়নি।
              </div>
            ) : (
              <div className="space-y-3">
                {filteredRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 text-xs font-bold">
                          {batchLabel(rec.batchId)}
                        </span>
                        <span className="font-bold text-slate-900">
                          {rec.name}
                        </span>
                        <span className="text-xs font-mono text-slate-500">
                          {rec.studentId}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        {rec.department} •{" "}
                        <strong>{rec.currentCompany}</strong> (
                        {rec.currentPosition})
                      </p>
                      <p className="text-xs text-slate-500">
                        ফোন:{" "}
                        <a
                          href={`tel:${rec.phone}`}
                          className="text-teal-700 font-semibold"
                        >
                          {rec.phone}
                        </a>{" "}
                        • ব্লাড গ্রুপ: {rec.bloodGroup}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        href={`/edit/${rec.id}?token=${rec.editToken}`}
                        className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        এডিট
                      </Link>
                      <button
                        type="button"
                        disabled={busyId === rec.id}
                        onClick={() => handleDeleteRecord(rec.id)}
                        className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-100 inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        মুছুন
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
