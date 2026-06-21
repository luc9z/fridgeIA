import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const items = await prisma.shoppingItem.findMany({
    where:   { userId: session.user.id },
    orderBy: [{ checked: "asc" }, { createdAt: "desc" }],
  });
  return NextResponse.json(items);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const body = await req.json();

  // Bulk insert (from recipe) or single
  if (Array.isArray(body.items)) {
    const created = await prisma.shoppingItem.createMany({
      data: body.items.map((it: { name: string; quantity?: string; category?: string }) => ({
        userId:   session.user.id,
        name:     it.name,
        quantity: it.quantity ?? "",
        category: it.category ?? "OUTRO",
        source:   "RECEITA",
      })),
    });
    return NextResponse.json({ count: created.count }, { status: 201 });
  }

  const item = await prisma.shoppingItem.create({
    data: {
      userId:   session.user.id,
      name:     body.name,
      quantity: body.quantity ?? "",
      category: body.category ?? "OUTRO",
      source:   "MANUAL",
    },
  });
  return NextResponse.json(item, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  if (searchParams.get("checked") === "1") {
    await prisma.shoppingItem.deleteMany({ where: { userId: session.user.id, checked: true } });
    return NextResponse.json({ ok: true });
  }
  await prisma.shoppingItem.deleteMany({ where: { userId: session.user.id } });
  return NextResponse.json({ ok: true });
}
