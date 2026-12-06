import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW_CSV = ROOT / "scripts" / "raw_batches_input.csv"
OUT_JSON = ROOT / "src" / "data" / "batches.json"

DEPT_BN_MAP = {
    "Yarn Engineering": "ইয়ার্ন ইঞ্জিনিয়ারিং",
    "Fabric Engineering": "ফ্যাব্রিক ইঞ্জিনিয়ারিং",
    "Wet Process Engineering": "ওয়েট প্রসেস ইঞ্জিনিয়ারিং",
    "Apparel Engineering": "অ্যাপারেল ইঞ্জিনিয়ারিং",
}

BATCH_META = {
    "1": {
        "label": "১ম ব্যাচ (২০১৮-১৯)",
        "shortLabel": "১ম ব্যাচ (2018-19)",
        "session": "2018-2019",
    },
    "2": {
        "label": "২য় ব্যাচ (২০১৯-২০)",
        "shortLabel": "২য় ব্যাচ (2019-20)",
        "session": "2019-2020",
    },
    "3": {
        "label": "৩য় ব্যাচ (২০২০-২১)",
        "shortLabel": "৩য় ব্যাচ (2020-21)",
        "session": "2020-2021",
    },
}


def detect_batch_id(batch_text: str) -> str:
    low = batch_text.lower()
    if "1st" in low:
        return "1"
    if "2nd" in low:
        return "2"
    if "3rd" in low:
        return "3"
    raise ValueError(f"Unknown batch value: {batch_text}")


def main():
    buckets: dict[str, list[dict]] = {"1": [], "2": [], "3": []}
    depts_by_batch: dict[str, list[str]] = {"1": [], "2": [], "3": []}

    current_headers: list[str] = []
    with open(RAW_CSV, "r", encoding="utf-8") as f:
        reader = csv.reader(f)
        for row in reader:
            if not row or not any(c.strip() for c in row):
                continue
            if "Student_Name" in row and "Department" in row:
                current_headers = [h.strip() for h in row]
                continue
            if not current_headers:
                continue

            rec = {
                current_headers[i]: (row[i].strip() if i < len(row) else "")
                for i in range(len(current_headers))
            }
            name = rec.get("Student_Name", "")
            dept = rec.get("Department", "")
            batch_id = detect_batch_id(rec.get("Batch", ""))
            sid = (
                rec.get("Student_ID")
                or rec.get("Exam_Roll_RegNo")
                or rec.get("ID")
                or ""
            )
            dept_sl = rec.get("Dept_SL", "")
            dept_bn = rec.get("Department_BN") or DEPT_BN_MAP.get(dept, "")
            remarks = rec.get("Remarks", "")

            if dept and dept not in depts_by_batch[batch_id]:
                depts_by_batch[batch_id].append(dept)

            entry = {
                "id": sid,
                "roll": dept_sl,
                "name": name,
                "department": dept,
                "departmentBn": dept_bn,
                "session": rec.get("Session") or BATCH_META[batch_id]["session"],
            }
            if remarks:
                entry["remarks"] = remarks

            buckets[batch_id].append(entry)

    payload = {
        "isDemoData": False,
        "batches": [
            {
                "batchId": bid,
                "label": BATCH_META[bid]["label"],
                "shortLabel": BATCH_META[bid]["shortLabel"],
                "session": BATCH_META[bid]["session"],
                "departments": depts_by_batch[bid],
                "students": buckets[bid],
            }
            for bid in ("1", "2", "3")
        ],
    }

    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)

    total = 0
    for b in payload["batches"]:
        c = len(b["students"])
        total += c
        print(f"Batch {b['batchId']} ({b['label']}): {c} students, depts={b['departments']}")
    print(f"Total imported: {total}")


if __name__ == "__main__":
    main()
