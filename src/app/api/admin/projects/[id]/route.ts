import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { deleteProject, updateProject } from "@/lib/db";
import { ProjectInputSchema } from "@/lib/types";
import { z } from "zod";

const ProjectPatchSchema = ProjectInputSchema.partial().extend({
  order: z.number().int().min(0).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = ProjectPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const updated = await updateProject(id, parsed.data);
    if (!updated) {
      return NextResponse.json(
        { error: "Projeto não encontrado." },
        { status: 404 }
      );
    }

    return NextResponse.json({ project: updated });
  } catch {
    return NextResponse.json(
      { error: "Erro ao atualizar projeto." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const { id } = await context.params;
  const deleted = await deleteProject(id);
  if (!deleted) {
    return NextResponse.json(
      { error: "Projeto não encontrado." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true });
}
