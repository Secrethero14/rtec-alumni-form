import type { SubmissionRecord } from "@/types/alumni";

export function isSheetSyncEnabled(): boolean {
  return Boolean(process.env.GOOGLE_SHEET_WEBHOOK_URL?.trim());
}

export async function syncToGoogleSheet(
  action: "create" | "update" | "delete",
  payload: SubmissionRecord | { id: string }
): Promise<void> {
  const url = process.env.GOOGLE_SHEET_WEBHOOK_URL?.trim();
  if (!url) return;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    const body =
      action === "delete"
        ? { action, id: payload.id }
        : {
            action,
            record: {
              id: (payload as SubmissionRecord).id,
              deptSl: (payload as SubmissionRecord).roll || "",
              studentId: (payload as SubmissionRecord).studentId,
              name: (payload as SubmissionRecord).name,
              department: (payload as SubmissionRecord).department,
              departmentBn: (payload as SubmissionRecord).departmentBn || "",
              batch:
                (payload as SubmissionRecord).batchId === "1"
                  ? "1st Batch (2018-19)"
                  : (payload as SubmissionRecord).batchId === "2"
                  ? "2nd Batch (2019-20)"
                  : (payload as SubmissionRecord).batchId === "3"
                  ? "3rd Batch (2020-21)"
                  : (payload as SubmissionRecord).batchId,
              session: (payload as SubmissionRecord).session || "",
              currentPosition: (payload as SubmissionRecord).currentPosition,
              currentCompany: (payload as SubmissionRecord).currentCompany,
              previousCompanies: (payload as SubmissionRecord).previousCompanies
                .map((p) =>
                  `${p.company}${p.position ? ` (${p.position})` : ""}`
                )
                .join("; "),
              linkedin: (payload as SubmissionRecord).linkedin || "",
              bloodGroup: (payload as SubmissionRecord).bloodGroup,
              phone: (payload as SubmissionRecord).phone,
              guidelineForJuniors:
                (payload as SubmissionRecord).guidelineForJuniors || "",
              factoryReviewTarget:
                (payload as SubmissionRecord).factoryReview?.targetType || "",
              factoryReviewCompany:
                (payload as SubmissionRecord).factoryReview?.companyName || "",
              factoryReview:
                (payload as SubmissionRecord).factoryReview?.review || "",
              createdAt: (payload as SubmissionRecord).createdAt,
              updatedAt: (payload as SubmissionRecord).updatedAt,
            },
          };

    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    clearTimeout(timer);
  } catch (err) {
    console.error("Google Sheet webhook sync failed (non-fatal):", err);
  }
}
