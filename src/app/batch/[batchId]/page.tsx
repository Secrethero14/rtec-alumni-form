import { notFound } from "next/navigation";
import AlumniForm from "@/components/AlumniForm";
import { getAllBatches, getBatchById } from "@/lib/batches";

export function generateStaticParams() {
  return getAllBatches().map((b) => ({ batchId: b.batchId }));
}

export default async function BatchFormPage({
  params,
}: {
  params: Promise<{ batchId: string }>;
}) {
  const { batchId } = await params;
  const batch = getBatchById(batchId);

  if (!batch) {
    notFound();
  }

  return <AlumniForm batch={batch} mode="create" />;
}
