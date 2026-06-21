import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateWeeklyPlan } from "@/lib/ai";
import type { Ingredient, UserPreferences } from "@/types";

export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  try {
    const [rawIngredients, rawPrefs] = await Promise.all([
      prisma.ingredient.findMany({ where: { userId: session.user.id } }),
      prisma.userPreferences.findUnique({ where: { userId: session.user.id } }),
    ]);

    const ingredients = rawIngredients as unknown as Ingredient[];
    const preferences: UserPreferences | null = rawPrefs
      ? {
          id: rawPrefs.id, userId: rawPrefs.userId,
          dislikedFoods: JSON.parse(rawPrefs.dislikedFoods),
          allergies: JSON.parse(rawPrefs.allergies),
          dietType: rawPrefs.dietType as UserPreferences["dietType"],
          servings: rawPrefs.servings,
          calorieGoal: rawPrefs.calorieGoal,
          proteinGoal: rawPrefs.proteinGoal,
        }
      : null;

    const result = await generateWeeklyPlan(ingredients, preferences);
    return NextResponse.json(result);
  } catch (err) {
    console.error("weekly-plan error:", err);
    return NextResponse.json({ error: "Erro ao gerar plano semanal" }, { status: 500 });
  }
}
