import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateRecipeSuggestions } from "@/lib/ai";
import type { Ingredient, UserPreferences, MealType } from "@/types";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  try {
    const { mealType, mode } = await req.json() as {
      mealType: MealType | "TUDO";
      mode?: "only_have" | "allow_few" | "creative";
    };

    const [rawIngredients, rawPrefs] = await Promise.all([
      prisma.ingredient.findMany({ where: { userId: session.user.id } }),
      prisma.userPreferences.findUnique({ where: { userId: session.user.id } }),
    ]);

    const ingredients = rawIngredients as unknown as Ingredient[];

    const preferences: UserPreferences | null = rawPrefs
      ? {
          id:           rawPrefs.id,
          userId:       rawPrefs.userId,
          dislikedFoods: JSON.parse(rawPrefs.dislikedFoods),
          allergies:    JSON.parse(rawPrefs.allergies),
          dietType:     rawPrefs.dietType as UserPreferences["dietType"],
          servings:     rawPrefs.servings,
        }
      : null;

    if (ingredients.length === 0) {
      return NextResponse.json(
        { error: "Cadastre ingredientes antes de pedir sugestões." },
        { status: 400 },
      );
    }

    const result = await generateRecipeSuggestions(ingredients, mealType, preferences, mode ?? "allow_few");
    return NextResponse.json(result);
  } catch (err) {
    console.error("AI suggest error:", err);
    return NextResponse.json({ error: "Erro ao gerar sugestões" }, { status: 500 });
  }
}
