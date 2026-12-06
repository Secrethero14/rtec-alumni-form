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
  ShieldCheck,
  Sparkles,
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

function getMotivation(percent: number): { message: string; timeLeft: string } {
  if (percent >= 100) {
    return {
      message:
        "সব তথ্য একদম গুছানো হয়ে গেছে ভাই! নিচের সাবমিট বাটনে চাপ দিলেই কাজ শেষ।",
      timeLeft: "সাবমিটের জন্য প্রস্তুত",
    };
  }
  if (percent >= 75) {
    return {
      message:
        "একদম শেষ প্রান্তে! শুধু ফোন নম্বরটা দিলেই কমপ্লিট (নম্বর শুধু জুনিয়ররাই দেখবে)।",
      timeLeft: "আর মাত্র ~৩০ সেকেন্ড",
    };
  }
  if (percent >= 50) {
    return {
      message:
        "অর্ধেকের বেশি রাস্তা পার ভাই! আপনার বাস্তব অভিজ্ঞতা আর ছোট্ট একটা গাইডলাইন জুনিয়রদের অনেক কাজে আসবে।",
      timeLeft: "আর ~১ মিনিট বাকি",
    };
  }
  if (percent >= 25) {
    return {
      message:
        "পরিচয় পর্ব ডান! এবার বর্তমান কোম্পানি ও পদবী দিলে জুনিয়ররা ইন্ডাস্ট্রির খোঁজ পাবে।",
      timeLeft: "আর ~১.৫ মিনিট বাকি",
    };
  }
  if (percent > 0) {
    return {
      message:
        "দারুণ শুরু! ডিপার্টমেন্ট সিলেক্ট করে নামের কয়েকটা অক্ষর লিখলেই আইডি অটোমেটিক বসে যাবে।",
      timeLeft: "প্রায় ~২ মিনিট লাগবে",
    };
  }
  return {
    message:
      "ক্যাম্পাসের জুনিয়রদের পাশে দাঁড়াতে মাত্র ২ মিনিট — শুরুটা করুন আপনার ডিপার্টমেন্ট দিয়ে।",
    timeLeft: "প্রায় ~২ মিনিট লাগবে",
  };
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

  const filteredSuggestions = useMemo(() => {
    if (!department) return [];
    const q = nameQuery.trim().toLowerCase();
    if (!q) return departmentStudents.slice(0, 8);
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
  const s4Complete = Boolean(phone.trim().length >= 8);

  const progressPercent = useMemo(() => {
    let score = 0;
    if (department) score += 10;
    if (selectedStudent?.id) score += 15;
    if (currentCompany.trim()) score += 15;
    if (currentPosition.trim()) score += 10;
    if (primaryPrevCompany.trim() || linkedin.trim()) score += 5;
    if (guideline.trim() || factoryReview?.review?.trim() || section3Reviewed)
      score += 20;
    if (phone.trim().length >= 8) score += 20;
    if (bloodGroup && bloodGroup !== "N/A") score += 5;
    if (s1Complete && s2Complete && s3Complete && s4Complete) {
      return 100;
    }
    return Math.min(95, score);
  }, [
    department,
    selectedStudent,
    currentCompany,
    currentPosition,
    primaryPrevCompany,
    linkedin,
    guideline,
    factoryReview,
    section3Reviewed,
    phone,
    bloodGroup,
    s1Complete,
    s2Complete,
    s3Complete,
    s4Complete,
  ]);

  const motivation = getMotivation(progressPercent);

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
      nextErrors.department = "ডিপার্টমেন্ট নির্বাচন করা আবশ্যক।";
    }
    if (!selectedStudent) {
      nextErrors.student = department
        ? "সাজেশন তালিকা থেকে আপনার নাম সিলেক্ট করুন।"
        : "আগে ডিপার্টমেন্ট সিলেক্ট করে তারপর আপনার নাম বেছে নিন।";
    }
    if (!currentCompany.trim()) {
      nextErrors.currentCompany = "বর্তমান কোম্পানি বা প্রতিষ্ঠানের নাম লিখুন।";
    }
    if (!currentPosition.trim()) {
      nextErrors.currentPosition = "আপনার বর্তমান পদবী (Position) লিখুন।";
    }
    const phoneDigits = phone.replace(/[^\d]/g, "");
    if (!phone.trim() || phoneDigits.length < 8) {
      nextErrors.phone = "সঠিক ফোন নম্বর দিন (কমপক্ষে ৮-১১টি সংখ্যা)।";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setError(
        "লাল চিহ্নিত প্রয়োজনীয় ঘরগুলো পূরণ না করলে ফর্ম সাবমিট হবে না।"
      );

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
          throw new Error(data.error || "আপডেট করতে সমস্যা হয়েছে।");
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
          throw new Error(data.error || "সাবমিট করতে সমস্যা হয়েছে।");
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
      setError(err instanceof Error ? err.message : "কিছু একটা সমস্যা হয়েছে।");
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

  const inputClass =
    "w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-base sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-teal-600 dark:focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-100 dark:focus:ring-teal-900/50";

  const getFieldClass = (hasErr?: string) =>
    hasErr
      ? "w-full rounded-xl border-2 border-rose-500 dark:border-rose-500 bg-rose-50/40 dark:bg-rose-950/20 px-3.5 py-2.5 text-base sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-rose-600 focus:outline-none ring-2 ring-rose-200 dark:ring-rose-900/50"
      : inputClass;

  // Success View
  if (submittedResult) {
    return (
      <div className="max-w-2xl mx-auto px-3 sm:px-4 py-8 sm:py-10">
        <div className="flex justify-end mb-3">
          <ThemeToggle />
        </div>
        <div className="bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 rounded-3xl p-5 sm:p-8 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-700 dark:text-emerald-400 mb-5">
            <Check className="w-7 h-7 stroke-[2.5]" />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">
            {mode === "edit"
              ? "আপনার তথ্য আপডেট হয়েছে!"
              : "অসংখ্য ধন্যবাদ ভাই! আপনার তথ্য সংরক্ষিত হয়েছে।"}
          </h2>
          <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed mb-5">
            {selectedStudent?.name} ({department}) — আপনার অভিজ্ঞতা ও তথ্য
            RTEC-এর জুনিয়রদের জন্য অমূল্য হয়ে থাকবে।
          </p>

          {submittedResult.hasDuplicate && (
            <div className="mb-5 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-sm flex gap-3">
              <AlertCircle className="w-5 h-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
              <div>
                <p className="font-semibold mb-0.5">
                  একই আইডি দিয়ে একাধিক এন্ট্রি শনাক্ত হয়েছে
                </p>
                <p className="text-amber-800 dark:text-amber-300">
                  চিন্তার কিছু নেই — দুটি তথ্যই অ্যাডমিন প্যানেলে সংরক্ষিত
                  আছে। প্রয়োজনে আপনার সাথে ব্যক্তিগতভাবে যোগাযোগ করে সঠিকটি
                  নিশ্চিত করা হবে।
                </p>
              </div>
            </div>
          )}

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 mb-6">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1 flex items-center gap-2">
              <Edit3 className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              ভবিষ্যতে কোনো তথ্য ভুল মনে হলে বা পরিবর্তন করতে চাইলে
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-3">
              কোনো লগইন ছাড়াই নিচের গোপন এডিট লিংক দিয়ে যেকোনো সময় আপনার তথ্য
              আপডেট করতে পারবেন:
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <Link
                href={`/edit/${submittedResult.id}?token=${submittedResult.editToken}`}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 transition"
              >
                <Edit3 className="w-4 h-4" />
                তথ্য এডিট করুন
              </Link>
              <button
                type="button"
                onClick={handleCopyEditLink}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <Copy className="w-4 h-4" />
                {copiedLink ? "লিংক কপি হয়েছে!" : "এডিট লিংক কপি করুন"}
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 pt-4 border-t border-slate-100 dark:border-slate-800">
            সাবমিট করার পর এখানে শুধুমাত্র আপনার নিজের তথ্য সংরক্ষিত থাকবে —
            অন্য কারও তথ্য দেখা যাবে না।
          </p>
        </div>
      </div>
    );
  }

  const stepperItems = [
    { num: 1, label: "পরিচয়", done: s1Complete },
    { num: 2, label: "ক্যারিয়ার", done: s2Complete },
    { num: 3, label: "গাইডলাইন ও রিভিউ", done: s3Complete },
    { num: 4, label: "যোগাযোগ ও সাবমিট", done: s4Complete },
  ];

  return (
    <div className="pb-16">
      {/* Sticky Top Progress Bar + Motivational Header */}
      <div className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="max-w-3xl mx-auto px-3 sm:px-4 py-2.5 sm:py-3">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-50 dark:bg-teal-950 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800 shrink-0">
                <GraduationCap className="w-3.5 h-3.5" />
                {batch.shortLabel}
              </span>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                {motivation.timeLeft}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs sm:text-sm font-bold text-teal-800 dark:text-teal-300 tabular-nums">
                {toBanglaDigits(progressPercent)}% সম্পন্ন
              </span>
              <ThemeToggle />
            </div>
          </div>

          <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-1.5">
            <div
              className="h-full bg-gradient-to-r from-teal-600 to-emerald-500 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 flex items-start gap-1.5 leading-snug">
            <Sparkles className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <span>{motivation.message}</span>
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-3xl mx-auto px-2.5 sm:px-4 pt-5 sm:pt-6">
        {/* Header Card */}
        <div className="mb-5 px-1">
          <div className="mb-2.5">
            <h1 className="text-xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              {mode === "edit"
                ? "আপনার তথ্য এডিট করুন"
                : `RTEC অ্যালামনাই তথ্য ফর্ম — ${batch.label}`}
            </h1>
          </div>

          {/* Privacy Assurance Banner */}
          <div className="p-3.5 rounded-2xl bg-teal-50/70 dark:bg-teal-950/40 border border-teal-200/80 dark:border-teal-800/80 flex gap-3 items-start text-xs sm:text-sm text-teal-950 dark:text-teal-100">
            <ShieldCheck className="w-5 h-5 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>প্রাইভেসি নিশ্চয়তা:</strong> আপনার সব তথ্য সবার জন্য
              উন্মুক্ত থাকবে না। বাইরের মানুষ কেবল আপনার{" "}
              <span className="font-semibold">
                নাম, ডিপার্টমেন্ট ও বর্তমান কর্মস্থল
              </span>{" "}
              দেখতে পারবে। ফোন নম্বর, ব্লাড গ্রুপ, গাইডলাইন ও রিভিউ শুধুমাত্র{" "}
              <span className="font-semibold">RTEC ক্যাম্পাসের জুনিয়ররাই</span>{" "}
              দেখতে পারবে।
            </p>
          </div>
        </div>

        {/* Returning Browser Quick Edit Banner */}
        {mode === "create" && savedLocalEdit && (
          <div className="mb-5 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-sm text-amber-950 dark:text-amber-100">
              <p className="font-semibold">
                আপনি ইতোমধ্যে ফর্ম পূরণ করেছেন ({savedLocalEdit.name})
              </p>
              <p className="text-xs text-amber-800 dark:text-amber-300">
                কোনো তথ্য পরিবর্তন বা ঠিক করতে চাইলে নতুন করে ফর্ম না ভরে
                সরাসরি এডিট করতে পারেন।
              </p>
            </div>
            <Link
              href={`/edit/${savedLocalEdit.id}?token=${savedLocalEdit.editToken}`}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 text-white text-xs sm:text-sm font-semibold hover:bg-amber-700 transition shrink-0"
            >
              <Edit3 className="w-4 h-4" />
              আগের তথ্য এডিট করুন
            </Link>
          </div>
        )}

        {error && (
          <div className="mb-5 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-sm flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Form with Side Vertical Stepper ("পাশে লম্বা টান + গোল্লা + টিকমার্ক") */}
        <form onSubmit={handleSubmit} noValidate className="space-y-0">
          {/* SECTION 1: IDENTITY */}
          <div
            ref={sectionRefs[0]}
            onFocus={() => setActiveSection(1)}
            className="grid grid-cols-[28px_1fr] sm:grid-cols-[46px_1fr] gap-2 sm:gap-4 scroll-mt-32"
          >
            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={() => scrollToSection(0)}
                title="সেকশন ১: পরিচয়"
                className={`w-7 h-7 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-xs sm:text-sm font-bold border-2 transition-all shrink-0 cursor-pointer ${
                  stepperItems[0].done
                    ? "bg-emerald-600 border-emerald-600 text-white shadow-sm"
                    : activeSection === 1
                    ? "bg-white dark:bg-slate-900 border-teal-700 dark:border-teal-500 text-teal-800 dark:text-teal-300 ring-4 ring-teal-100 dark:ring-teal-900/40"
                    : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400"
                }`}
              >
                {stepperItems[0].done ? (
                  <Check className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.75]" />
                ) : (
                  toBanglaDigits(1)
                )}
              </button>
              <div
                className={`w-[3px] flex-1 my-1.5 rounded-full transition-colors ${
                  stepperItems[0].done
                    ? "bg-emerald-500"
                    : "bg-slate-200 dark:bg-slate-800"
                }`}
              />
            </div>

            <div className="pb-5 sm:pb-6 min-w-0">
              <div
                className={`bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border p-4 sm:p-6 shadow-xs transition ${
                  activeSection === 1
                    ? "border-teal-300 dark:border-teal-700 ring-1 ring-teal-100 dark:ring-teal-900/40"
                    : "border-slate-200 dark:border-slate-800"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
                      <UserCheck className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                        ১. আপনার পরিচয়
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        ডিপার্টমেন্ট সিলেক্ট করে নামের কয়েকটি অক্ষর লিখুন
                      </p>
                    </div>
                  </div>
                  {s1Complete && (
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950 px-2.5 py-1 rounded-full shrink-0">
                      সম্পন্ন
                    </span>
                  )}
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
                      ডিপার্টমেন্ট <span className="text-rose-500">*</span>
                    </label>
                    <select
                      ref={deptRef}
                      value={department}
                      disabled={mode === "edit"}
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
                      className={`${getFieldClass(fieldErrors.department)} disabled:bg-slate-100 dark:disabled:bg-slate-800`}
                    >
                      <option value="">-- ডিপার্টমেন্ট নির্বাচন করুন --</option>
                      {batch.departments.map((dept) => {
                        const bn = deptBnLookup.get(dept);
                        return (
                          <option key={dept} value={dept}>
                            {bn ? `${dept} (${bn})` : dept}
                          </option>
                        );
                      })}
                    </select>
                    {fieldErrors.department && (
                      <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        {fieldErrors.department}
                      </p>
                    )}
                  </div>

                  <div className="relative">
                    <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
                      আপনার নাম <span className="text-rose-500">*</span>
                    </label>

                    {selectedStudent ? (
                      <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/50 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 dark:text-slate-100 text-base break-words">
                            {selectedStudent.name}
                          </p>
                          <p className="text-xs text-emerald-800 dark:text-emerald-300 mt-0.5 flex flex-wrap gap-x-3 gap-y-1">
                            <span>
                              আইডি / রেজিস্ট্রেশন নং:{" "}
                              <strong className="font-mono">
                                {selectedStudent.id}
                              </strong>
                            </span>
                            {selectedStudent.roll && (
                              <span>
                                সিরিয়াল: <strong>{selectedStudent.roll}</strong>
                              </span>
                            )}
                            {selectedStudent.remarks && (
                              <span className="text-amber-800 dark:text-amber-300 font-medium">
                                ({selectedStudent.remarks})
                              </span>
                            )}
                          </p>
                        </div>
                        {mode === "create" && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedStudent(null);
                              setNameQuery("");
                              setShowSuggestions(true);
                            }}
                            className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline self-start sm:self-center shrink-0 cursor-pointer"
                          >
                            নাম পরিবর্তন করুন
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 sm:top-3" />
                        <input
                          ref={nameInputRef}
                          type="text"
                          disabled={!department}
                          value={nameQuery}
                          onFocus={() => setShowSuggestions(true)}
                          onChange={(e) => {
                            setNameQuery(e.target.value);
                            setShowSuggestions(true);
                            setFieldErrors((prev) => ({
                              ...prev,
                              student: undefined,
                            }));
                          }}
                          placeholder={
                            department
                              ? "নামের প্রথম ২-৩টি অক্ষর লিখুন..."
                              : "আগে উপরে ডিপার্টমেন্ট সিলেক্ট করুন"
                          }
                          className={`${getFieldClass(fieldErrors.student)} pl-10 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:cursor-not-allowed`}
                        />

                        {showSuggestions && department && (
                          <div className="absolute z-20 left-0 right-0 mt-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-lg max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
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
                                  className="w-full text-left px-3.5 py-2.5 hover:bg-teal-50 dark:hover:bg-teal-950/60 transition flex items-center justify-between gap-2 cursor-pointer"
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
                                  <span className="text-xs font-mono text-slate-500 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md shrink-0">
                                    {student.id}
                                  </span>
                                </button>
                              ))
                            ) : (
                              <div className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                                এই ডিপার্টমেন্টে &ldquo;{nameQuery}&rdquo; নামে
                                কাউকে পাওয়া যায়নি। বানান একটু বদলে দেখুন।
                              </div>
                            )}
                          </div>
                        )}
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
            className="grid grid-cols-[28px_1fr] sm:grid-cols-[46px_1fr] gap-2 sm:gap-4 scroll-mt-32"
          >
            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={() => scrollToSection(1)}
                title="সেকশন ২: ক্যারিয়ার"
                className={`w-7 h-7 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-xs sm:text-sm font-bold border-2 transition-all shrink-0 cursor-pointer ${
                  stepperItems[1].done
                    ? "bg-emerald-600 border-emerald-600 text-white shadow-sm"
                    : activeSection === 2
                    ? "bg-white dark:bg-slate-900 border-teal-700 dark:border-teal-500 text-teal-800 dark:text-teal-300 ring-4 ring-teal-100 dark:ring-teal-900/40"
                    : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400"
                }`}
              >
                {stepperItems[1].done ? (
                  <Check className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.75]" />
                ) : (
                  toBanglaDigits(2)
                )}
              </button>
              <div
                className={`w-[3px] flex-1 my-1.5 rounded-full transition-colors ${
                  stepperItems[1].done
                    ? "bg-emerald-500"
                    : "bg-slate-200 dark:bg-slate-800"
                }`}
              />
            </div>

            <div className="pb-5 sm:pb-6 min-w-0">
              <div
                className={`bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border p-4 sm:p-6 shadow-xs transition ${
                  activeSection === 2
                    ? "border-teal-300 dark:border-teal-700 ring-1 ring-teal-100 dark:ring-teal-900/40"
                    : "border-slate-200 dark:border-slate-800"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
                      <Briefcase className="w-5 h-5" />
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
                  {s2Complete && (
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950 px-2.5 py-1 rounded-full shrink-0">
                      সম্পন্ন
                    </span>
                  )}
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
                        বর্তমান কোম্পানি / প্রতিষ্ঠান{" "}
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
                        placeholder="যেমন: DBL Group / Square Textiles"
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
                        বর্তমান পদবী (Position){" "}
                        <span className="text-rose-500">*</span>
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
                        placeholder="যেমন: Asst. Production Officer"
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
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        আগের কোম্পানি (যদি থাকে)
                      </label>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                        অপশনাল
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-2.5">
                      সবাইকে দিতে হবে না — আপনি শুধু এক কোম্পানিতেই থাকলে এটি
                      খালি রাখুন।
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                      <div className="mt-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <span className="text-xs text-slate-700 dark:text-slate-300">
                          আপনার কি আরো কোথাও কাজ করার অভিজ্ঞতা আছে?
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowPrevModal(true)}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-teal-300 dark:border-teal-700 text-teal-800 dark:text-teal-300 text-xs font-semibold hover:bg-teal-50 dark:hover:bg-teal-950 transition shrink-0 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          আরও অভিজ্ঞতা যোগ করুন
                        </button>
                      </div>
                    )}

                    {extraPrevCompanies.length > 0 && (
                      <div className="mt-2.5 space-y-2">
                        {extraPrevCompanies.map((item, idx) => (
                          <div
                            key={`${item.company}-${idx}`}
                            className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-teal-50/50 dark:bg-teal-950/50 border border-teal-100 dark:border-teal-900 text-xs sm:text-sm"
                          >
                            <div className="min-w-0">
                              <span className="font-semibold text-slate-800 dark:text-slate-100">
                                {item.company}
                              </span>
                              {item.position && (
                                <span className="text-slate-600 dark:text-slate-300">
                                  {" "}
                                  — {item.position}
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
                              className="text-slate-400 hover:text-rose-500 p-1 shrink-0 cursor-pointer"
                              title="মুছে ফেলুন"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* LinkedIn */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-sm font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        <span className="w-4 h-4 rounded-xs bg-[#0A66C2] text-white text-[10px] font-bold inline-flex items-center justify-center leading-none">
                          in
                        </span>
                        LinkedIn নাম বা প্রোফাইল লিংক
                      </label>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                        অপশনাল
                      </span>
                    </div>
                    <input
                      type="text"
                      value={linkedin}
                      onChange={(e) => setLinkedin(e.target.value)}
                      placeholder="শুধু আপনার LinkedIn নাম লিখলেই হবে"
                      className={inputClass}
                    />
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      ফর্ম থেকে বের হয়ে লিংক কপি করার ঝামেলা থাকলে শুধু নাম
                      লিখে দিলেই জুনিয়ররা খুঁজে নিতে পারবে।
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 3: GUIDELINE & FACTORY REVIEW */}
          <div
            ref={sectionRefs[2]}
            onFocus={() => setActiveSection(3)}
            className="grid grid-cols-[28px_1fr] sm:grid-cols-[46px_1fr] gap-2 sm:gap-4 scroll-mt-32"
          >
            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={() => scrollToSection(2)}
                title="সেকশন ৩: গাইডলাইন ও রিভিউ"
                className={`w-7 h-7 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-xs sm:text-sm font-bold border-2 transition-all shrink-0 cursor-pointer ${
                  stepperItems[2].done
                    ? "bg-emerald-600 border-emerald-600 text-white shadow-sm"
                    : activeSection === 3
                    ? "bg-white dark:bg-slate-900 border-teal-700 dark:border-teal-500 text-teal-800 dark:text-teal-300 ring-4 ring-teal-100 dark:ring-teal-900/40"
                    : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400"
                }`}
              >
                {stepperItems[2].done ? (
                  <Check className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.75]" />
                ) : (
                  toBanglaDigits(3)
                )}
              </button>
              <div
                className={`w-[3px] flex-1 my-1.5 rounded-full transition-colors ${
                  stepperItems[2].done
                    ? "bg-emerald-500"
                    : "bg-slate-200 dark:bg-slate-800"
                }`}
              />
            </div>

            <div className="pb-5 sm:pb-6 min-w-0">
              <div
                className={`bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border p-4 sm:p-6 shadow-xs transition ${
                  activeSection === 3
                    ? "border-teal-300 dark:border-teal-700 ring-1 ring-teal-100 dark:ring-teal-900/40"
                    : "border-slate-200 dark:border-slate-800"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
                      <HeartHandshake className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                        ৩. জুনিয়রদের জন্য গাইডলাইন ও রিভিউ
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        পুরো সেকশনটাই অপশনাল — চাইলে লিখতে পারেন, অথবা পরের
                        ধাপে যেতে পারেন
                      </p>
                    </div>
                  </div>
                  {s3Complete && (
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950 px-2.5 py-1 rounded-full shrink-0">
                      সম্পন্ন
                    </span>
                  )}
                </div>

                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        জুনিয়রদের জন্য গাইডলাইন / পরামর্শ
                      </label>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                        অপশনাল
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      value={guideline}
                      onChange={(e) => setGuideline(e.target.value)}
                      placeholder="ইন্টারভিউ, স্কিল ডেভেলপমেন্ট বা ইন্ডাস্ট্রি লাইফ নিয়ে জুনিয়রদের জন্য ছোট্ট কোনো পরামর্শ..."
                      className={inputClass}
                    />
                  </div>

                  {/* Factory Review */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        <Building2 className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                        ফ্যাক্টরি সম্পর্কে রিভিউ (২-৩ লাইন)
                      </span>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                        অপশনাল
                      </span>
                    </div>

                    {factoryReview ? (
                      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <div>
                            <span className="text-[11px] font-semibold uppercase tracking-wide text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950 px-2 py-0.5 rounded-md">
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
                          <div className="flex items-center gap-2">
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
                        className="w-full rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 hover:bg-teal-50/40 dark:hover:bg-teal-950/40 hover:border-teal-400 dark:hover:border-teal-600 transition p-4 text-left flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <MessageSquareQuote className="w-5 h-5 text-teal-700 dark:text-teal-400 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                              ফ্যাক্টরির পরিবেশ নিয়ে ২-৩ লাইনের রিভিউ দিন
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              ক্লিক করলে বর্তমান, পূর্বের বা অন্য যেকোনো
                              ফ্যাক্টরি বেছে নেওয়ার পপআপ আসবে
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
                        className="text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-teal-800 dark:hover:text-teal-300 inline-flex items-center gap-1 cursor-pointer"
                      >
                        আপাতত স্কিপ করে শেষ ধাপে যান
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
            className="grid grid-cols-[28px_1fr] sm:grid-cols-[46px_1fr] gap-2 sm:gap-4 scroll-mt-32"
          >
            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={() => scrollToSection(3)}
                title="সেকশন ৪: যোগাযোগ ও সাবমিট"
                className={`w-7 h-7 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-xs sm:text-sm font-bold border-2 transition-all shrink-0 cursor-pointer ${
                  stepperItems[3].done
                    ? "bg-emerald-600 border-emerald-600 text-white shadow-sm"
                    : activeSection === 4
                    ? "bg-white dark:bg-slate-900 border-teal-700 dark:border-teal-500 text-teal-800 dark:text-teal-300 ring-4 ring-teal-100 dark:ring-teal-900/40"
                    : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400"
                }`}
              >
                {stepperItems[3].done ? (
                  <Check className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.75]" />
                ) : (
                  toBanglaDigits(4)
                )}
              </button>
            </div>

            <div className="min-w-0">
              <div
                className={`bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border p-4 sm:p-6 shadow-xs transition ${
                  activeSection === 4
                    ? "border-teal-300 dark:border-teal-700 ring-1 ring-teal-100 dark:ring-teal-900/40"
                    : "border-slate-200 dark:border-slate-800"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
                      <Phone className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                        ৪. যোগাযোগ ও সাবমিট
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        শেষ ধাপ — এরপরই সাবমিট হয়ে যাবে
                      </p>
                    </div>
                  </div>
                  {s4Complete && (
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950 px-2.5 py-1 rounded-full shrink-0">
                      সম্পন্ন
                    </span>
                  )}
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
                      pattern="[0-9+]*"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (e.target.value.replace(/[^\d]/g, "").length >= 8) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            phone: undefined,
                          }));
                        }
                      }}
                      placeholder="01XXXXXXXXX"
                      className={getFieldClass(fieldErrors.phone)}
                    />
                    {fieldErrors.phone && (
                      <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        {fieldErrors.phone}
                      </p>
                    )}
                    <p className="mt-1.5 text-xs text-teal-800 dark:text-teal-200 bg-teal-50/70 dark:bg-teal-950/60 border border-teal-100 dark:border-teal-900 px-3 py-1.5 rounded-lg inline-flex items-start sm:items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 sm:mt-0" />
                      <span>
                        আপনার ফোন নম্বর সবাইকে দেখানো হবে না — শুধুমাত্র RTEC
                        ক্যাম্পাসের জুনিয়ররাই দেখতে পারবে।
                      </span>
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-sm font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        <Droplets className="w-4 h-4 text-rose-500" />
                        রক্তের গ্রুপ (Blood Group)
                      </label>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                        অপশনাল
                      </span>
                    </div>
                    <select
                      value={bloodGroup}
                      onChange={(e) => setBloodGroup(e.target.value)}
                      className={inputClass}
                    >
                      {BLOOD_GROUPS.map((bg) => (
                        <option key={bg} value={bg}>
                          {bg === "N/A" ? "N/A (জানা নেই / দিতে চাই না)" : bg}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    <strong className="text-slate-800 dark:text-slate-100">
                      তথ্য প্রদর্শনের নিয়ম:
                    </strong>{" "}
                    সাবমিট করার পর যেকোনো সময় আপনি আপনার তথ্য এডিট করতে
                    পারবেন। বাইরের ভিজিটররা শুধু{" "}
                    <span className="font-medium text-slate-800 dark:text-slate-100">
                      নাম, ডিপার্টমেন্ট ও বর্তমান কোম্পানি
                    </span>{" "}
                    দেখবে; বাকি সব তথ্য কেবল RTEC জুনিয়রদের জন্য সংরক্ষিত থাকবে।
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 px-6 rounded-2xl bg-teal-700 hover:bg-teal-800 disabled:bg-teal-400 text-white font-bold text-base shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {submitting
                      ? "সংরক্ষণ করা হচ্ছে..."
                      : mode === "edit"
                      ? "পরিবর্তনগুলো সেভ করুন"
                      : "তথ্য সাবমিট করুন"}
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
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                আগের আরেকটি কোম্পানি যোগ করুন
              </h3>
              <button
                type="button"
                onClick={() => setShowPrevModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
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
                  পদবী (Position)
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
                  সময়কাল (অপশনাল)
                </label>
                <input
                  type="text"
                  value={modalPrevDuration}
                  onChange={(e) => setModalPrevDuration(e.target.value)}
                  placeholder="যেমন: ২০২২ - ২০২৪"
                  className={inputClass}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button
                type="button"
                onClick={() => setShowPrevModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={handleAddExtraPrevCompany}
                disabled={!modalPrevCompany.trim()}
                className="px-4 py-2 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 disabled:bg-slate-300 dark:disabled:bg-slate-700 cursor-pointer"
              >
                যোগ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Factory Review */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                ফ্যাক্টরি সম্পর্কে আপনার রিভিউ
              </h3>
              <button
                type="button"
                onClick={() => setShowReviewModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  কোন ফ্যাক্টরি সম্পর্কে রিভিউ দিচ্ছেন?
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
                      className={`px-2 sm:px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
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
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm">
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
                    কোম্পানি / ফ্যাক্টরির নাম{" "}
                    <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={reviewCompanyName}
                    onChange={(e) => setReviewCompanyName(e.target.value)}
                    placeholder="ফ্যাক্টরির নাম লিখুন..."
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
                  placeholder="নতুন ফ্রেশার বা জুনিয়রদের জন্য এই ফ্যাক্টরি কেমন..."
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <button
                type="button"
                onClick={() => setShowReviewModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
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
                className="px-4 py-2 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 disabled:bg-slate-300 dark:disabled:bg-slate-700 cursor-pointer"
              >
                রিভিউ সেভ করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
