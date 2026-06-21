import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import Groq from "groq-sdk";

const client = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  try {
    const { text } = await req.json() as { text: string };
    if (!text?.trim()) return NextResponse.json({ error: "Texto vazio" }, { status: 400 });

    const prompt = `Você é um especialista em culinária brasileira. Sua tarefa é extrair ingredientes de um texto e classificá-los corretamente.

CATEGORIAS DISPONÍVEIS (use EXATAMENTE um desses valores):
- FRUTA: banana, maçã, laranja, mamão, abacaxi, uva, melancia, morango, manga, pera, limão, coco, goiaba, abacate, etc.
- LEGUME: cenoura, beterraba, batata, batata-doce, inhame, abobrinha, berinjela, chuchu, pepino, pimentão, milho, cebola, alho, batata-baroa, jiló, maxixe, etc.
- VERDURA: alface, rúcula, espinafre, couve, agrião, salsinha, cebolinha, hortelã, manjericão, brócolis, couve-flor, repolho, espinafre, etc.
- CARNE: carne moída, guisado, patinho, acém, frango, peito de frango, coxa de frango, sobrecoxa, bisteca, picanha, alcatra, filé mignon, linguiça, salsicha, bacon, presunto, calabresa, costela, pernil, lombo, peixe, salmão, atum, sardinha, camarão, etc.
- LATICINIOS: leite, queijo, iogurte, manteiga, creme de leite, requeijão, ricota, mussarela, parmesão, nata, etc.
- GRAO: arroz, feijão, lentilha, grão-de-bico, soja, ervilha, milho seco, quinoa, aveia, amendoim, etc.
- BEBIDA: suco, refrigerante, água, cerveja, vinho, café, chá, achocolatado, leite (embalagem longa vida), isotônico, etc.
- TEMPERO: sal, açúcar, pimenta, orégano, louro, canela, noz-moscada, açafrão, colorau, vinagre, azeite, óleo, molho shoyu, extrato de tomate, caldo knorr, etc.
- PAO_MASSA: pão de forma, pão francês, pão de queijo, tapioca, macarrão, lasanha, farinha de trigo, farinha de mandioca, farofa, biscoito, bolacha, aveia (flocos), granola, etc.
- CONGELADO: qualquer alimento explicitamente congelado ou que deve ficar no freezer (sorvete, ervilha congelada, legume congelado, etc.)
- OUTRO: ovos, mel, gelatina, fermento, chocolate, etc.

REGRAS DE ARMAZENAMENTO (storage):
- FREEZER: carnes cruas, frango cru, peixe cru, sorvete, alimentos explicitamente congelados, "guisado" (carne crua), linguiça crua
- GELADEIRA: leite, queijo, iogurte, manteiga, requeijão, ovos, frutas já cortadas, verduras, presunto, salsicha cozida, sobras
- ARMARIO: arroz, feijão, macarrão, farinhas, açúcar, sal, temperos secos, biscoito, óleo, vinagre, mel, enlatados
- DESPENSA: frutas inteiras, batata, cebola, alho, cebola, tomate (inteiro), pão (temperatura ambiente)

REGRAS DE QUANTIDADE:
- "1 dúzia" = 12 UNIDADE
- "meia dúzia" = 6 UNIDADE
- "meio kg" / "1/2 kg" = 0.5 KG
- "um litro" = 1 LITROS
- sem quantidade informada = 1 UNIDADE
- "pacote", "caixa", "lata" sem peso = 1 UNIDADE

ATENÇÃO ESPECIAL — termos brasileiros:
- "guisado" = carne bovina para refogar (CARNE, FREEZER)
- "patinho" = corte de carne bovina (CARNE, FREEZER)
- "acém" = corte de carne bovina (CARNE, FREEZER)
- "fraldinha" = corte de carne bovina (CARNE, FREEZER)
- "músculo" = corte de carne bovina (CARNE, FREEZER)
- "coxão mole/duro" = corte de carne bovina (CARNE, FREEZER)
- "sobrecoxa" = frango (CARNE, FREEZER)
- "pão de queijo" = PAO_MASSA (ARMARIO ou CONGELADO se congelado)
- "tapioca" = PAO_MASSA (ARMARIO)
- "farofa" = PAO_MASSA (ARMARIO)
- "requeijão" = LATICINIOS (GELADEIRA)
- "creme de leite" = LATICINIOS (GELADEIRA ou ARMARIO se caixinha)

Texto do usuário: "${text}"

Responda APENAS com JSON válido, sem texto adicional:
{
  "ingredientes": [
    {
      "name": "Nome correto em português",
      "category": "CATEGORIA_CORRETA",
      "quantity": 1,
      "unit": "UNIDADE",
      "storage": "LOCAL_CORRETO",
      "notes": ""
    }
  ]
}`;

    const completion = await client.chat.completions.create({
      model:       "llama-3.3-70b-versatile",
      max_tokens:  2000,
      temperature: 0.1,
      messages: [
        { role: "system", content: "Você classifica ingredientes brasileiros. Responda APENAS com JSON válido, sem markdown." },
        { role: "user",   content: prompt },
      ],
    });

    const responseText = completion.choices[0]?.message?.content ?? "";
    const jsonMatch    = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("JSON inválido");

    const parsed = JSON.parse(jsonMatch[0]) as { ingredientes: unknown[] };
    return NextResponse.json(parsed);
  } catch (err) {
    console.error("parse-ingredients error:", err);
    return NextResponse.json({ error: "Erro ao processar texto" }, { status: 500 });
  }
}
