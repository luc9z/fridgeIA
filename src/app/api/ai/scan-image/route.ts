import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { scanImageForIngredients } from "@/lib/ai";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  try {
    const { image, mode } = await req.json() as { image: string; mode: "receipt" | "fridge" };
    if (!image) return NextResponse.json({ error: "Imagem não enviada" }, { status: 400 });

    const result = await scanImageForIngredients(image, mode === "fridge" ? "fridge" : "receipt");
    return NextResponse.json(result);
  } catch (err) {
    console.error("scan-image error:", err);
    return NextResponse.json({ error: "Erro ao ler imagem. Tente uma foto mais nítida." }, { status: 500 });
  }
}
