import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const meals = await prisma.mealHistory.findMany({
    where: {
      userId:   session.user.id,
      cookedAt: { gte: startOfDay },
    },
    orderBy: { cookedAt: "desc" },
  });

  const consumed = meals.reduce((sum, m) => sum + (m.calories ?? 0), 0);

  const prefs = await prisma.userPreferences.findUnique({
    where: { userId: session.user.id },
  });

  return NextResponse.json({
    consumed,
    goal:  prefs?.calorieGoal ?? null,
    meals: meals.map((m) => ({ name: m.recipeName, calories: m.calories, mealType: m.mealType })),
  });
}
