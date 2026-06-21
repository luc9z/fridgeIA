import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function getOwned(id: string, userId: string) {
  return prisma.ingredient.findFirst({ where: { id, userId } });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { id } = await params;
  const owned = await getOwned(id, session.user.id);
  if (!owned) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });

  const body = await req.json();

  const updated = await prisma.ingredient.update({
    where: { id },
    data: {
      name:       body.name,
      category:   body.category,
      quantity:   body.quantity,
      unit:       body.unit,
      expiryDate: body.expiryDate ? new Date(body.expiryDate) : null,
      storage:    body.storage,
      notes:      body.notes ?? null,
    },
  });

  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { id } = await params;
  const owned = await getOwned(id, session.user.id);
  if (!owned) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });

  await prisma.ingredient.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
