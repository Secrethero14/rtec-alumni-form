import { NextRequest, NextResponse } from "next/server";
import {
  createSubmission,
  getStorageMode,
  groupDuplicates,
  listSubmissions,
  StorageNotConfiguredError,
} from "@/lib/store";
import { isSheetSyncEnabled, syncToGoogleSheet } from "@/lib/sheet-sync";
import type { SubmissionInput } from "@/types/alumni";

function getAdminPasscode(): string {
  return process.env.ADMIN_PASSCODE?.trim() || "RTEC@2026";
}

export async function GET(req: NextRequest) {
  try {
    const passcode = req.headers.get("x-admin-passcode")?.trim() || "";
    if (!passcode || passcode !== getAdminPasscode()) {
      return NextResponse.json(
        { error: "অনুমতি নেই। সঠিক অ্যাডমিন পাসওয়ার্ড দিন।" },
        { status: 401 }
      );
    }

    const records = await listSubmissions();
    return NextResponse.json({
      mode: "admin",
      storageMode: getStorageMode(),
      sheetSyncEnabled: isSheetSyncEnabled(),
      records,
      duplicates: groupDuplicates(records),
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

    if (!/^01\d{9}$/.test(body.phone.trim())) {
      return NextResponse.json(
        {
          error:
            "সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (অবশ্যই 01 দিয়ে শুরু)।",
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
