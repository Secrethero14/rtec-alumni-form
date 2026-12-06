/**
 * Google Apps Script for Live Google Sheet Sync
 *
 * Setup:
 * 1. Create a new Google Sheet.
 * 2. Go to Extensions -> Apps Script.
 * 3. Paste this entire code and Save.
 * 4. Click Deploy -> New deployment -> Web app:
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Copy the Web App URL and set it as GOOGLE_SHEET_WEBHOOK_URL in .env.local / Vercel.
 */

const HEADERS = [
  "Submission_ID",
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
  "Updated_At",
];

function ensureHeaders(sheet) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
  }
}

function recordToRow(r) {
  return [
    r.id || "",
    r.deptSl || "",
    r.studentId || "",
    r.name || "",
    r.department || "",
    r.departmentBn || "",
    r.batch || "",
    r.session || "",
    r.currentPosition || "",
    r.currentCompany || "",
    r.previousCompanies || "",
    r.linkedin || "",
    r.bloodGroup || "",
    r.phone || "",
    r.guidelineForJuniors || "",
    r.factoryReviewTarget || "",
    r.factoryReviewCompany || "",
    r.factoryReview || "",
    r.createdAt || "",
    r.updatedAt || "",
  ];
}

function findRowById(sheet, id) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(id)) {
      return i + 2;
    }
  }
  return -1;
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const data = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheets()[0];
    ensureHeaders(sheet);

    if (data.action === "delete" && data.id) {
      const rowIdx = findRowById(sheet, data.id);
      if (rowIdx > 0) sheet.deleteRow(rowIdx);
      return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(
        ContentService.MimeType.JSON
      );
    }

    if (data.record) {
      const rowValues = recordToRow(data.record);
      const existingRow = findRowById(sheet, data.record.id);
      if (existingRow > 0) {
        sheet.getRange(existingRow, 1, 1, HEADERS.length).setValues([rowValues]);
      } else {
        sheet.appendRow(rowValues);
      }
    }

    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(
      ContentService.MimeType.JSON
    );
  } finally {
    lock.releaseLock();
  }
}
