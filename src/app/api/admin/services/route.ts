import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { deleteService, upsertService } from "@/lib/db";
import { ServiceInputSchema } from "@/lib/types";

const ServiceUpsertBody = ServiceInputSchema.extend({
  id: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = ServiceUpsertBody.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados de serviço inválidos." },
        { status: 400 }
      );
    }

    const { id, ...input } = parsed.data;
    const service = await upsertService(input, id);
    return NextResponse.json({ service });
  } catch {
    return NextResponse.json(
      { error: "Erro ao salvar serviço." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const id = new URL(request.url).searchParams.get("id");
  const parsed = z.string().min(1).safeParse(id);
  if (!parsed.success) {
    return NextResponse.json({ error: "ID inválido." }, { status: 400 });
  }

  const ok = await deleteService(parsed.data);
  if (!ok) {
    return NextResponse.json({ error: "Serviço não encontrado." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
