import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const storage  = searchParams.get("storage");
  const search   = searchParams.get("search");

  const where: Record<string, unknown> = { userId: session.user.id };
  if (category) where.category = category;
  if (storage)  where.storage  = storage;
  if (search)   where.name     = { contains: search };

  const ingredients = await prisma.ingredient.findMany({
    where,
    orderBy: [{ expiryDate: "asc" }, { name: "asc" }],
  });

  return NextResponse.json(ingredients);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  try {
    const body = await req.json();

    const ingredient = await prisma.ingredient.create({
      data: {
        userId:     session.user.id,
        name:       body.name,
        category:   body.category,
        quantity:   body.quantity,
        unit:       body.unit,
        expiryDate: body.expiryDate ? new Date(body.expiryDate) : null,
        storage:    body.storage,
        notes:      body.notes ?? null,
      },
    });

    return NextResponse.json(ingredient, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Erro ao criar ingrediente" }, { status: 500 });
  }
}
