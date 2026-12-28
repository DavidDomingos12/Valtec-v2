import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDatabaseProviderInfo, getDatabaseUsageInfo } from "@/lib/db";
import { getMediaUsageInfo, getStorageProviderInfo } from "@/lib/storage";

export async function GET() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const [dbUsage, mediaUsage] = await Promise.all([
    getDatabaseUsageInfo(),
    getMediaUsageInfo(),
  ]);

  return NextResponse.json({
    dbInfo: getDatabaseProviderInfo(),
    storageInfo: getStorageProviderInfo(),
    dbUsage,
    mediaUsage,
  });
}
