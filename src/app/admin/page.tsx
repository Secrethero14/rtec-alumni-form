"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  Database,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  HeartHandshake,
  History,
  Lock,
  LogOut,
  Phone,
  RefreshCw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import batchesPayload from "@/data/batches.json";
import type { DuplicateGroup, SubmissionRecord } from "@/types/alumni";

interface ExportColumnDef {
  key: string;
  label: string;
  width: number;
  essential: boolean;
  getValue: (r: SubmissionRecord, batchName: (id: string) => string) => string;
}

const EXPORT_COLUMNS: ExportColumnDef[] = [
  {
    key: "Dept_SL",
    label: "Dept_SL (সিরিয়াল)",
    width: 10,
    essential: false,
    getValue: (r) => r.roll || "",
  },
  {
    key: "Exam_Roll_RegNo_ID",
    label: "Exam_Roll_RegNo_ID",
    width: 18,
    essential: true,
    getValue: (r) => r.studentId,
  },
  {
    key: "Student_Name",
    label: "Student_Name (নাম)",
    width: 26,
    essential: true,
    getValue: (r) => r.name,
  },
  {
    key: "Department",
    label: "Department",
    width: 22,
    essential: true,
    getValue: (r) => r.department,
  },
  {
    key: "Department_BN",
    label: "Department_BN",
    width: 22,
    essential: false,
    getValue: (r) => r.departmentBn || "",
  },
  {
    key: "Batch",
    label: "Batch",
    width: 20,
    essential: true,
    getValue: (r, batchName) => batchName(r.batchId),
  },
  {
    key: "Session",
    label: "Session",
    width: 12,
    essential: true,
    getValue: (r) => r.session || "",
  },
  {
    key: "Job_Title_Designation",
    label: "Job_Title_Designation (পদবী)",
    width: 24,
    essential: true,
    getValue: (r) => r.currentPosition,
  },
  {
    key: "Company_Organization",
    label: "Company_Organization (কোম্পানি)",
    width: 26,
    essential: true,
    getValue: (r) => r.currentCompany,
  },
  {
    key: "Previous_Companies",
    label: "Previous_Companies (আগের কোম্পানি)",
    width: 28,
    essential: true,
    getValue: (r) =>
      r.previousCompanies
        .map((p) => `${p.company}${p.position ? ` (${p.position})` : ""}`)
        .join("; "),
  },
  {
    key: "LinkedIn",
    label: "LinkedIn",
    width: 22,
    essential: true,
    getValue: (r) => r.linkedin || "",
  },
  {
    key: "Blood_Group",
    label: "Blood_Group",
    width: 12,
    essential: true,
    getValue: (r) => r.bloodGroup,
  },
  {
    key: "Phone",
    label: "Phone (ফোন নম্বর)",
    width: 15,
    essential: true,
    getValue: (r) => r.phone,
  },
  {
    key: "Guideline_For_Juniors",
    label: "Guideline_For_Juniors (গাইডলাইন)",
    width: 34,
    essential: true,
    getValue: (r) => r.guidelineForJuniors || "",
  },
  {
    key: "Factory_Review_Target",
    label: "Factory_Review_Target",
    width: 18,
    essential: false,
    getValue: (r) => r.factoryReview?.targetType || "",
  },
  {
    key: "Factory_Review_Company",
    label: "Factory_Review_Company",
    width: 22,
    essential: true,
    getValue: (r) => r.factoryReview?.companyName || "",
  },
  {
    key: "Factory_Review",
    label: "Factory_Review (রিভিউ)",
    width: 36,
    essential: true,
    getValue: (r) => r.factoryReview?.review || "",
  },
  {
    key: "Edit_Count",
    label: "Edit_Count (কতবার এডিট)",
    width: 12,
    essential: false,
    getValue: (r) => String(r.editHistory?.length || 0),
  },
  {
    key: "Submitted_At",
    label: "Submitted_At (সাবমিট সময়)",
    width: 22,
    essential: false,
    getValue: (r) => r.createdAt,
  },
  {
    key: "Updated_At",
    label: "Updated_At (আপডেট সময়)",
    width: 22,
    essential: false,
    getValue: (r) => r.updatedAt,
  },
];

export default function AdminPage() {
  const [passcode, setPasscode] = useState("");
  const [passInput, setPassInput] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [storageMode, setStorageMode] = useState<
    "firebase" | "local" | "unconfigured"
  >("local");
  const [sheetSyncEnabled, setSheetSyncEnabled] = useState(false);
  const [records, setRecords] = useState<SubmissionRecord[]>([]);
  const [duplicates, setDuplicates] = useState<DuplicateGroup[]>([]);
  const [activeTab, setActiveTab] = useState<"duplicates" | "all">("duplicates");

  const [search, setSearch] = useState("");
  const [batchFilter, setBatchFilter] = useState("all");
  const [deptFilter, setDeptFilter] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<SubmissionRecord | null>(
    null
  );

  // Custom export modal state
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportScope, setExportScope] = useState<"all_tabs" | "filtered">(
    "all_tabs"
  );
  const [selectedExportKeys, setSelectedExportKeys] = useState<string[]>(() =>
    EXPORT_COLUMNS.map((c) => c.key)
  );

  useEffect(() => {
    try {
      const saved = localStorage.getItem("rtec_admin_export_cols");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSelectedExportKeys(parsed);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const updateSelectedExportKeys = (keys: string[]) => {
    setSelectedExportKeys(keys);
    try {
      localStorage.setItem("rtec_admin_export_cols", JSON.stringify(keys));
    } catch {
      // ignore
    }
  };

  const formatDateTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleString("bn-BD", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return iso;
    }
  };

  const fetchAdminData = useCallback(async (code: string) => {
    setLoading(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/submissions", {
        headers: { "x-admin-passcode": code },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setAuthError(err.error || "পাসওয়ার্ড সঠিক নয়।");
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
    const trimmed = passInput.trim();
    if (!trimmed) return;
    const ok = await fetchAdminData(trimmed);
    if (ok) {
      sessionStorage.setItem("rtec_admin_passcode", trimmed);
      setPassInput("");
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("rtec_admin_passcode");
    setPasscode("");
    setUnlocked(false);
    setRecords([]);
    setDuplicates([]);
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

  const allDepartments = useMemo(() => {
    const set = new Set<string>();
    for (const b of batchesPayload.batches) {
      for (const d of b.departments) set.add(d);
    }
    return Array.from(set);
  }, []);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (batchFilter !== "all" && r.batchId !== batchFilter) return false;
      if (deptFilter !== "all" && r.department !== deptFilter) return false;
      if (!q) return true;
      return [r.name, r.studentId, r.department, r.currentCompany, r.phone]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [records, batchFilter, deptFilter, search]);

  const activeExportCols = useMemo(
    () => EXPORT_COLUMNS.filter((c) => selectedExportKeys.includes(c.key)),
    [selectedExportKeys]
  );

  const runExcelExport = async () => {
    if (activeExportCols.length === 0) return;
    const XLSX = await import("xlsx");
    const mapRow = (r: SubmissionRecord) => {
      const obj: Record<string, string> = {};
      for (const col of activeExportCols) {
        obj[col.key] = col.getValue(r, batchDisplayName);
      }
      return obj;
    };

    const wb = XLSX.utils.book_new();
    const addSheet = (name: string, list: SubmissionRecord[]) => {
      const rows = list.map(mapRow);
      const emptyRow: Record<string, string> = {};
      for (const col of activeExportCols) emptyRow[col.key] = "";

      const ws = XLSX.utils.json_to_sheet(rows.length > 0 ? rows : [emptyRow]);
      ws["!cols"] = activeExportCols.map((c) => ({ wch: c.width }));
      XLSX.utils.book_append_sheet(wb, ws, name);
    };

    if (exportScope === "filtered") {
      const sheetName =
        batchFilter !== "all" ? `Batch ${batchFilter}` : "Filtered";
      addSheet(sheetName, filteredRecords);
      XLSX.writeFile(
        wb,
        `rtec-filtered-${batchFilter}-${new Date().toISOString().slice(0, 10)}.xlsx`
      );
      setShowExportModal(false);
      return;
    }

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
    setShowExportModal(false);
  };

  const runCsvExport = () => {
    if (activeExportCols.length === 0) return;
    const headers = activeExportCols.map((c) => c.key);
    const escape = (val: string) =>
      `"${String(val || "").replace(/"/g, '""')}"`;
    const list = exportScope === "filtered" ? filteredRecords : records;

    const rows = list.map((r) =>
      activeExportCols
        .map((c) => escape(c.getValue(r, batchDisplayName)))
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
    setShowExportModal(false);
  };

  const uniqueStudentCount = useMemo(() => {
    return new Set(records.map((r) => `${r.batchId}::${r.studentId}`)).size;
  }, [records]);

  const editedCount = useMemo(() => {
    return records.filter((r) => (r.editHistory?.length || 0) > 0).length;
  }, [records]);

  const batchLabel = (batchId: string) =>
    batchesPayload.batches.find((b) => b.batchId === batchId)?.shortLabel ||
    `ব্যাচ ${batchId}`;

  if (!unlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="w-full max-w-sm">
          <div className="flex justify-end mb-3">
            <ThemeToggle />
          </div>
          <form
            onSubmit={handleLogin}
            className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8"
          >
            <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-400 flex items-center justify-center mb-4">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-1">
              অ্যাডমিন প্যানেল
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
              সংগৃহীত ডেটা দেখা, ডুপ্লিকেট যাচাই ও Excel ডাউনলোডের জন্য
              অ্যাডমিন পাসওয়ার্ড দিন।
            </p>
            {authError && (
              <p className="text-xs text-rose-600 dark:text-rose-400 mb-3 font-medium">
                {authError}
              </p>
            )}
            <input
              type="password"
              value={passInput}
              onChange={(e) => setPassInput(e.target.value)}
              placeholder="অ্যাডমিন পাসওয়ার্ড..."
              autoFocus
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 px-3.5 py-2.5 text-base sm:text-sm mb-4 focus:border-teal-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !passInput.trim()}
              className="w-full py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white text-sm font-semibold transition cursor-pointer"
            >
              {loading ? "যাচাই হচ্ছে..." : "প্রবেশ করুন"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 py-3.5 sm:py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h1 className="text-lg sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
                অ্যাডমিন প্যানেল ও ডুপ্লিকেট যাচাই
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                কেবল অ্যাডমিনের জন্য সংরক্ষিত
              </p>
            </div>
            <div className="lg:hidden flex items-center gap-1.5">
              <ThemeToggle />
              <button
                type="button"
                onClick={handleLogout}
                title="লগআউট"
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                storageMode === "firebase"
                  ? "bg-emerald-50 dark:bg-emerald-950 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300"
                  : storageMode === "unconfigured"
                  ? "bg-rose-50 dark:bg-rose-950 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300"
                  : "bg-amber-50 dark:bg-amber-950 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300"
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              {storageMode === "firebase"
                ? "Firebase সংযুক্ত"
                : storageMode === "unconfigured"
                ? "Firebase সেট করা বাকি"
                : "Local Dev Storage"}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                sheetSyncEnabled
                  ? "bg-teal-50 dark:bg-teal-950 border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-300"
                  : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              {sheetSyncEnabled
                ? "Google Sheet সিঙ্ক চালু"
                : "Google Sheet সিঙ্ক ঐচ্ছিক"}
            </span>
            <button
              type="button"
              onClick={() => fetchAdminData(passcode)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              রিফ্রেশ
            </button>
            <button
              type="button"
              onClick={() => {
                setExportScope("all_tabs");
                setShowExportModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              কাস্টম এক্সপোর্ট (Excel / CSV)
            </button>
            <div className="hidden lg:flex items-center gap-1.5">
              <ThemeToggle />
              <button
                type="button"
                onClick={handleLogout}
                title="লক করুন"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                লক
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-4 py-5 sm:py-6">
        {storageMode === "unconfigured" && (
          <div className="mb-5 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-100 text-xs sm:text-sm flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold mb-1">
                Vercel-এ Firebase Firestore এখনো কানেক্ট করা হয়নি
              </p>
              <p className="leading-relaxed">
                Vercel Settings → Environment Variables-এ{" "}
                <code className="font-mono font-bold">
                  FIREBASE_SERVICE_ACCOUNT_KEY
                </code>{" "}
                বসিয়ে Redeploy করলেই সব সেভ হবে।
              </p>
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              মোট সাবমিশন
            </p>
            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
              {records.length}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              ইউনিক / এডিটেড
            </p>
            <p className="text-2xl font-bold text-teal-700 dark:text-teal-400 mt-1">
              {uniqueStudentCount}{" "}
              <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                ({editedCount} এডিটেড)
              </span>
            </p>
          </div>
          <div
            className={`rounded-xl border p-4 ${
              duplicates.length > 0
                ? "bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800"
                : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
            }`}
          >
            <p className="text-xs text-amber-800 dark:text-amber-300 font-medium">
              ডুপ্লিকেট আইডি গ্রুপ
            </p>
            <p className="text-2xl font-bold text-amber-900 dark:text-amber-200 mt-1">
              {duplicates.length}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              ব্যাচ ১ / ২ / ৩
            </p>
            <p className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-1.5">
              {records.filter((r) => r.batchId === "1").length} /{" "}
              {records.filter((r) => r.batchId === "2").length} /{" "}
              {records.filter((r) => r.batchId === "3").length}
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 mb-5">
          <button
            type="button"
            onClick={() => setActiveTab("duplicates")}
            className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition cursor-pointer ${
              activeTab === "duplicates"
                ? "bg-amber-600 text-white"
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
            ডুপ্লিকেট যাচাই ({duplicates.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("all")}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
              activeTab === "all"
                ? "bg-teal-700 text-white"
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            সব এন্ট্রি ({records.length})
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12 text-sm text-slate-500 dark:text-slate-400">
            ডেটা লোড হচ্ছে...
          </div>
        ) : (
          <>
            {activeTab === "duplicates" && (
              <div className="space-y-5">
                {duplicates.length === 0 ? (
                  <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-8 sm:p-10 text-center">
                    <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto mb-3" />
                    <p className="font-bold text-slate-900 dark:text-slate-100">
                      কোনো ডুপ্লিকেট এন্ট্রি নেই
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                      একই আইডি দিয়ে একাধিকবার সাবমিট হলে এখানে পাশাপাশি দেখা
                      যাবে
                    </p>
                  </div>
                ) : (
                  duplicates.map((group) => (
                    <div
                      key={group.key}
                      className="bg-white dark:bg-slate-900 rounded-xl border border-amber-300 dark:border-amber-700 p-4 sm:p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-amber-100 dark:border-amber-900/60">
                        <div className="flex items-center gap-2.5">
                          <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                          <div>
                            <h3 className="font-bold text-slate-900 dark:text-slate-100">
                              {group.name}{" "}
                              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                                ({group.studentId})
                              </span>
                            </h3>
                            <p className="text-xs text-slate-600 dark:text-slate-300">
                              {batchLabel(group.batchId)} • {group.department} •{" "}
                              <strong>
                                {group.records.length} বার সাবমিট হয়েছে
                              </strong>
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {group.records.map((rec, idx) => (
                          <div
                            key={rec.id}
                            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-4 flex flex-col justify-between gap-3"
                          >
                            <div className="space-y-1.5 text-xs sm:text-sm text-slate-800 dark:text-slate-200">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold">
                                  এন্ট্রি #{idx + 1}
                                  {(rec.editHistory?.length || 0) > 0 && (
                                    <span className="ml-2 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 text-[10px]">
                                      এডিটেড ({rec.editHistory?.length})
                                    </span>
                                  )}
                                </span>
                                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                  {formatDateTime(rec.createdAt)}
                                </span>
                              </div>
                              <p>
                                <strong>বর্তমান কর্মস্থল:</strong>{" "}
                                {rec.currentCompany} ({rec.currentPosition})
                              </p>
                              <p className="flex flex-wrap items-center gap-1.5">
                                <Phone className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                                <a
                                  href={`tel:${rec.phone}`}
                                  className="font-semibold text-teal-800 dark:text-teal-300 underline"
                                >
                                  {rec.phone}
                                </a>
                                <span className="text-slate-500 dark:text-slate-400">
                                  • ব্লাড: {rec.bloodGroup}
                                </span>
                              </p>
                              {rec.previousCompanies.length > 0 && (
                                <p className="text-xs text-slate-600 dark:text-slate-300">
                                  <strong>পূর্বের কোম্পানি:</strong>{" "}
                                  {rec.previousCompanies
                                    .map((p) => p.company)
                                    .join(", ")}
                                </p>
                              )}
                              {rec.guidelineForJuniors && (
                                <p className="text-xs text-slate-600 dark:text-slate-300">
                                  <strong>গাইডলাইন:</strong>{" "}
                                  {rec.guidelineForJuniors}
                                </p>
                              )}
                            </div>

                            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                              <button
                                type="button"
                                disabled={busyId === rec.id}
                                onClick={() =>
                                  handleKeepOneDeleteOthers(group, rec.id)
                                }
                                className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                              >
                                এটি সঠিক — বাকিগুলো মুছুন
                              </button>
                              <button
                                type="button"
                                onClick={() => setSelectedRecord(rec)}
                                className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                বিস্তারিত
                              </button>
                              <Link
                                href={`/edit/${rec.id}?token=${rec.editToken}`}
                                className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1"
                              >
                                <Edit3 className="w-3 h-3" />
                                এডিট
                              </Link>
                              <button
                                type="button"
                                disabled={busyId === rec.id}
                                onClick={() => handleDeleteRecord(rec.id)}
                                className="px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-semibold hover:bg-rose-100 dark:hover:bg-rose-900 cursor-pointer"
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

            {activeTab === "all" && (
              <div>
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 mb-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="নাম, আইডি, ফোন বা কোম্পানি..."
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 pl-9 pr-3 py-2 text-base sm:text-sm focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  <select
                    value={batchFilter}
                    onChange={(e) => setBatchFilter(e.target.value)}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 px-3 py-2 text-base sm:text-sm"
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
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 px-3 py-2 text-base sm:text-sm"
                  >
                    <option value="all">সকল ডিপার্টমেন্ট</option>
                    {allDepartments.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      setExportScope("filtered");
                      setShowExportModal(true);
                    }}
                    className="px-3.5 py-2 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs sm:text-sm font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/60 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    ফিল্টারকৃত এক্সপোর্ট ({filteredRecords.length})
                  </button>
                </div>

                {filteredRecords.length === 0 ? (
                  <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-8 sm:p-10 text-center text-sm text-slate-500 dark:text-slate-400">
                    কোনো এন্ট্রি পাওয়া যায়নি।
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredRecords.map((rec) => (
                      <div
                        key={rec.id}
                        onClick={() => setSelectedRecord(rec)}
                        className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-teal-400 dark:hover:border-teal-600 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 cursor-pointer transition-colors"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-teal-50 dark:bg-teal-950 text-teal-800 dark:text-teal-300 text-xs font-bold">
                              {batchLabel(rec.batchId)}
                            </span>
                            <span className="font-bold text-slate-900 dark:text-slate-100">
                              {rec.name}
                            </span>
                            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                              {rec.studentId}
                            </span>
                            {(rec.editHistory?.length || 0) > 0 && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 text-[11px] font-bold">
                                <History className="w-3 h-3" />
                                এডিটেড ({rec.editHistory?.length} বার)
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300">
                            {rec.department} •{" "}
                            <strong>{rec.currentCompany}</strong> (
                            {rec.currentPosition})
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span>
                              ফোন:{" "}
                              <a
                                href={`tel:${rec.phone}`}
                                onClick={(e) => e.stopPropagation()}
                                className="text-teal-700 dark:text-teal-400 font-semibold hover:underline"
                              >
                                {rec.phone}
                              </a>
                            </span>
                            <span>• ব্লাড গ্রুপ: {rec.bloodGroup}</span>
                            <span className="inline-flex items-center gap-1">
                              • <Calendar className="w-3 h-3" />{" "}
                              {formatDateTime(rec.createdAt)}
                            </span>
                          </p>
                        </div>

                        <div
                          className="flex items-center gap-2 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedRecord(rec)}
                            className="px-3 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950 border border-teal-200 dark:border-teal-800 text-xs font-semibold text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            বিস্তারিত
                          </button>
                          <Link
                            href={`/edit/${rec.id}?token=${rec.editToken}`}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            এডিট
                          </Link>
                          <button
                            type="button"
                            disabled={busyId === rec.id}
                            onClick={() => handleDeleteRecord(rec.id)}
                            className="px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900 inline-flex items-center gap-1 cursor-pointer"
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
          </>
        )}
      </main>

      {/* Submission Full Detail + Edit History Modal */}
      {selectedRecord && (
        <div
          onClick={() => setSelectedRecord(null)}
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-3 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 rounded bg-teal-50 dark:bg-teal-950 text-teal-800 dark:text-teal-300 text-xs font-bold">
                    {batchLabel(selectedRecord.batchId)}
                  </span>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    {selectedRecord.studentId}
                  </span>
                  {(selectedRecord.editHistory?.length || 0) > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 text-xs font-bold">
                      <History className="w-3 h-3" />
                      এডিটেড ({selectedRecord.editHistory?.length} বার)
                    </span>
                  )}
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                  {selectedRecord.name}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  {selectedRecord.department}
                  {selectedRecord.session
                    ? ` • সেশন: ${selectedRecord.session}`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-4 text-sm">
              {/* Timestamps */}
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                  <strong>প্রথম সাবমিট:</strong>{" "}
                  {formatDateTime(selectedRecord.createdAt)}
                </span>
                {selectedRecord.updatedAt &&
                  selectedRecord.updatedAt !== selectedRecord.createdAt && (
                    <span>
                      <strong>সর্বশেষ আপডেট:</strong>{" "}
                      {formatDateTime(selectedRecord.updatedAt)}
                    </span>
                  )}
              </div>

              {/* Contact & Blood Group */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                    ফোন নম্বর
                  </p>
                  <a
                    href={`tel:${selectedRecord.phone}`}
                    className="font-semibold text-teal-700 dark:text-teal-400 hover:underline inline-flex items-center gap-1.5"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    {selectedRecord.phone}
                  </a>
                </div>
                <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                    ব্লাড গ্রুপ
                  </p>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    {selectedRecord.bloodGroup || "N/A"}
                  </p>
                </div>
              </div>

              {/* Current Job */}
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                  বর্তমান কর্মস্থল ও পদবী
                </p>
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  {selectedRecord.currentCompany}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  {selectedRecord.currentPosition}
                </p>
              </div>

              {/* Previous Companies */}
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                  আগের কোম্পানি
                </p>
                {selectedRecord.previousCompanies.length > 0 ? (
                  <ul className="space-y-1.5 text-xs sm:text-sm">
                    {selectedRecord.previousCompanies.map((p, i) => (
                      <li
                        key={`${p.company}-${i}`}
                        className="text-slate-800 dark:text-slate-200"
                      >
                        <strong>{p.company}</strong>
                        {p.position ? `, ${p.position}` : ""}
                        {p.duration ? ` (${p.duration})` : ""}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    দেওয়া হয়নি
                  </p>
                )}
              </div>

              {/* LinkedIn */}
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                  LinkedIn
                </p>
                {selectedRecord.linkedin ? (
                  selectedRecord.linkedin.startsWith("http") ? (
                    <a
                      href={selectedRecord.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-sky-700 dark:text-sky-400 underline break-all"
                    >
                      {selectedRecord.linkedin}
                    </a>
                  ) : (
                    <p className="text-sm text-slate-900 dark:text-slate-100">
                      {selectedRecord.linkedin}
                    </p>
                  )
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    দেওয়া হয়নি
                  </p>
                )}
              </div>

              {/* Guideline */}
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5 flex items-center gap-1.5">
                  <HeartHandshake className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                  অভিজ্ঞতা ও গাইডলাইন
                </p>
                {selectedRecord.guidelineForJuniors ? (
                  <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-line leading-relaxed">
                    {selectedRecord.guidelineForJuniors}
                  </p>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    দেওয়া হয়নি
                  </p>
                )}
              </div>

              {/* Factory Review */}
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                  ফ্যাক্টরি রিভিউ
                </p>
                {selectedRecord.factoryReview ? (
                  <div>
                    <p className="text-xs font-semibold text-teal-800 dark:text-teal-300 mb-1">
                      {selectedRecord.factoryReview.companyName} (
                      {selectedRecord.factoryReview.targetType === "present"
                        ? "বর্তমান ফ্যাক্টরি"
                        : selectedRecord.factoryReview.targetType === "previous"
                        ? "আগের ফ্যাক্টরি"
                        : "অন্যান্য"}
                      )
                    </p>
                    <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-line leading-relaxed">
                      {selectedRecord.factoryReview.review}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    দেওয়া হয়নি
                  </p>
                )}
              </div>

              {/* Admin-Only Edit History */}
              {selectedRecord.editHistory &&
                selectedRecord.editHistory.length > 0 && (
                  <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                    <p className="text-sm font-bold text-amber-900 dark:text-amber-200 mb-3 flex items-center gap-1.5">
                      <History className="w-4 h-4" />
                      এডিট হিস্ট্রি (আগে যা লেখা ছিল) — কেবল অ্যাডমিন দেখতে
                      পাবেন
                    </p>
                    <div className="space-y-3">
                      {selectedRecord.editHistory.map((h, i) => (
                        <div
                          key={`${h.editedAt}-${i}`}
                          className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-amber-900 text-xs space-y-1 text-slate-700 dark:text-slate-300"
                        >
                          <p className="font-bold text-amber-800 dark:text-amber-300">
                            পূর্বের ভার্সন #{selectedRecord.editHistory!.length - i}{" "}
                            • এডিট হয়েছে: {formatDateTime(h.editedAt)}
                          </p>
                          <p>
                            <strong>পরিচয়:</strong> {h.previousData.name} (
                            {h.previousData.studentId},{" "}
                            {h.previousData.department})
                          </p>
                          <p>
                            <strong>কর্মস্থল:</strong>{" "}
                            {h.previousData.currentCompany} (
                            {h.previousData.currentPosition})
                          </p>
                          <p>
                            <strong>ফোন ও ব্লাড:</strong> {h.previousData.phone}{" "}
                            • {h.previousData.bloodGroup}
                          </p>
                          {h.previousData.previousCompanies?.length > 0 && (
                            <p>
                              <strong>আগের কোম্পানি:</strong>{" "}
                              {h.previousData.previousCompanies
                                .map(
                                  (p) =>
                                    `${p.company}${p.position ? ` (${p.position})` : ""}`
                                )
                                .join("; ")}
                            </p>
                          )}
                          {h.previousData.linkedin && (
                            <p>
                              <strong>LinkedIn:</strong>{" "}
                              {h.previousData.linkedin}
                            </p>
                          )}
                          {h.previousData.guidelineForJuniors && (
                            <p>
                              <strong>গাইডলাইন:</strong>{" "}
                              {h.previousData.guidelineForJuniors}
                            </p>
                          )}
                          {h.previousData.factoryReview && (
                            <p>
                              <strong>ফ্যাক্টরি রিভিউ:</strong>{" "}
                              {h.previousData.factoryReview.companyName}:{" "}
                              {h.previousData.factoryReview.review}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Link
                  href={`/edit/${selectedRecord.id}?token=${selectedRecord.editToken}`}
                  className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  এডিট করুন
                </Link>
                <button
                  type="button"
                  disabled={busyId === selectedRecord.id}
                  onClick={async () => {
                    const id = selectedRecord.id;
                    await handleDeleteRecord(id);
                    setSelectedRecord(null);
                  }}
                  className="px-4 py-2 rounded-lg bg-rose-50 dark:bg-rose-950 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  মুছুন
                </button>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Export Column Picker Modal */}
      {showExportModal && (
        <div
          onClick={() => setShowExportModal(false)}
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-3 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  কাস্টম এক্সপোর্ট (কলাম বেছে নিন)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  অপ্রয়োজনীয় কলামগুলো বাদ দিয়ে শুধু আপনার দরকারি কলামগুলো
                  এক্সপোর্ট করুন
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowExportModal(false)}
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-4">
              {/* Scope */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setExportScope("all_tabs")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    exportScope === "all_tabs"
                      ? "bg-teal-700 border-teal-700 text-white"
                      : "border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                  }`}
                >
                  সব ব্যাচ ({records.length}টি এন্ট্রি, ৪টি ট্যাব)
                </button>
                <button
                  type="button"
                  onClick={() => setExportScope("filtered")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    exportScope === "filtered"
                      ? "bg-teal-700 border-teal-700 text-white"
                      : "border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                  }`}
                >
                  ফিল্টারকৃত ({filteredRecords.length}টি এন্ট্রি)
                </button>
              </div>

              {/* Presets */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  দ্রুত সিলেক্ট:
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateSelectedExportKeys(EXPORT_COLUMNS.map((c) => c.key))
                  }
                  className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-medium cursor-pointer"
                >
                  সব কলাম ({EXPORT_COLUMNS.length})
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateSelectedExportKeys(
                      EXPORT_COLUMNS.filter((c) => c.essential).map(
                        (c) => c.key
                      )
                    )
                  }
                  className="px-2.5 py-1 rounded bg-teal-50 dark:bg-teal-950 hover:bg-teal-100 dark:hover:bg-teal-900 text-teal-800 dark:text-teal-300 font-semibold cursor-pointer"
                >
                  শুধু মেইন ওয়েবসাইটের দরকারি (
                  {EXPORT_COLUMNS.filter((c) => c.essential).length})
                </button>
                <button
                  type="button"
                  onClick={() => updateSelectedExportKeys([])}
                  className="px-2.5 py-1 rounded bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 font-medium cursor-pointer"
                >
                  সব বাদ দিন
                </button>
              </div>

              {/* Checkboxes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto p-2 rounded-lg border border-slate-200 dark:border-slate-800">
                {EXPORT_COLUMNS.map((col) => {
                  const checked = selectedExportKeys.includes(col.key);
                  return (
                    <label
                      key={col.key}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs cursor-pointer border transition ${
                        checked
                          ? "bg-teal-50/70 dark:bg-teal-950/40 border-teal-200 dark:border-teal-800 text-slate-900 dark:text-slate-100 font-semibold"
                          : "border-transparent hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            updateSelectedExportKeys([
                              ...selectedExportKeys,
                              col.key,
                            ]);
                          } else {
                            updateSelectedExportKeys(
                              selectedExportKeys.filter((k) => k !== col.key)
                            );
                          }
                        }}
                        className="accent-teal-700 w-4 h-4 shrink-0"
                      />
                      <span className="truncate">{col.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {activeExportCols.length}টি কলাম সিলেক্টেড
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={activeExportCols.length === 0}
                  onClick={runExcelExport}
                  className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  Excel (.xlsx) ডাউনলোড
                </button>
                <button
                  type="button"
                  disabled={activeExportCols.length === 0}
                  onClick={runCsvExport}
                  className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  CSV ডাউনলোড
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
