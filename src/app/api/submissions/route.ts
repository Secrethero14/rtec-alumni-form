import { NextRequest, NextResponse } from "next/server";
import {
  createSubmission,
  getStorageMode,
  groupDuplicates,
  listSubmissions,
} from "@/lib/store";
import { isSheetSyncEnabled, syncToGoogleSheet } from "@/lib/sheet-sync";
import type {
  JuniorAlumniRecord,
  PublicAlumniRecord,
  SubmissionInput,
} from "@/types/alumni";

function getJuniorPasscode(): string {
  return process.env.JUNIOR_PASSCODE?.trim() || "RTEC2026";
}

function getAdminPasscode(): string {
  return process.env.ADMIN_PASSCODE?.trim() || "ADMIN2026";
}

function toPublicRecord(r: JuniorAlumniRecord | ReturnType<typeof Object>): PublicAlumniRecord {
  const rec = r as JuniorAlumniRecord;
  return {
    id: rec.id,
    batchId: rec.batchId,
    department: rec.department,
    name: rec.name,
    currentCompany: rec.currentCompany,
    currentPosition: rec.currentPosition,
    updatedAt: rec.updatedAt,
  };
}

export async function GET(req: NextRequest) {
  try {
    const mode = req.nextUrl.searchParams.get("mode") || "public";
    const records = await listSubmissions();

    if (mode === "admin") {
      const passcode = req.headers.get("x-admin-passcode")?.trim() || "";
      if (passcode !== getAdminPasscode()) {
        return NextResponse.json(
          { error: "অ্যাডমিন পাসকোড সঠিক নয়।" },
          { status: 401 }
        );
      }
      return NextResponse.json({
        mode: "admin",
        storageMode: getStorageMode(),
        sheetSyncEnabled: isSheetSyncEnabled(),
        records,
        duplicates: groupDuplicates(records),
      });
    }

    if (mode === "junior") {
      const passcode = req.headers.get("x-junior-passcode")?.trim() || "";
      if (passcode !== getJuniorPasscode()) {
        return NextResponse.json(
          { error: "জুনিয়র এক্সেস কোড সঠিক নয়।" },
          { status: 401 }
        );
      }
      const juniorRecords: JuniorAlumniRecord[] = records.map(
        ({ editToken: _secret, createdAt: _createdAt, ...rest }) => rest
      );
      return NextResponse.json({
        mode: "junior",
        records: juniorRecords,
      });
    }

    return NextResponse.json({
      mode: "public",
      records: records.map(toPublicRecord),
    });
  } catch (err) {
    console.error("GET /api/submissions error:", err);
    return NextResponse.json(
      { error: "ডাটা লোড করতে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as SubmissionInput;

    if (
      !body.batchId?.trim() ||
      !body.department?.trim() ||
      !body.name?.trim() ||
      !body.studentId?.trim() ||
      !body.currentCompany?.trim() ||
      !body.currentPosition?.trim() ||
      !body.phone?.trim()
    ) {
      return NextResponse.json(
        {
          error:
            "অনুগ্রহ করে ডিপার্টমেন্ট, নাম, বর্তমান কোম্পানি, পদবী এবং ফোন নম্বর পূরণ করুন।",
        },
        { status: 400 }
      );
    }

    const { record, hasDuplicate } = await createSubmission(body);
    await syncToGoogleSheet("create", record);
    return NextResponse.json(
      {
        id: record.id,
        editToken: record.editToken,
        hasDuplicate,
        record: {
          id: record.id,
          batchId: record.batchId,
          department: record.department,
          name: record.name,
          studentId: record.studentId,
          currentCompany: record.currentCompany,
          currentPosition: record.currentPosition,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/submissions error:", err);
    return NextResponse.json(
      { error: "ফর্ম সাবমিট করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।" },
      { status: 500 }
    );
  }
}
