import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { syncGoogleReviewsNow } from "@/lib/google-reviews";

export async function POST() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const result = await syncGoogleReviewsNow();
  return NextResponse.json(result);
}
