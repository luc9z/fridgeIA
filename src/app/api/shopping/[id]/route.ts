import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { id } = await params;
  const owned = await prisma.shoppingItem.findFirst({ where: { id, userId: session.user.id } });
  if (!owned) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });

  const body = await req.json();
  const updated = await prisma.shoppingItem.update({
    where: { id },
    data:  { checked: body.checked ?? owned.checked },
  });
  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { id } = await params;
  const owned = await prisma.shoppingItem.findFirst({ where: { id, userId: session.user.id } });
  if (!owned) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });

  await prisma.shoppingItem.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
