import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AlumniForm from "@/components/AlumniForm";
import { getAllBatches, getBatchById } from "@/lib/batches";

export function generateStaticParams() {
  return getAllBatches().map((b) => ({ batchId: b.batchId }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ batchId: string }>;
}): Promise<Metadata> {
  const { batchId } = await params;
  const batch = getBatchById(batchId);
  if (!batch) {
    return { title: "RTEC অ্যালামনাই তথ্য ফর্ম" };
  }

  const title = `RTEC ${batch.label} — অ্যালামনাই তথ্য ফর্ম`;
  const description = `RTEC অ্যালামনাই ওয়েবসাইট তৈরির জন্য ${batch.label}-এর প্রাক্তন শিক্ষার্থীদের তথ্য সংগ্রহ ফর্ম।`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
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
