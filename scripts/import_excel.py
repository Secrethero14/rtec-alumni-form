"""
Convert 3 batch Excel (.xlsx) files into src/data/batches.json.
Usage:
  python scripts/import_excel.py --batch1 path/to/batch1.xlsx --batch2 path/to/batch2.xlsx --batch3 path/to/batch3.xlsx
"""
import argparse
import json
import os
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path


def read_xlsx_without_deps(xlsx_path: str) -> list[dict[str, str]]:
    """Minimal .xlsx reader using only Python stdlib so no extra pip package is required."""
    ns = {"main": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    with zipfile.ZipFile(xlsx_path, "r") as zf:
        shared_strings: list[str] = []
        if "xl/sharedStrings.xml" in zf.namelist():
            root = ET.fromstring(zf.read("xl/sharedStrings.xml"))
            for si in root.findall("main:si", ns):
                text_parts = [t.text or "" for t in si.iter(f"{{{ns['main']}}}t")]
                shared_strings.append("".join(text_parts))

        sheet_files = sorted(
            name for name in zf.namelist()
            if name.startswith("xl/worksheets/sheet") and name.endswith(".xml")
        )
        if not sheet_files:
            raise ValueError(f"No worksheet found in {xlsx_path}")

        sheet_root = ET.fromstring(zf.read(sheet_files[0]))
        rows: list[list[str]] = []
        for row_el in sheet_root.findall(".//main:sheetData/main:row", ns):
            row_vals: dict[int, str] = {}
            max_col = 0
            for c_el in row_el.findall("main:c", ns):
                ref = c_el.attrib.get("r", "")
                col_letters = "".join(ch for ch in ref if ch.isalpha())
                col_idx = 0
                for ch in col_letters:
                    col_idx = col_idx * 26 + (ord(ch.upper()) - ord("A") + 1)
                col_idx = max(0, col_idx - 1)
                max_col = max(max_col, col_idx)

                cell_type = c_el.attrib.get("t", "")
                v_el = c_el.find("main:v", ns)
                is_el = c_el.find("main:is", ns)
                val = ""
                if cell_type == "s" and v_el is not None and v_el.text is not None:
                    val = shared_strings[int(v_el.text)]
                elif cell_type == "inlineStr" and is_el is not None:
                    val = "".join(t.text or "" for t in is_el.iter(f"{{{ns['main']}}}t"))
                elif v_el is not None and v_el.text is not None:
                    val = v_el.text
                row_vals[col_idx] = val.strip()
            if row_vals:
                rows.append([row_vals.get(i, "") for i in range(max_col + 1)])

    if not rows:
        return []

    headers = [h.strip() for h in rows[0]]
    records: list[dict[str, str]] = []
    for raw_row in rows[1:]:
        if not any(cell.strip() for cell in raw_row):
            continue
        item = {}
        for i, h in enumerate(headers):
            if h:
                item[h] = raw_row[i].strip() if i < len(raw_row) else ""
        records.append(item)
    return records


def pick_col(row: dict[str, str], candidates: list[str]) -> str:
    lowered = {k.lower().strip(): v for k, v in row.items()}
    for cand in candidates:
        for key, val in lowered.items():
            if cand in key and val:
                return val.strip()
    return ""


def parse_batch_file(path: str, batch_id: str, label: str, short_label: str) -> dict:
    try:
        import openpyxl  # type: ignore
        wb = openpyxl.load_workbook(path, data_only=True)
        ws = wb.active
        raw_rows = list(ws.iter_rows(values_only=True))
        headers = [str(h or "").strip() for h in raw_rows[0]]
        rows = []
        for r in raw_rows[1:]:
            if not any(v is not None and str(v).strip() for v in r):
                continue
            rows.append({headers[i]: str(r[i]).strip() if i < len(r) and r[i] is not None else "" for i in range(len(headers)) if headers[i]})
    except ImportError:
        rows = read_xlsx_without_deps(path)

    students = []
    departments_seen: list[str] = []
    for idx, row in enumerate(rows, start=1):
        name = pick_col(row, ["name", "student name", "নাম"])
        dept = pick_col(row, ["department", "dept", "ডিপার্টমেন্ট"])
        sid = pick_col(row, ["student id", "id", "আইডি"])
        roll = pick_col(row, ["roll", "রোল"])
        if not sid and roll:
            sid = roll
        if not sid:
            sid = f"B{batch_id}-{idx:03d}"
        if not name or not dept:
            continue
        if dept not in departments_seen:
            departments_seen.append(dept)
        entry = {"id": sid, "name": name, "department": dept}
        if roll:
            entry["roll"] = roll
        students.append(entry)

    return {
        "batchId": batch_id,
        "label": label,
        "shortLabel": short_label,
        "departments": sorted(departments_seen),
        "students": students,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--batch1", required=True)
    parser.add_argument("--batch2", required=True)
    parser.add_argument("--batch3", required=True)
    parser.add_argument("--out", default=str(Path(__file__).resolve().parent.parent / "src" / "data" / "batches.json"))
    args = parser.parse_args()

    payload = {
        "isDemoData": False,
        "batches": [
            parse_batch_file(args.batch1, "1", "১ম ব্যাচ (Batch 01)", "ব্যাচ ০১"),
            parse_batch_file(args.batch2, "2", "২য় ব্যাচ (Batch 02)", "ব্যাচ ০২"),
            parse_batch_file(args.batch3, "3", "৩য় ব্যাচ (Batch 03)", "ব্যাচ ০৩"),
        ],
    }

    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    with open(args.out, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)

    for b in payload["batches"]:
        print(f"Batch {b['batchId']}: {len(b['students'])} students across {len(b['departments'])} departments")


if __name__ == "__main__":
    main()
