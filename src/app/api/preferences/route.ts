import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const prefs = await prisma.userPreferences.findUnique({
    where: { userId: session.user.id },
  });

  if (!prefs) return NextResponse.json(null);

  return NextResponse.json({
    ...prefs,
    dislikedFoods: JSON.parse(prefs.dislikedFoods),
    allergies:     JSON.parse(prefs.allergies),
  });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { dislikedFoods, allergies, dietType, servings, calorieGoal, proteinGoal } = await req.json();

  const data = {
    dislikedFoods: JSON.stringify(dislikedFoods ?? []),
    allergies:     JSON.stringify(allergies ?? []),
    dietType:      dietType ?? "COMUM",
    servings:      servings ?? 2,
    calorieGoal:   calorieGoal ? Number(calorieGoal) : null,
    proteinGoal:   proteinGoal ? Number(proteinGoal) : null,
  };

  const prefs = await prisma.userPreferences.upsert({
    where:  { userId: session.user.id },
    update: data,
    create: { userId: session.user.id, ...data },
  });

  return NextResponse.json({
    ...prefs,
    dislikedFoods: JSON.parse(prefs.dislikedFoods),
    allergies:     JSON.parse(prefs.allergies),
  });
}
