import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { processAndSaveMedia } from "@/lib/storage";

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Nenhum arquivo válido foi enviado." },
        { status: 400 }
      );
    }

    const result = await processAndSaveMedia(file);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erro ao processar o arquivo.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
