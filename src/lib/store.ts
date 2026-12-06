import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import type { Firestore, QueryDocumentSnapshot } from "firebase-admin/firestore";
import type {
  DuplicateGroup,
  EditHistoryEntry,
  SubmissionInput,
  SubmissionRecord,
} from "@/types/alumni";

const COLLECTION_NAME = "alumni_submissions";
const LOCAL_STORE_PATH = path.join(process.cwd(), ".local-data", "submissions.json");

function getFirebaseCredentials(): {
  projectId: string;
  clientEmail: string;
  privateKey: string;
} | null {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_KEY?.trim();
  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson);
      if (parsed.project_id && parsed.client_email && parsed.private_key) {
        return {
          projectId: parsed.project_id,
          clientEmail: parsed.client_email,
          privateKey: String(parsed.private_key).replace(/\\n/g, "\n"),
        };
      }
    } catch {
      console.error("Invalid FIREBASE_SERVICE_ACCOUNT_KEY JSON");
    }
  }

  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.trim();

  if (projectId && clientEmail && privateKey) {
    return {
      projectId,
      clientEmail,
      privateKey: privateKey.replace(/\\n/g, "\n"),
    };
  }

  return null;
}

let cachedFirestore: Firestore | null = null;

async function getFirestoreDb(): Promise<Firestore | null> {
  if (cachedFirestore) return cachedFirestore;
  const creds = getFirebaseCredentials();
  if (!creds) return null;

  const { cert, getApps, initializeApp } = await import("firebase-admin/app");
  const { getFirestore } = await import("firebase-admin/firestore");

  if (getApps().length === 0) {
    initializeApp({
      credential: cert(creds),
    });
  }
  cachedFirestore = getFirestore();
  return cachedFirestore;
}

export class StorageNotConfiguredError extends Error {
  constructor() {
    super(
      "ডাটাবেজ (Firebase Firestore) এখনো সংযুক্ত করা হয়নি। অনুগ্রহ করে Vercel Environment Variables-এ FIREBASE_SERVICE_ACCOUNT_KEY বসিয়ে Redeploy করুন।"
    );
    this.name = "StorageNotConfiguredError";
  }
}

function isVercelWithoutFirebase(): boolean {
  return Boolean(process.env.VERCEL && !getFirebaseCredentials());
}

export function getStorageMode(): "firebase" | "local" | "unconfigured" {
  if (getFirebaseCredentials()) return "firebase";
  if (process.env.VERCEL) return "unconfigured";
  return "local";
}

async function readLocalRecords(): Promise<SubmissionRecord[]> {
  if (isVercelWithoutFirebase()) return [];
  try {
    const content = await fs.readFile(LOCAL_STORE_PATH, "utf-8");
    const parsed = JSON.parse(content);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeLocalRecords(records: SubmissionRecord[]): Promise<void> {
  if (isVercelWithoutFirebase()) {
    throw new StorageNotConfiguredError();
  }
  await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  await fs.writeFile(LOCAL_STORE_PATH, JSON.stringify(records, null, 2), "utf-8");
}

function sanitizeInput(input: SubmissionInput): SubmissionInput {
  return {
    batchId: String(input.batchId || "").trim(),
    department: String(input.department || "").trim(),
    departmentBn: input.departmentBn ? String(input.departmentBn).trim() : "",
    session: input.session ? String(input.session).trim() : "",
    name: String(input.name || "").trim(),
    studentId: String(input.studentId || "").trim(),
    roll: input.roll ? String(input.roll).trim() : "",
    currentCompany: String(input.currentCompany || "").trim(),
    currentPosition: String(input.currentPosition || "").trim(),
    previousCompanies: Array.isArray(input.previousCompanies)
      ? input.previousCompanies
          .map((p) => ({
            company: String(p?.company || "").trim(),
            position: String(p?.position || "").trim(),
            duration: p?.duration ? String(p.duration).trim() : "",
          }))
          .filter((p) => p.company.length > 0)
      : [],
    linkedin: input.linkedin ? String(input.linkedin).trim() : "",
    guidelineForJuniors: input.guidelineForJuniors
      ? String(input.guidelineForJuniors).trim()
      : "",
    factoryReview:
      input.factoryReview && input.factoryReview.review?.trim()
        ? {
            targetType:
              input.factoryReview.targetType === "present" ||
              input.factoryReview.targetType === "previous" ||
              input.factoryReview.targetType === "other"
                ? input.factoryReview.targetType
                : "other",
            companyName: String(input.factoryReview.companyName || "").trim(),
            review: String(input.factoryReview.review || "").trim(),
          }
        : null,
    phone: String(input.phone || "").trim(),
    bloodGroup: String(input.bloodGroup || "N/A").trim() || "N/A",
  };
}

export async function listSubmissions(): Promise<SubmissionRecord[]> {
  const db = await getFirestoreDb();
  if (db) {
    const snap = await db
      .collection(COLLECTION_NAME)
      .orderBy("createdAt", "desc")
      .get();
    return snap.docs.map((doc: QueryDocumentSnapshot) => ({
      ...(doc.data() as Omit<SubmissionRecord, "id">),
      id: doc.id,
    }));
  }

  const records = await readLocalRecords();
  return records.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getSubmissionById(
  id: string
): Promise<SubmissionRecord | null> {
  const db = await getFirestoreDb();
  if (db) {
    const doc = await db.collection(COLLECTION_NAME).doc(id).get();
    if (!doc.exists) return null;
    return {
      ...(doc.data() as Omit<SubmissionRecord, "id">),
      id: doc.id,
    };
  }

  const records = await readLocalRecords();
  return records.find((r) => r.id === id) ?? null;
}

export async function createSubmission(rawInput: SubmissionInput): Promise<{
  record: SubmissionRecord;
  hasDuplicate: boolean;
}> {
  const clean = sanitizeInput(rawInput);
  const now = new Date().toISOString();
  const editToken = crypto.randomBytes(16).toString("hex");

  const existing = await listSubmissions();
  const hasDuplicate = existing.some(
    (r) =>
      r.batchId === clean.batchId &&
      r.studentId.toLowerCase() === clean.studentId.toLowerCase()
  );

  const db = await getFirestoreDb();
  if (db) {
    const docRef = db.collection(COLLECTION_NAME).doc();
    const record: SubmissionRecord = {
      ...clean,
      id: docRef.id,
      editToken,
      createdAt: now,
      updatedAt: now,
    };
    const { id: _ignored, ...payload } = record;
    await docRef.set(payload);
    return { record, hasDuplicate };
  }

  const record: SubmissionRecord = {
    ...clean,
    id: crypto.randomUUID(),
    editToken,
    createdAt: now,
    updatedAt: now,
  };
  const next = [record, ...existing];
  await writeLocalRecords(next);
  return { record, hasDuplicate };
}

export async function updateSubmission(
  id: string,
  rawInput: Partial<SubmissionInput>
): Promise<SubmissionRecord | null> {
  const existing = await getSubmissionById(id);
  if (!existing) return null;

  const previousSnapshot: SubmissionInput = sanitizeInput(existing);
  const historyEntry: EditHistoryEntry = {
    editedAt: new Date().toISOString(),
    previousData: previousSnapshot,
  };
  const nextHistory: EditHistoryEntry[] = [
    historyEntry,
    ...(Array.isArray(existing.editHistory) ? existing.editHistory : []),
  ];

  const merged = sanitizeInput({
    ...existing,
    ...rawInput,
  });
  const updated: SubmissionRecord = {
    ...existing,
    ...merged,
    updatedAt: historyEntry.editedAt,
    editHistory: nextHistory,
  };

  const db = await getFirestoreDb();
  if (db) {
    const { id: _ignored, ...payload } = updated;
    await db.collection(COLLECTION_NAME).doc(id).set(payload, { merge: true });
    return updated;
  }

  const all = await readLocalRecords();
  const next = all.map((r) => (r.id === id ? updated : r));
  await writeLocalRecords(next);
  return updated;
}

export async function deleteSubmission(id: string): Promise<boolean> {
  const db = await getFirestoreDb();
  if (db) {
    const docRef = db.collection(COLLECTION_NAME).doc(id);
    const snap = await docRef.get();
    if (!snap.exists) return false;
    await docRef.delete();
    return true;
  }

  const all = await readLocalRecords();
  const next = all.filter((r) => r.id !== id);
  if (next.length === all.length) return false;
  await writeLocalRecords(next);
  return true;
}

export function groupDuplicates(records: SubmissionRecord[]): DuplicateGroup[] {
  const map = new Map<string, SubmissionRecord[]>();
  for (const r of records) {
    const key = `${r.batchId}::${r.studentId.trim().toLowerCase()}`;
    const list = map.get(key) ?? [];
    list.push(r);
    map.set(key, list);
  }

  const groups: DuplicateGroup[] = [];
  for (const [key, list] of map.entries()) {
    if (list.length > 1) {
      groups.push({
        key,
        batchId: list[0].batchId,
        studentId: list[0].studentId,
        name: list[0].name,
        department: list[0].department,
        records: list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      });
    }
  }
  return groups;
}
