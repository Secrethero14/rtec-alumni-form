import { NextRequest, NextResponse } from "next/server";
import {
  createSubmission,
  getStorageMode,
  groupDuplicates,
  listSubmissions,
  StorageNotConfiguredError,
} from "@/lib/store";
import { isSheetSyncEnabled, syncToGoogleSheet } from "@/lib/sheet-sync";
import type {
  PublicAlumniRecord,
  SubmissionInput,
  SubmissionRecord,
} from "@/types/alumni";

function toPublicRecord(r: SubmissionRecord): PublicAlumniRecord {
  return {
    id: r.id,
    batchId: r.batchId,
    department: r.department,
    name: r.name,
    currentCompany: r.currentCompany,
    currentPosition: r.currentPosition,
    updatedAt: r.updatedAt,
  };
}

export async function GET(req: NextRequest) {
  try {
    const mode = req.nextUrl.searchParams.get("mode") || "public";
    const records = await listSubmissions();

    if (mode === "admin") {
      return NextResponse.json({
        mode: "admin",
        storageMode: getStorageMode(),
        sheetSyncEnabled: isSheetSyncEnabled(),
        records,
        duplicates: groupDuplicates(records),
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
    if (err instanceof StorageNotConfiguredError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "ফর্ম সাবমিট করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।" },
      { status: 500 }
    );
  }
}
