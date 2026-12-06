/**
 * Google Apps Script for Live Multi-Tab Google Sheet Sync
 * Automatically maintains 4 tabs:
 *  - All Submissions
 *  - Batch 1 (2018-19)
 *  - Batch 2 (2019-20)
 *  - Batch 3 (2020-21)
 *
 * Setup:
 * 1. Open Google Sheet -> Extensions -> Apps Script.
 * 2. Paste this code and Save.
 * 3. Deploy -> New deployment -> Web app (Execute as: Me, Who has access: Anyone).
 * 4. Add Web App URL to Vercel Environment Variables as GOOGLE_SHEET_WEBHOOK_URL.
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

function getOrCreateSheet(ss, tabName) {
  let sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function getBatchTabName(batchText) {
  const low = String(batchText || "").toLowerCase();
  if (low.includes("1st") || low === "1") return "Batch 1 (2018-19)";
  if (low.includes("2nd") || low === "2") return "Batch 2 (2019-20)";
  if (low.includes("3rd") || low === "3") return "Batch 3 (2020-21)";
  return "Other Batches";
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

function upsertInSheet(sheet, id, rowValues) {
  const existingRow = findRowById(sheet, id);
  if (existingRow > 0) {
    sheet.getRange(existingRow, 1, 1, HEADERS.length).setValues([rowValues]);
  } else {
    sheet.appendRow(rowValues);
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const data = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const allSheet = getOrCreateSheet(ss, "All Submissions");

    if (data.action === "delete" && data.id) {
      const sheets = ss.getSheets();
      for (const sh of sheets) {
        const rowIdx = findRowById(sh, data.id);
        if (rowIdx > 0) sh.deleteRow(rowIdx);
      }
      return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(
        ContentService.MimeType.JSON
      );
    }

    if (data.record) {
      const rowValues = recordToRow(data.record);
      const batchTab = getBatchTabName(data.record.batch);
      const batchSheet = getOrCreateSheet(ss, batchTab);
      upsertInSheet(allSheet, data.record.id, rowValues);
      upsertInSheet(batchSheet, data.record.id, rowValues);
    }

    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(
      ContentService.MimeType.JSON
    );
  } finally {
    lock.releaseLock();
  }
}
