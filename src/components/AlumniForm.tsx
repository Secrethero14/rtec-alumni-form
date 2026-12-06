"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Briefcase,
  Building2,
  Check,
  ChevronRight,
  Copy,
  Droplets,
  Edit3,
  GraduationCap,
  HeartHandshake,
  Lock,
  MessageSquareQuote,
  Phone,
  Plus,
  Search,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import type {
  AlumniRosterEntry,
  BatchRoster,
  FactoryReview,
  PreviousCompany,
  SubmissionRecord,
} from "@/types/alumni";

interface AlumniFormProps {
  batch: BatchRoster;
  mode?: "create" | "edit";
  initialRecord?: SubmissionRecord;
  editToken?: string;
}

const BLOOD_GROUPS = [
  "N/A",
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
];

function toBanglaDigits(num: number): string {
  const digits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return String(num).replace(/\d/g, (d) => digits[Number(d)]);
}

export default function AlumniForm({
  batch,
  mode = "create",
  initialRecord,
  editToken,
}: AlumniFormProps) {
  // Section 1: Identity
  const [department, setDepartment] = useState(initialRecord?.department || "");
  const [nameQuery, setNameQuery] = useState(initialRecord?.name || "");
  const [selectedStudent, setSelectedStudent] =
    useState<AlumniRosterEntry | null>(
      initialRecord
        ? {
            id: initialRecord.studentId,
            roll: initialRecord.roll,
            name: initialRecord.name,
            department: initialRecord.department,
            departmentBn: initialRecord.departmentBn,
            session: initialRecord.session,
          }
        : null
    );
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Section 2: Career
  const [currentCompany, setCurrentCompany] = useState(
    initialRecord?.currentCompany || ""
  );
  const [currentPosition, setCurrentPosition] = useState(
    initialRecord?.currentPosition || ""
  );
  const [primaryPrevCompany, setPrimaryPrevCompany] = useState(
    initialRecord?.previousCompanies?.[0]?.company || ""
  );
  const [primaryPrevPosition, setPrimaryPrevPosition] = useState(
    initialRecord?.previousCompanies?.[0]?.position || ""
  );
  const [extraPrevCompanies, setExtraPrevCompanies] = useState<
    PreviousCompany[]
  >(initialRecord?.previousCompanies?.slice(1) || []);
  const [linkedin, setLinkedin] = useState(initialRecord?.linkedin || "");

  // Extra previous company popup modal
  const [showPrevModal, setShowPrevModal] = useState(false);
  const [modalPrevCompany, setModalPrevCompany] = useState("");
  const [modalPrevPosition, setModalPrevPosition] = useState("");
  const [modalPrevDuration, setModalPrevDuration] = useState("");

  // Section 3: Community & Factory Review
  const [guideline, setGuideline] = useState(
    initialRecord?.guidelineForJuniors || ""
  );
  const [factoryReview, setFactoryReview] = useState<FactoryReview | null>(
    initialRecord?.factoryReview || null
  );
  const [section3Reviewed, setSection3Reviewed] = useState(
    Boolean(initialRecord?.guidelineForJuniors || initialRecord?.factoryReview)
  );

  // Factory review popup modal
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewTargetType, setReviewTargetType] = useState<
    "present" | "previous" | "other"
  >(initialRecord?.factoryReview?.targetType || "present");
  const [reviewCompanyName, setReviewCompanyName] = useState(
    initialRecord?.factoryReview?.companyName || ""
  );
  const [reviewText, setReviewText] = useState(
    initialRecord?.factoryReview?.review || ""
  );

  // Section 4: Contact & Submit
  const [phone, setPhone] = useState(initialRecord?.phone || "");
  const [bloodGroup, setBloodGroup] = useState(
    initialRecord?.bloodGroup || "N/A"
  );

  // Form states
  const [activeSection, setActiveSection] = useState<number>(1);
  const [submitting, setSubmitting] = useState(false);
  const [navigatingToEdit, setNavigatingToEdit] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    department?: string;
    student?: string;
    currentCompany?: string;
    currentPosition?: string;
    phone?: string;
  }>({});
  const [submittedResult, setSubmittedResult] = useState<{
    id: string;
    editToken: string;
    hasDuplicate?: boolean;
  } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedBatchShare, setCopiedBatchShare] = useState(false);
  const [savedLocalEdit, setSavedLocalEdit] = useState<{
    id: string;
    editToken: string;
    name: string;
    batchId: string;
  } | null>(null);

  const sectionRefs = [
    useRef<HTMLDivElement>(null),
    useRef<HTMLDivElement>(null),
    useRef<HTMLDivElement>(null),
    useRef<HTMLDivElement>(null),
  ];
  const deptRef = useRef<HTMLSelectElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const companyRef = useRef<HTMLInputElement>(null);
  const positionRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (mode !== "create") return;
    try {
      const raw = localStorage.getItem(`rtec_submission_batch_${batch.batchId}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.id && parsed?.editToken) {
          setSavedLocalEdit(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [batch.batchId, mode]);

  const deptBnLookup = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of batch.students) {
      if (s.department && s.departmentBn && !map.has(s.department)) {
        map.set(s.department, s.departmentBn);
      }
    }
    return map;
  }, [batch.students]);

  const departmentStudents = useMemo(() => {
    if (!department) return [];
    return batch.students.filter((s) => s.department === department);
  }, [batch.students, department]);

  // Suggestions only appear when user types at least 1 character
  const filteredSuggestions = useMemo(() => {
    if (!department) return [];
    const q = nameQuery.trim().toLowerCase();
    if (!q) return [];
    const tokens = q.split(/\s+/).filter(Boolean);
    return departmentStudents
      .filter((s) => {
        const target = `${s.name} ${s.id} ${s.roll || ""}`.toLowerCase();
        return tokens.every((t) => target.includes(t));
      })
      .slice(0, 10);
  }, [department, departmentStudents, nameQuery]);

  const allPreviousCompanies = useMemo(() => {
    const list: PreviousCompany[] = [];
    if (primaryPrevCompany.trim()) {
      list.push({
        company: primaryPrevCompany.trim(),
        position: primaryPrevPosition.trim(),
      });
    }
    for (const item of extraPrevCompanies) {
      if (item.company.trim()) list.push(item);
    }
    return list;
  }, [primaryPrevCompany, primaryPrevPosition, extraPrevCompanies]);

  const s1Complete = Boolean(
    department && selectedStudent?.name && selectedStudent?.id
  );
  const s2Complete = Boolean(currentCompany.trim() && currentPosition.trim());
  const s3Complete = Boolean(
    guideline.trim() ||
      factoryReview?.review?.trim() ||
      section3Reviewed ||
      phone.trim().length >= 6
  );
  const s4Complete = Boolean(/^01\d{9}$/.test(phone.trim()));

  const scrollToSection = (idx: number) => {
    setActiveSection(idx + 1);
    sectionRefs[idx]?.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const handleOpenReviewModal = () => {
    if (factoryReview) {
      setReviewTargetType(factoryReview.targetType);
      setReviewCompanyName(factoryReview.companyName);
      setReviewText(factoryReview.review);
    } else if (currentCompany.trim()) {
      setReviewTargetType("present");
      setReviewCompanyName(currentCompany.trim());
      setReviewText("");
    } else {
      setReviewTargetType("other");
      setReviewCompanyName("");
      setReviewText("");
    }
    setShowReviewModal(true);
  };

  const handleSaveReviewModal = () => {
    const resolvedName =
      reviewTargetType === "present"
        ? currentCompany.trim()
        : reviewCompanyName.trim();
    if (!resolvedName || !reviewText.trim()) {
      return;
    }
    setFactoryReview({
      targetType: reviewTargetType,
      companyName: resolvedName,
      review: reviewText.trim(),
    });
    setSection3Reviewed(true);
    setShowReviewModal(false);
  };

  const handleAddExtraPrevCompany = () => {
    if (!modalPrevCompany.trim()) return;
    setExtraPrevCompanies((prev) => [
      ...prev,
      {
        company: modalPrevCompany.trim(),
        position: modalPrevPosition.trim(),
        duration: modalPrevDuration.trim(),
      },
    ]);
    setModalPrevCompany("");
    setModalPrevPosition("");
    setModalPrevDuration("");
    setShowPrevModal(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const nextErrors: {
      department?: string;
      student?: string;
      currentCompany?: string;
      currentPosition?: string;
      phone?: string;
    } = {};

    if (!department) {
      nextErrors.department = "ডিপার্টমেন্ট নির্বাচন করুন";
    }
    if (!selectedStudent) {
      nextErrors.student = department
        ? "আপনার নামের কয়েকটি অক্ষর লিখে তালিকা থেকে সিলেক্ট করুন"
        : "আগে ডিপার্টমেন্ট সিলেক্ট করে তারপর নাম বেছে নিন";
    }
    if (!currentCompany.trim()) {
      nextErrors.currentCompany = "বর্তমান কোম্পানির নাম লিখুন";
    }
    if (!currentPosition.trim()) {
      nextErrors.currentPosition = "বর্তমান পদবী লিখুন";
    }
    const cleanPhone = phone.trim();
    if (!/^01\d{9}$/.test(cleanPhone)) {
      nextErrors.phone = !cleanPhone.startsWith("01")
        ? "ফোন নম্বর অবশ্যই 01 দিয়ে শুরু হতে হবে"
        : "সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (01XXXXXXXXX)";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setError("লাল চিহ্নিত ঘরগুলো পূরণ করুন");

      if (nextErrors.department && deptRef.current) {
        setActiveSection(1);
        deptRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
        setTimeout(() => deptRef.current?.focus({ preventScroll: true }), 250);
      } else if (nextErrors.student && nameInputRef.current) {
        setActiveSection(1);
        setShowSuggestions(true);
        nameInputRef.current.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
        setTimeout(
          () => nameInputRef.current?.focus({ preventScroll: true }),
          250
        );
      } else if (nextErrors.currentCompany && companyRef.current) {
        setActiveSection(2);
        companyRef.current.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
        setTimeout(
          () => companyRef.current?.focus({ preventScroll: true }),
          250
        );
      } else if (nextErrors.currentPosition && positionRef.current) {
        setActiveSection(2);
        positionRef.current.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
        setTimeout(
          () => positionRef.current?.focus({ preventScroll: true }),
          250
        );
      } else if (nextErrors.phone && phoneRef.current) {
        setActiveSection(4);
        phoneRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
        setTimeout(() => phoneRef.current?.focus({ preventScroll: true }), 250);
      }
      return;
    }

    if (!selectedStudent) return;
    setFieldErrors({});

    setSubmitting(true);
    try {
      const payload = {
        batchId: batch.batchId,
        department,
        departmentBn:
          selectedStudent.departmentBn || deptBnLookup.get(department) || "",
        session: selectedStudent.session || batch.session || "",
        name: selectedStudent.name,
        studentId: selectedStudent.id,
        roll: selectedStudent.roll || "",
        currentCompany: currentCompany.trim(),
        currentPosition: currentPosition.trim(),
        previousCompanies: allPreviousCompanies,
        linkedin: linkedin.trim(),
        guidelineForJuniors: guideline.trim(),
        factoryReview,
        phone: phone.trim(),
        bloodGroup,
      };

      if (mode === "edit" && initialRecord && editToken) {
        const res = await fetch(`/api/submissions/${initialRecord.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, editToken }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "আপডেট করা যায়নি, আবার চেষ্টা করুন");
        }
        try {
          localStorage.setItem(
            `rtec_submission_batch_${batch.batchId}`,
            JSON.stringify({
              id: initialRecord.id,
              editToken,
              name: selectedStudent.name,
              batchId: batch.batchId,
            })
          );
        } catch {
          // ignore
        }
        setSubmittedResult({
          id: initialRecord.id,
          editToken,
          hasDuplicate: false,
        });
      } else {
        const res = await fetch("/api/submissions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "সাবমিট করা যায়নি, আবার চেষ্টা করুন");
        }
        try {
          localStorage.setItem(
            `rtec_submission_batch_${batch.batchId}`,
            JSON.stringify({
              id: data.id,
              editToken: data.editToken,
              name: selectedStudent.name,
              batchId: batch.batchId,
            })
          );
        } catch {
          // ignore
        }
        setSubmittedResult({
          id: data.id,
          editToken: data.editToken,
          hasDuplicate: data.hasDuplicate,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "কিছু একটা সমস্যা হয়েছে");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSubmitting(false);
    }
  };

  const editUrl = submittedResult
    ? `${typeof window !== "undefined" ? window.location.origin : ""}/edit/${submittedResult.id}?token=${submittedResult.editToken}`
    : "";

  const handleCopyEditLink = async () => {
    if (!editUrl) return;
    try {
      await navigator.clipboard.writeText(editUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // ignore
    }
  };

  const handleCopyBatchShareLink = async () => {
    if (typeof window === "undefined") return;
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/batch/${batch.batchId}`
      );
      setCopiedBatchShare(true);
      setTimeout(() => setCopiedBatchShare(false), 2500);
    } catch {
      // ignore
    }
  };

  const inputClass =
    "w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-base sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-teal-700 dark:focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-100 dark:focus:ring-teal-900/50 transition-colors";

  const getFieldClass = (hasErr?: string) =>
    hasErr
      ? "w-full rounded-lg border-2 border-rose-500 dark:border-rose-500 bg-rose-50/40 dark:bg-rose-950/20 px-3.5 py-2.5 text-base sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-rose-600 focus:outline-none ring-2 ring-rose-200 dark:ring-rose-900/50"
      : inputClass;

  // Success View
  if (submittedResult) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8 sm:py-10">
        <div className="flex justify-end mb-3">
          <ThemeToggle />
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-700 dark:text-emerald-400 mb-5">
            <Check className="w-6 h-6 stroke-[2.5]" />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">
            {mode === "edit"
              ? "আপনার তথ্য আপডেট করার জন্য ধন্যবাদ"
              : "আপনার তথ্য দেওয়ার জন্য ধন্যবাদ"}
          </h2>
          <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed mb-5">
            আপনি চাইলে তথ্য এডিট করতে পারেন। আপনার পরিচিত ব্যাচমেট ও বন্ধুদের
            সাথে ফর্মের লিংকটি শেয়ার করুন এবং অ্যালামনাই ওয়েবসাইট তৈরি করতে
            আমাদের তথ্য দিয়ে সহযোগিতা করুন। ধন্যবাদ।
          </p>

          {submittedResult.hasDuplicate && (
            <div className="mb-5 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-sm flex gap-3">
              <AlertCircle className="w-5 h-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
              <p>
                এই আইডি দিয়ে আগেও একটি এন্ট্রি ছিল। দুটি এন্ট্রিই রাখা হয়েছে,
                দরকার হলে যোগাযোগ করে সঠিকটি রেখে দেওয়া হবে।
              </p>
            </div>
          )}

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1 flex items-center gap-2">
              <Edit3 className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              তথ্য এডিট করতে চাইলে
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-3">
              তথ্য এডিট করতে চাইলে এই লিংকে পরবর্তীতে ঢুকে আপনি আপনার তথ্য
              এডিট করতে পারবেন।
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <Link
                href={`/edit/${submittedResult.id}?token=${submittedResult.editToken}`}
                prefetch={true}
                onClick={() => setNavigatingToEdit(true)}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 active:scale-[0.99] transition"
              >
                <Edit3 className="w-4 h-4" />
                {navigatingToEdit ? "খুলছে..." : "তথ্য এডিট করুন"}
              </Link>
              <button
                type="button"
                onClick={handleCopyEditLink}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <Copy className="w-4 h-4" />
                {copiedLink ? "এডিট লিংক কপি হয়েছে" : "এডিট লিংক কপি করুন"}
              </button>
              <button
                type="button"
                onClick={handleCopyBatchShareLink}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-white dark:bg-slate-900 border border-teal-300 dark:border-teal-700 text-teal-800 dark:text-teal-300 text-sm font-medium hover:bg-teal-50 dark:hover:bg-teal-950 transition cursor-pointer"
              >
                <Copy className="w-4 h-4" />
                {copiedBatchShare
                  ? "ব্যাচের লিংক কপি হয়েছে"
                  : "ফর্ম লিংক শেয়ার করুন"}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const stepperItems = [
    { num: 1, label: "পরিচয়", done: s1Complete },
    { num: 2, label: "কর্মস্থল", done: s2Complete },
    { num: 3, label: "অভিজ্ঞতা", done: s3Complete },
    { num: 4, label: "সাবমিট", done: s4Complete },
  ];

  return (
    <div className="pb-14">
      {/* Clean Top Bar (Batch Badge + Theme Toggle only, no progress bar) */}
      <header className="sticky top-0 z-30 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-3xl mx-auto px-3 sm:px-4 py-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs sm:text-sm font-semibold bg-teal-50 dark:bg-teal-950 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
            <GraduationCap className="w-4 h-4" />
            {batch.label}
          </span>
          <ThemeToggle />
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-3xl mx-auto px-4 pt-5 sm:pt-6">
        <div className="mb-5">
          <h1 className="text-xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mb-2">
            {mode === "edit"
              ? "জমা দেওয়া তথ্য এডিট করুন"
              : `RTEC অ্যালামনাই ফর্ম (${batch.label})`}
          </h1>

          {/* Purpose Intro */}
          <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed mb-3">
            RTEC অ্যালামনাই ওয়েবসাইট বানানোর জন্য আমাদের প্রাক্তন শিক্ষার্থীদের
            তথ্য দরকার। দয়া করে আপনার তথ্য দিয়ে আমাদেরকে সাহায্য করুন।
          </p>

          {/* Privacy Assurance Box */}
          <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex gap-2.5 items-start text-xs sm:text-sm text-slate-700 dark:text-slate-300">
            <Lock className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong className="font-semibold text-slate-900 dark:text-slate-100">
                আপনার দেওয়া ডাটা সম্পূর্ণ সুরক্ষিত থাকবে
              </strong>{" "}
              এবং{" "}
              <span className="font-semibold text-teal-900 dark:text-teal-200 bg-teal-50 dark:bg-teal-950/70 px-1.5 py-0.5 rounded">
                শুধুমাত্র আরটেকের (RTEC) স্টুডেন্ট ও অ্যালামনাইরাই আপনার ডাটা
                দেখতে পারবে।
              </span>{" "}
              ফোন নম্বর সহ সবকিছুই কেবল ক্যাম্পাসের স্টুডেন্ট ও অ্যালামনাইদের
              জন্য থাকবে।
            </p>
          </div>
        </div>

        {/* Returning Browser Quick Edit Banner */}
        {mode === "create" && savedLocalEdit && (
          <div className="mb-5 p-3.5 sm:p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-sm text-amber-950 dark:text-amber-100 flex-1">
              <p className="font-semibold">
                এই ব্রাউজার থেকে আগেই একটি ফর্ম জমা দেওয়া আছে (
                {savedLocalEdit.name})
              </p>
              <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">
                চাইলে আগের তথ্য এডিট করতে পারেন অথবা নতুন ফর্ম পূরণ করতে পারেন।
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href={`/edit/${savedLocalEdit.id}?token=${savedLocalEdit.editToken}`}
                prefetch={true}
                onClick={() => setNavigatingToEdit(true)}
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-lg bg-amber-600 text-white text-xs sm:text-sm font-semibold hover:bg-amber-700 transition"
              >
                <Edit3 className="w-3.5 h-3.5" />
                {navigatingToEdit ? "খুলছে..." : "আগের তথ্য এডিট করুন"}
              </Link>
              <button
                type="button"
                onClick={() => setSavedLocalEdit(null)}
                aria-label="বন্ধ করুন"
                className="p-2 rounded-lg text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-sm flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Mobile Horizontal Stepper (keeps cards 100% full-width with equal edges on phones) */}
        <div className="sm:hidden mb-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 px-3 py-3">
          <div className="flex items-center justify-between">
            {stepperItems.map((item, idx) => (
              <React.Fragment key={item.num}>
                <button
                  type="button"
                  onClick={() => scrollToSection(idx)}
                  className="flex flex-col items-center gap-1 cursor-pointer shrink-0"
                >
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-colors ${
                      item.done
                        ? "bg-emerald-600 border-emerald-600 text-white"
                        : activeSection === item.num
                        ? "bg-white dark:bg-slate-900 border-teal-700 dark:border-teal-500 text-teal-800 dark:text-teal-300"
                        : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {item.done ? (
                      <Check className="w-4 h-4 stroke-[2.75]" />
                    ) : (
                      toBanglaDigits(item.num)
                    )}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                    {item.label}
                  </span>
                </button>
                {idx < stepperItems.length - 1 && (
                  <div
                    className={`h-[2px] flex-1 mx-1.5 mb-4 rounded-full transition-colors ${
                      item.done
                        ? "bg-emerald-500"
                        : "bg-slate-200 dark:bg-slate-800"
                    }`}
                  />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Form with Side Vertical Stepper on Desktop & Full-Width Cards on Mobile */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4 sm:space-y-0">
          {/* SECTION 1: IDENTITY */}
          <div
            ref={sectionRefs[0]}
            onFocus={() => setActiveSection(1)}
            className="grid grid-cols-1 sm:grid-cols-[44px_1fr] sm:gap-4 scroll-mt-24"
          >
            <div className="hidden sm:flex flex-col items-center">
              <button
                type="button"
                onClick={() => scrollToSection(0)}
                title="সেকশন ১: পরিচয়"
                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-sm sm:text-base font-bold border-2 transition-colors shrink-0 cursor-pointer ${
                  stepperItems[0].done
                    ? "bg-emerald-600 border-emerald-600 text-white"
                    : activeSection === 1
                    ? "bg-white dark:bg-slate-900 border-teal-700 dark:border-teal-500 text-teal-800 dark:text-teal-300"
                    : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400"
                }`}
              >
                {stepperItems[0].done ? (
                  <Check className="w-4 h-4 stroke-[2.75]" />
                ) : (
                  toBanglaDigits(1)
                )}
              </button>
              <div
                className={`w-[2px] flex-1 my-1.5 rounded-full transition-colors ${
                  stepperItems[0].done
                    ? "bg-emerald-500"
                    : "bg-slate-200 dark:bg-slate-800"
                }`}
              />
            </div>

            <div className="sm:pb-5 min-w-0">
              <div
                className={`bg-white dark:bg-slate-900 rounded-xl border p-4 sm:p-6 transition-colors ${
                  activeSection === 1
                    ? "border-teal-600/50 dark:border-teal-600/60"
                    : "border-slate-200 dark:border-slate-800"
                }`}
              >
                <div className="flex items-center gap-2.5 mb-4">
                  <span className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
                    <UserCheck className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                      ১. পরিচয়
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      ডিপার্টমেন্ট সিলেক্ট করে নামের কয়েকটি অক্ষর লিখুন
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
                      ডিপার্টমেন্ট <span className="text-rose-500">*</span>
                    </label>
                    <select
                      ref={deptRef}
                      value={department}
                      onChange={(e) => {
                        setDepartment(e.target.value);
                        setSelectedStudent(null);
                        setNameQuery("");
                        setShowSuggestions(false);
                        setFieldErrors((prev) => ({
                          ...prev,
                          department: undefined,
                          student: undefined,
                        }));
                      }}
                      className={getFieldClass(fieldErrors.department)}
                    >
                      <option value="">ডিপার্টমেন্ট নির্বাচন করুন</option>
                      {batch.departments.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.department && (
                      <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        {fieldErrors.department}
                      </p>
                    )}
                  </div>

                  {/* Name & Separate Locked ID Box */}
                  <div className="relative">
                    <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
                      আপনার নাম <span className="text-rose-500">*</span>
                    </label>

                    {selectedStudent ? (
                      <div className="space-y-3">
                        <div className="rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/50 px-3.5 py-2.5 flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900 dark:text-slate-100 text-sm sm:text-base break-words">
                            {selectedStudent.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedStudent(null);
                              setNameQuery("");
                              setShowSuggestions(false);
                              setTimeout(
                                () => nameInputRef.current?.focus(),
                                50
                              );
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white dark:bg-slate-900 border border-teal-300 dark:border-teal-700 text-xs font-semibold text-teal-800 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950 shrink-0 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            এডিট
                          </button>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            আইডি (অটোমেটিক পূরণ হয়েছে, পরিবর্তনযোগ্য নয়)
                          </label>
                          <input
                            type="text"
                            readOnly
                            value={selectedStudent.id}
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 px-3.5 py-2 text-sm font-mono font-semibold text-slate-800 dark:text-slate-200 cursor-not-allowed focus:outline-none"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="relative">
                          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 sm:top-3" />
                          <input
                            ref={nameInputRef}
                            type="text"
                            disabled={!department}
                            value={nameQuery}
                            onChange={(e) => {
                              const val = e.target.value;
                              setNameQuery(val);
                              setShowSuggestions(val.trim().length > 0);
                              setFieldErrors((prev) => ({
                                ...prev,
                                student: undefined,
                              }));
                            }}
                            placeholder={
                              department
                                ? "নামের কয়েকটি অক্ষর লিখুন"
                                : "আগে ডিপার্টমেন্ট বেছে নিন"
                            }
                            className={`${getFieldClass(fieldErrors.student)} pl-10 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:cursor-not-allowed`}
                          />

                          {showSuggestions &&
                            department &&
                            nameQuery.trim().length > 0 && (
                              <div className="absolute z-20 left-0 right-0 mt-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                                {filteredSuggestions.length > 0 ? (
                                  filteredSuggestions.map((student) => (
                                    <button
                                      key={`${student.id}-${student.name}`}
                                      type="button"
                                      onClick={() => {
                                        setSelectedStudent(student);
                                        setNameQuery(student.name);
                                        setShowSuggestions(false);
                                        setFieldErrors((prev) => ({
                                          ...prev,
                                          student: undefined,
                                        }));
                                        setActiveSection(2);
                                      }}
                                      className="w-full text-left px-3.5 py-2.5 min-h-[44px] hover:bg-teal-50 dark:hover:bg-teal-950/60 transition flex items-center justify-between gap-2 cursor-pointer"
                                    >
                                      <div className="min-w-0">
                                        <span className="font-medium text-sm text-slate-900 dark:text-slate-100 block truncate">
                                          {student.name}
                                        </span>
                                        {student.remarks && (
                                          <span className="text-[11px] text-amber-700 dark:text-amber-400 block">
                                            {student.remarks}
                                          </span>
                                        )}
                                      </div>
                                      <span className="text-xs font-mono text-slate-500 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded shrink-0">
                                        {student.id}
                                      </span>
                                    </button>
                                  ))
                                ) : (
                                  <div className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                                    এই ডিপার্টমেন্টে &ldquo;{nameQuery}&rdquo;
                                    নামে কাউকে পাওয়া যায়নি। বানান একটু বদলে
                                    দেখুন।
                                  </div>
                                )}
                              </div>
                            )}
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                            আইডি
                          </label>
                          <input
                            type="text"
                            readOnly
                            value=""
                            placeholder="নাম সিলেক্ট করলে আইডি অটোমেটিক বসবে"
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/60 px-3.5 py-2 text-sm text-slate-500 dark:text-slate-400 cursor-not-allowed focus:outline-none"
                          />
                        </div>
                      </div>
                    )}
                    {fieldErrors.student && !selectedStudent && (
                      <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        {fieldErrors.student}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 2: CAREER */}
          <div
            ref={sectionRefs[1]}
            onFocus={() => setActiveSection(2)}
            className="grid grid-cols-1 sm:grid-cols-[44px_1fr] sm:gap-4 scroll-mt-24"
          >
            <div className="hidden sm:flex flex-col items-center">
              <button
                type="button"
                onClick={() => scrollToSection(1)}
                title="সেকশন ২: কর্মস্থল"
                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-sm sm:text-base font-bold border-2 transition-colors shrink-0 cursor-pointer ${
                  stepperItems[1].done
                    ? "bg-emerald-600 border-emerald-600 text-white"
                    : activeSection === 2
                    ? "bg-white dark:bg-slate-900 border-teal-700 dark:border-teal-500 text-teal-800 dark:text-teal-300"
                    : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400"
                }`}
              >
                {stepperItems[1].done ? (
                  <Check className="w-4 h-4 stroke-[2.75]" />
                ) : (
                  toBanglaDigits(2)
                )}
              </button>
              <div
                className={`w-[2px] flex-1 my-1.5 rounded-full transition-colors ${
                  stepperItems[1].done
                    ? "bg-emerald-500"
                    : "bg-slate-200 dark:bg-slate-800"
                }`}
              />
            </div>

            <div className="sm:pb-5 min-w-0">
              <div
                className={`bg-white dark:bg-slate-900 rounded-xl border p-4 sm:p-6 transition-colors ${
                  activeSection === 2
                    ? "border-teal-600/50 dark:border-teal-600/60"
                    : "border-slate-200 dark:border-slate-800"
                }`}
              >
                <div className="flex items-center gap-2.5 mb-4">
                  <span className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
                    <Briefcase className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                      ২. বর্তমান ও পূর্বের কর্মস্থল
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      বাংলা বা ইংরেজি যেকোনো ভাষায় লিখতে পারেন
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
                        বর্তমান কোম্পানি{" "}
                        <span className="text-rose-500">*</span>
                      </label>
                      <input
                        ref={companyRef}
                        type="text"
                        value={currentCompany}
                        onChange={(e) => {
                          setCurrentCompany(e.target.value);
                          if (e.target.value.trim()) {
                            setFieldErrors((prev) => ({
                              ...prev,
                              currentCompany: undefined,
                            }));
                          }
                        }}
                        placeholder="যেমন: DBL Group"
                        className={getFieldClass(fieldErrors.currentCompany)}
                      />
                      {fieldErrors.currentCompany && (
                        <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          {fieldErrors.currentCompany}
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
                        বর্তমান পদবী <span className="text-rose-500">*</span>
                      </label>
                      <input
                        ref={positionRef}
                        type="text"
                        value={currentPosition}
                        onChange={(e) => {
                          setCurrentPosition(e.target.value);
                          if (e.target.value.trim()) {
                            setFieldErrors((prev) => ({
                              ...prev,
                              currentPosition: undefined,
                            }));
                          }
                        }}
                        placeholder="যেমন: Production Officer"
                        className={getFieldClass(fieldErrors.currentPosition)}
                      />
                      {fieldErrors.currentPosition && (
                        <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          {fieldErrors.currentPosition}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Previous Company */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                    <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1">
                      আগের কোম্পানি{" "}
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                        (ঐচ্ছিক, আগের কোনো কোম্পানিতে কাজ না করে থাকলে খালি
                        রাখুন)
                      </span>
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
                      <input
                        type="text"
                        value={primaryPrevCompany}
                        onChange={(e) => setPrimaryPrevCompany(e.target.value)}
                        placeholder="আগের কোম্পানির নাম"
                        className={inputClass}
                      />
                      <input
                        type="text"
                        value={primaryPrevPosition}
                        onChange={(e) => setPrimaryPrevPosition(e.target.value)}
                        placeholder="সেখানে আপনার পদবী"
                        className={inputClass}
                      />
                    </div>

                    {(primaryPrevCompany.trim().length > 0 ||
                      extraPrevCompanies.length > 0) && (
                      <div className="mt-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <span className="text-xs text-slate-700 dark:text-slate-300">
                          আরো কোথাও কাজ করার অভিজ্ঞতা থাকলে যোগ করতে পারেন
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowPrevModal(true)}
                          className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-teal-300 dark:border-teal-700 text-teal-800 dark:text-teal-300 text-xs font-semibold hover:bg-teal-50 dark:hover:bg-teal-950 transition shrink-0 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          আরেকটি কোম্পানি যোগ করুন
                        </button>
                      </div>
                    )}

                    {extraPrevCompanies.length > 0 && (
                      <div className="mt-2.5 space-y-2">
                        {extraPrevCompanies.map((item, idx) => (
                          <div
                            key={`${item.company}-${idx}`}
                            className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
                          >
                            <div className="min-w-0">
                              <span className="font-semibold text-slate-800 dark:text-slate-100">
                                {item.company}
                              </span>
                              {item.position && (
                                <span className="text-slate-600 dark:text-slate-300">
                                  , {item.position}
                                </span>
                              )}
                              {item.duration && (
                                <span className="text-slate-500 dark:text-slate-400 text-xs">
                                  {" "}
                                  ({item.duration})
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setExtraPrevCompanies((prev) =>
                                  prev.filter((_, i) => i !== idx)
                                )
                              }
                              className="text-slate-400 hover:text-rose-500 p-1.5 shrink-0 cursor-pointer"
                              title="মুছুন"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* LinkedIn */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                    <label className="text-sm font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 mb-1">
                      <span className="w-4 h-4 rounded-xs bg-[#0A66C2] text-white text-[10px] font-bold inline-flex items-center justify-center leading-none">
                        in
                      </span>
                      LinkedIn লিংক বা আইডির নাম{" "}
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                        (ঐচ্ছিক)
                      </span>
                    </label>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-2 leading-relaxed">
                      LinkedIn আইডির লিংক পেস্ট করুন অথবা শুধু LinkedIn আইডির
                      নাম লিখুন।
                    </p>
                    <input
                      type="text"
                      value={linkedin}
                      onChange={(e) => setLinkedin(e.target.value)}
                      placeholder="লিংক পেস্ট করুন বা নাম লিখুন"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 3: GUIDELINE & FACTORY REVIEW */}
          <div
            ref={sectionRefs[2]}
            onFocus={() => setActiveSection(3)}
            className="grid grid-cols-1 sm:grid-cols-[44px_1fr] sm:gap-4 scroll-mt-24"
          >
            <div className="hidden sm:flex flex-col items-center">
              <button
                type="button"
                onClick={() => scrollToSection(2)}
                title="সেকশন ৩: গাইডলাইন ও রিভিউ"
                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-sm sm:text-base font-bold border-2 transition-colors shrink-0 cursor-pointer ${
                  stepperItems[2].done
                    ? "bg-emerald-600 border-emerald-600 text-white"
                    : activeSection === 3
                    ? "bg-white dark:bg-slate-900 border-teal-700 dark:border-teal-500 text-teal-800 dark:text-teal-300"
                    : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400"
                }`}
              >
                {stepperItems[2].done ? (
                  <Check className="w-4 h-4 stroke-[2.75]" />
                ) : (
                  toBanglaDigits(3)
                )}
              </button>
              <div
                className={`w-[2px] flex-1 my-1.5 rounded-full transition-colors ${
                  stepperItems[2].done
                    ? "bg-emerald-500"
                    : "bg-slate-200 dark:bg-slate-800"
                }`}
              />
            </div>

            <div className="sm:pb-5 min-w-0">
              <div
                className={`bg-white dark:bg-slate-900 rounded-xl border p-4 sm:p-6 transition-colors ${
                  activeSection === 3
                    ? "border-teal-600/50 dark:border-teal-600/60"
                    : "border-slate-200 dark:border-slate-800"
                }`}
              >
                <div className="flex items-center gap-2.5 mb-4">
                  <span className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
                    <HeartHandshake className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                      ৩. জুনিয়রদের জন্য পরামর্শ ও ফ্যাক্টরি রিভিউ
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      এই সেকশনটি ঐচ্ছিক, চাইলে লিখতে পারেন অথবা পরের ধাপে যেতে
                      পারেন
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1">
                      অভিজ্ঞতা ও গাইডলাইন শেয়ার করুন{" "}
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                        (ঐচ্ছিক)
                      </span>
                    </label>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mb-2 leading-relaxed">
                      ইন্টার্নশিপ, চাকরির সেক্টর বা কে কোন সেক্টরে যাবে, এগুলো
                      নিয়ে আপনার অভিজ্ঞতা শেয়ার করুন। হতে পারে আপনার একটি
                      অভিজ্ঞতাই একজন জুনিয়রের ক্যারিয়ার গাইডলাইনে যথেষ্ট
                      ভূমিকা রাখবে।
                    </p>
                    <textarea
                      rows={3}
                      value={guideline}
                      onChange={(e) => setGuideline(e.target.value)}
                      placeholder="আপনার অভিজ্ঞতা বা পরামর্শ লিখুন..."
                      className={inputClass}
                    />
                  </div>

                  {/* Factory Review */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5 mb-2">
                      <Building2 className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                      ফ্যাক্টরি সম্পর্কে রিভিউ{" "}
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                        (ঐচ্ছিক)
                      </span>
                    </span>

                    {factoryReview ? (
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <div>
                            <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950 px-2 py-0.5 rounded">
                              {factoryReview.targetType === "present"
                                ? "বর্তমান ফ্যাক্টরি"
                                : factoryReview.targetType === "previous"
                                ? "আগের ফ্যাক্টরি"
                                : "অন্যান্য ফ্যাক্টরি"}
                            </span>
                            <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm mt-1">
                              {factoryReview.companyName}
                            </h4>
                          </div>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={handleOpenReviewModal}
                              className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                            >
                              এডিট
                            </button>
                            <button
                              type="button"
                              onClick={() => setFactoryReview(null)}
                              className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                            >
                              মুছুন
                            </button>
                          </div>
                        </div>
                        <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line">
                          {factoryReview.review}
                        </p>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={handleOpenReviewModal}
                        className="w-full min-h-[44px] rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 hover:bg-teal-50/40 dark:hover:bg-teal-950/40 hover:border-teal-400 dark:hover:border-teal-600 transition p-3.5 text-left flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <MessageSquareQuote className="w-5 h-5 text-teal-700 dark:text-teal-400 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                              ফ্যাক্টরি সম্পর্কে ২-৩ লাইন লিখুন
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              বর্তমান, আগের বা অন্য যেকোনো ফ্যাক্টরি সিলেক্ট
                              করা যাবে
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>
                    )}
                  </div>

                  {!s3Complete && (
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setSection3Reviewed(true);
                          scrollToSection(3);
                        }}
                        className="text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-teal-800 dark:hover:text-teal-300 inline-flex items-center gap-1 min-h-[36px] cursor-pointer"
                      >
                        পরের ধাপে যান
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 4: CONTACT & SUBMIT */}
          <div
            ref={sectionRefs[3]}
            onFocus={() => setActiveSection(4)}
            className="grid grid-cols-1 sm:grid-cols-[44px_1fr] sm:gap-4 scroll-mt-24"
          >
            <div className="hidden sm:flex flex-col items-center">
              <button
                type="button"
                onClick={() => scrollToSection(3)}
                title="সেকশন ৪: যোগাযোগ ও সাবমিট"
                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-sm sm:text-base font-bold border-2 transition-colors shrink-0 cursor-pointer ${
                  stepperItems[3].done
                    ? "bg-emerald-600 border-emerald-600 text-white"
                    : activeSection === 4
                    ? "bg-white dark:bg-slate-900 border-teal-700 dark:border-teal-500 text-teal-800 dark:text-teal-300"
                    : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400"
                }`}
              >
                {stepperItems[3].done ? (
                  <Check className="w-4 h-4 stroke-[2.75]" />
                ) : (
                  toBanglaDigits(4)
                )}
              </button>
            </div>

            <div className="min-w-0">
              <div
                className={`bg-white dark:bg-slate-900 rounded-xl border p-4 sm:p-6 transition-colors ${
                  activeSection === 4
                    ? "border-teal-600/50 dark:border-teal-600/60"
                    : "border-slate-200 dark:border-slate-800"
                }`}
              >
                <div className="flex items-center gap-2.5 mb-4">
                  <span className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                      ৪. যোগাযোগ ও সাবমিট
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      ফোন নম্বর দিয়ে ফর্ম সাবমিট করুন
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
                      ফোন নম্বর <span className="text-rose-500">*</span>
                    </label>
                    <input
                      ref={phoneRef}
                      type="tel"
                      inputMode="numeric"
                      maxLength={11}
                      pattern="01[0-9]{9}"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => {
                        const digitsOnly = e.target.value
                          .replace(/[^\d]/g, "")
                          .slice(0, 11);
                        setPhone(digitsOnly);
                        if (
                          digitsOnly.length >= 2 &&
                          !digitsOnly.startsWith("01")
                        ) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            phone: "ফোন নম্বর অবশ্যই 01 দিয়ে শুরু হতে হবে",
                          }));
                        } else if (
                          digitsOnly.length === 11 &&
                          digitsOnly.startsWith("01")
                        ) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            phone: undefined,
                          }));
                        } else if (fieldErrors.phone) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            phone: undefined,
                          }));
                        }
                      }}
                      placeholder="01XXXXXXXXX (১১ ডিজিট)"
                      className={getFieldClass(fieldErrors.phone)}
                    />
                    <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>01 দিয়ে শুরু, মোট ১১ ডিজিট</span>
                      <span className="font-mono font-semibold">
                        {phone.length}/11
                      </span>
                    </div>
                    {fieldErrors.phone && (
                      <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        {fieldErrors.phone}
                      </p>
                    )}
                    <p className="mt-1.5 text-xs text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
                      <span>
                        ফোন নম্বর পাবলিকলি দেখাবে না,{" "}
                        <strong className="font-semibold text-teal-800 dark:text-teal-300">
                          শুধু RTEC স্টুডেন্ট ও অ্যালামনাইদের জন্য
                        </strong>
                      </span>
                    </p>
                  </div>

                  <div>
                    <label className="text-sm font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 mb-1.5">
                      <Droplets className="w-4 h-4 text-rose-500" />
                      ব্লাড গ্রুপ{" "}
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                        (ঐচ্ছিক)
                      </span>
                    </label>
                    <select
                      value={bloodGroup}
                      onChange={(e) => setBloodGroup(e.target.value)}
                      className={inputClass}
                    >
                      {BLOOD_GROUPS.map((bg) => (
                        <option key={bg} value={bg}>
                          {bg === "N/A" ? "N/A (জানা নেই)" : bg}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[48px] py-3 px-6 rounded-lg bg-teal-700 hover:bg-teal-800 active:scale-[0.99] disabled:bg-teal-400 text-white font-bold text-base transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {submitting
                      ? "জমা হচ্ছে..."
                      : mode === "edit"
                      ? "তথ্য আপডেট করুন"
                      : "ফর্ম সাবমিট করুন"}
                    {!submitting && <Check className="w-5 h-5" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>

      {/* Modal: Extra Previous Companies */}
      {showPrevModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl max-w-md w-full p-5 sm:p-6 shadow-xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                আগের আরেকটি কোম্পানি যোগ করুন
              </h3>
              <button
                type="button"
                onClick={() => setShowPrevModal(false)}
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  কোম্পানির নাম <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={modalPrevCompany}
                  onChange={(e) => setModalPrevCompany(e.target.value)}
                  placeholder="যেমন: Beximco Textiles"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  পদবী
                </label>
                <input
                  type="text"
                  value={modalPrevPosition}
                  onChange={(e) => setModalPrevPosition(e.target.value)}
                  placeholder="যেমন: Executive"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  সময়কাল (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={modalPrevDuration}
                  onChange={(e) => setModalPrevDuration(e.target.value)}
                  placeholder="যেমন: ২০২২ থেকে ২০২৪"
                  className={inputClass}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button
                type="button"
                onClick={() => setShowPrevModal(false)}
                className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={handleAddExtraPrevCompany}
                disabled={!modalPrevCompany.trim()}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 disabled:bg-slate-300 dark:disabled:bg-slate-700 cursor-pointer"
              >
                যোগ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Factory Review */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl max-w-lg w-full p-5 sm:p-6 shadow-xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                ফ্যাক্টরি সম্পর্কে রিভিউ
              </h3>
              <button
                type="button"
                onClick={() => setShowReviewModal(false)}
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  কোন ফ্যাক্টরি সম্পর্কে লিখছেন?
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "present" as const, label: "বর্তমান ফ্যাক্টরি" },
                    { id: "previous" as const, label: "আগের ফ্যাক্টরি" },
                    { id: "other" as const, label: "অন্যান্য" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setReviewTargetType(opt.id);
                        if (opt.id === "present") {
                          setReviewCompanyName(currentCompany.trim());
                        } else if (opt.id === "previous") {
                          setReviewCompanyName(
                            allPreviousCompanies[0]?.company || ""
                          );
                        } else {
                          setReviewCompanyName("");
                        }
                      }}
                      className={`min-h-[40px] px-2 sm:px-3 py-2 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                        reviewTargetType === opt.id
                          ? "bg-teal-700 border-teal-700 text-white"
                          : "bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {reviewTargetType === "present" ? (
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm">
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    বর্তমান কোম্পানি:
                  </span>
                  <strong className="text-slate-900 dark:text-slate-100">
                    {currentCompany.trim() ||
                      "(উপরে সেকশন ২-এ বর্তমান কোম্পানির নাম লিখুন)"}
                  </strong>
                </div>
              ) : reviewTargetType === "previous" &&
                allPreviousCompanies.length > 0 ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    কোন আগের ফ্যাক্টরি?
                  </label>
                  <select
                    value={reviewCompanyName}
                    onChange={(e) => setReviewCompanyName(e.target.value)}
                    className={inputClass}
                  >
                    {allPreviousCompanies.map((c, idx) => (
                      <option key={`${c.company}-${idx}`} value={c.company}>
                        {c.company}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    ফ্যাক্টরির নাম <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={reviewCompanyName}
                    onChange={(e) => setReviewCompanyName(e.target.value)}
                    placeholder="ফ্যাক্টরির নাম লিখুন"
                    className={inputClass}
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  রিভিউ (২-৩ লাইনে কাজের পরিবেশ, স্যালারি বা শেখার সুযোগ){" "}
                  <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="নতুন ফ্রেশার বা জুনিয়রদের জন্য এই ফ্যাক্টরি কেমন"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <button
                type="button"
                onClick={() => setShowReviewModal(false)}
                className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={handleSaveReviewModal}
                disabled={
                  !reviewText.trim() ||
                  (reviewTargetType === "present"
                    ? !currentCompany.trim()
                    : !reviewCompanyName.trim())
                }
                className="min-h-[40px] px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 disabled:bg-slate-300 dark:disabled:bg-slate-700 cursor-pointer"
              >
                সেভ করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
