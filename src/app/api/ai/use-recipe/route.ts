import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  try {
    const { recipe, mealType } = await req.json();

    // Extrai calorias de "~350 kcal" -> 350
    const calMatch = String(recipe.calorias_estimadas ?? "").match(/\d+/);
    const calories = calMatch ? parseInt(calMatch[0]) : null;

    const mealHistory = await prisma.mealHistory.create({
      data: {
        userId:     session.user.id,
        mealType,
        recipeName: recipe.nome,
        recipeData: JSON.stringify(recipe),
        calories,
      },
    });

    const deductions: { name: string; deducted: boolean }[] = [];

    for (const item of recipe.ingredientes_usados ?? []) {
      const ingredient = await prisma.ingredient.findFirst({
        where: {
          userId: session.user.id,
          name:   { contains: item.nome },
        },
      });

      if (ingredient) {
        const qtyStr  = String(item.quantidade ?? "");
        const qtyNum  = parseFloat(qtyStr.replace(/[^0-9.]/g, "")) || 1;
        const newQty  = Math.max(0, ingredient.quantity - qtyNum);

        await prisma.ingredient.update({
          where: { id: ingredient.id },
          data:  { quantity: newQty },
        });

        await prisma.stockMovement.create({
          data: {
            ingredientId:  ingredient.id,
            mealHistoryId: mealHistory.id,
            quantity:      qtyNum,
            unit:          ingredient.unit,
            movementType:  "SAIDA",
            notes:         `Usado na receita: ${recipe.nome}`,
          },
        });

        deductions.push({ name: item.nome, deducted: true });
      } else {
        deductions.push({ name: item.nome, deducted: false });
      }
    }

    return NextResponse.json({ ok: true, mealHistoryId: mealHistory.id, deductions });
  } catch (err) {
    console.error("use-recipe error:", err);
    return NextResponse.json({ error: "Erro ao registrar receita" }, { status: 500 });
  }
}
