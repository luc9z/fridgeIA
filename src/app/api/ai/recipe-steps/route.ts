import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateDetailedSteps } from "@/lib/ai";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  try {
    const { recipe } = await req.json();
    if (!recipe?.nome) return NextResponse.json({ error: "Receita inválida" }, { status: 400 });

    const prefs = await prisma.userPreferences.findUnique({ where: { userId: session.user.id } });

    const result = await generateDetailedSteps(
      recipe.nome,
      recipe.ingredientes_usados ?? [],
      prefs?.servings ?? 2,
    );
    return NextResponse.json(result);
  } catch (err) {
    console.error("recipe-steps error:", err);
    return NextResponse.json({ error: "Erro ao gerar passo a passo" }, { status: 500 });
  }
}
