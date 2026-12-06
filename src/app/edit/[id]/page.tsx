import Link from "next/link";
import { AlertCircle } from "lucide-react";
import AlumniForm from "@/components/AlumniForm";
import ThemeToggle from "@/components/ThemeToggle";
import { getBatchById } from "@/lib/batches";
import { getSubmissionById } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function EditSubmissionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string; admin?: string }>;
}) {
  const { id } = await params;
  const { token } = await searchParams;

  const record = await getSubmissionById(id);

  if (!record || !token || token !== record.editToken) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12">
        <div className="flex justify-end mb-3">
          <ThemeToggle />
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-rose-200 dark:border-rose-800 p-6 sm:p-8 text-center">
          <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">
            এডিট লিংকটি সঠিক নয় বা মেয়াদ শেষ
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mb-6">
            তথ্য এডিট করার জন্য ফর্ম সাবমিটের পর পাওয়া সঠিক লিংকটি প্রয়োজন।
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-lg bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 transition"
          >
            হোম পেজে ফিরুন
          </Link>
        </div>
      </div>
    );
  }

  const batch = getBatchById(record.batchId) || {
    batchId: record.batchId,
    label: `ব্যাচ ${record.batchId}`,
    shortLabel: `ব্যাচ ${record.batchId}`,
    departments: [record.department],
    students: [
      {
        id: record.studentId,
        roll: record.roll,
        name: record.name,
        department: record.department,
      },
    ],
  };

  const { editHistory: _hiddenHistory, ...safeRecord } = record;

  return (
    <AlumniForm
      batch={batch}
      mode="edit"
      initialRecord={safeRecord}
      editToken={token}
    />
  );
}
