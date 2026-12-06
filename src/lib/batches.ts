import batchesPayload from "@/data/batches.json";
import type { BatchRoster } from "@/types/alumni";

export function isDemoRoster(): boolean {
  return Boolean(batchesPayload.isDemoData);
}

export function getAllBatches(): BatchRoster[] {
  return batchesPayload.batches as BatchRoster[];
}

export function getBatchById(batchId: string): BatchRoster | undefined {
  return getAllBatches().find((b) => b.batchId === batchId);
}
