import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { deleteTestimonial, upsertTestimonial } from "@/lib/db";
import { TestimonialInputSchema } from "@/lib/types";

const TestimonialUpsertBody = TestimonialInputSchema.extend({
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
    const parsed = TestimonialUpsertBody.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados de depoimento inválidos." },
        { status: 400 }
      );
    }

    const { id, ...input } = parsed.data;
    const testimonial = await upsertTestimonial(input, id);
    return NextResponse.json({ testimonial });
  } catch {
    return NextResponse.json(
      { error: "Erro ao salvar depoimento." },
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

  const ok = await deleteTestimonial(parsed.data);
  if (!ok) {
    return NextResponse.json({ error: "Depoimento não encontrado." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
