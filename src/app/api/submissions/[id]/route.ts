import { NextRequest, NextResponse } from "next/server";
import {
  deleteSubmission,
  getSubmissionById,
  updateSubmission,
} from "@/lib/store";
import { syncToGoogleSheet } from "@/lib/sheet-sync";
import type { SubmissionInput } from "@/types/alumni";

function getAdminPasscode(): string {
  return process.env.ADMIN_PASSCODE?.trim() || "RTEC@2026";
}

function isAuthorized(
  req: NextRequest,
  recordEditToken: string,
  bodyToken?: string
): boolean {
  const adminPass = req.headers.get("x-admin-passcode")?.trim() || "";
  if (adminPass && adminPass === getAdminPasscode()) {
    return true;
  }
  const queryToken = req.nextUrl.searchParams.get("token")?.trim() || "";
  const headerToken = req.headers.get("x-edit-token")?.trim() || "";
  const token = bodyToken?.trim() || queryToken || headerToken;
  return Boolean(token && token === recordEditToken);
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const record = await getSubmissionById(id);
    if (!record) {
      return NextResponse.json(
        { error: "এই এন্ট্রিটি খুঁজে পাওয়া যায়নি।" },
        { status: 404 }
      );
    }

    if (!isAuthorized(req, record.editToken)) {
      return NextResponse.json(
        { error: "তথ্য দেখার বা এডিট করার অনুমতি নেই।" },
        { status: 403 }
      );
    }

    const isAdmin =
      (req.headers.get("x-admin-passcode")?.trim() || "") === getAdminPasscode();
    if (!isAdmin) {
      const { editHistory: _hiddenHistory, ...safeRecord } = record;
      return NextResponse.json({ record: safeRecord });
    }

    return NextResponse.json({ record });
  } catch (err) {
    console.error("GET /api/submissions/[id] error:", err);
    return NextResponse.json(
      { error: "তথ্য লোড করতে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const record = await getSubmissionById(id);
    if (!record) {
      return NextResponse.json(
        { error: "এই এন্ট্রিটি খুঁজে পাওয়া যায়নি।" },
        { status: 404 }
      );
    }

    const body = (await req.json()) as Partial<SubmissionInput> & {
      editToken?: string;
    };

    if (!isAuthorized(req, record.editToken, body.editToken)) {
      return NextResponse.json(
        { error: "এডিট করার বৈধ লিংক বা অনুমতি নেই।" },
        { status: 403 }
      );
    }

    const updated = await updateSubmission(id, body);
    if (updated) {
      await syncToGoogleSheet("update", updated);
    }
    const isAdmin =
      (req.headers.get("x-admin-passcode")?.trim() || "") === getAdminPasscode();
    if (updated && !isAdmin) {
      const { editHistory: _hiddenHistory, ...safeUpdated } = updated;
      return NextResponse.json({ record: safeUpdated });
    }
    return NextResponse.json({ record: updated });
  } catch (err) {
    console.error("PATCH /api/submissions/[id] error:", err);
    return NextResponse.json(
      { error: "তথ্য আপডেট করতে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const record = await getSubmissionById(id);
    if (!record) {
      return NextResponse.json(
        { error: "এন্ট্রিটি পাওয়া যায়নি।" },
        { status: 404 }
      );
    }

    if (!isAuthorized(req, record.editToken)) {
      return NextResponse.json(
        { error: "ডিলিট করার অনুমতি নেই।" },
        { status: 403 }
      );
    }

    await deleteSubmission(id);
    await syncToGoogleSheet("delete", { id });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("DELETE /api/submissions/[id] error:", err);
    return NextResponse.json(
      { error: "ডিলিট করতে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}
