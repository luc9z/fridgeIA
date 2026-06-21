import Groq from "groq-sdk";
import type { Ingredient, UserPreferences, MealType, AIResponse } from "@/types";
import { UNIT_LABELS, MEAL_LABELS } from "@/types";
import { daysUntilExpiry } from "@/lib/utils";

const client = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function generateRecipeSuggestions(
  ingredients: Ingredient[],
  mealType: MealType | "TUDO",
  preferences: UserPreferences | null,
  mode: "only_have" | "allow_few" | "creative" = "allow_few",
): Promise<AIResponse> {
  const today = new Date().toISOString().split("T")[0];

  const ingredientList = ingredients
    .filter((i) => {
      const days = daysUntilExpiry(i.expiryDate);
      return days === null || days >= 0;
    })
    .map((i) => {
      const days = daysUntilExpiry(i.expiryDate);
      const expiryNote = days !== null ? ` (vence em ${days} dias)` : "";
      const priority   = days !== null && days <= 3 ? " ⚠️ USAR COM PRIORIDADE" : "";
      return `- ${i.name}: ${i.quantity} ${UNIT_LABELS[i.unit as keyof typeof UNIT_LABELS] ?? i.unit}${expiryNote}${priority}`;
    })
    .join("\n");

  const mealLabel = mealType === "TUDO" ? "todas as refeições do dia" : MEAL_LABELS[mealType];

  const dietInfo = preferences
    ? `Dieta: ${preferences.dietType}. Alergias: ${preferences.allergies.join(", ") || "nenhuma"}. Não gosta de: ${preferences.dislikedFoods.join(", ") || "nenhum"}. Porções: ${preferences.servings} pessoa(s).`
    : "Sem restrições. Porções para 2 pessoas.";

  const modeRule = {
    only_have:
      `MODO: SÓ COM O QUE TENHO. Sugira APENAS receitas que podem ser feitas 100% com os ingredientes listados (mais temperos básicos como sal, água, óleo). O campo "ingredientes_faltantes" DEVE ficar VAZIO ([]). Se não der para montar 3 receitas completas, sugira menos receitas, mas NUNCA invente ingredientes faltantes.`,
    allow_few:
      `MODO: PODE FALTAR POUCO. Priorize o que o usuário tem. É permitido faltar no MÁXIMO 1 ou 2 ingredientes simples por receita (itens comuns/baratos). Liste-os em "ingredientes_faltantes".`,
    creative:
      `MODO: CRIATIVO. Sugira as melhores receitas possíveis aproveitando o que o usuário tem como base, podendo complementar com ingredientes adicionais. Liste tudo que falta em "ingredientes_faltantes".`,
  }[mode];

  const systemPrompt = `Você é um chef brasileiro especialista em culinária nacional e internacional.
Você conhece profundamente a cultura alimentar do Brasil: arroz com feijão, moqueca, feijoada, coxinha, pão de queijo,
tapioca, açaí, brigadeiro, farofa, tutu de feijão, frango assado, macarrão, sopas, vitaminas, sucos, e muito mais.
Você também conhece receitas internacionais adaptadas ao paladar brasileiro.
SEMPRE responda APENAS com JSON válido, sem markdown, sem texto antes ou depois.`;

  const userPrompt = `Analise os ingredientes disponíveis e sugira receitas deliciosas e práticas para o contexto BRASILEIRO.

DATA ATUAL: ${today}

INGREDIENTES DISPONÍVEIS (considere geladeira, freezer, armário e despensa):
${ingredientList || "Nenhum ingrediente cadastrado."}

TIPO DE REFEIÇÃO SOLICITADA: ${mealLabel}

PREFERÊNCIAS DO USUÁRIO: ${dietInfo}

${modeRule}

REGRAS IMPORTANTES:
1. Sugira até 3 receitas para "${mealLabel}" (se for "todas as refeições", 1-2 por refeição)
2. Priorize receitas da culinária BRASILEIRA e adaptações locais
3. Use APENAS os ingredientes listados — marque claramente o que falta
4. ⚠️ PRIORIDADE: use primeiro ingredientes marcados com "USAR COM PRIORIDADE"
5. NUNCA use ingredientes vencidos
6. Respeite absolutamente as restrições alimentares e alergias
7. Inclua receitas variadas (não só arroz e feijão — explore tapioca, ovos, massas, sopas, lanches, etc.)
8. Modo de preparo: seja didático, simples, passo a passo claro
9. Adicione dicas de substituição quando possível
10. Considere o contexto: café da manhã brasileiro (pão, tapioca, ovos, café, mingau, vitamina),
    almoço (arroz, feijão, proteína, salada), café da tarde (lanche, bolo, vitamina, suco),
    janta (sopa, macarrão, omelete, lanche quente, sobras do almoço)

Responda APENAS com este JSON exato:
{
  "tipo_refeicao": "${mealLabel}",
  "receitas": [
    {
      "nome": "Nome da Receita",
      "refeicao": "café da manhã",
      "ingredientes_usados": [{"nome": "item", "quantidade": "2 unidades"}],
      "ingredientes_faltantes": [{"nome": "item", "quantidade": "1 xícara"}],
      "modo_preparo": ["Passo 1 claro e simples", "Passo 2", "Passo 3"],
      "tempo_preparo": "15 minutos",
      "dificuldade": "fácil",
      "calorias_estimadas": "~300 kcal",
      "observacoes": "Dica de substituição ou variação da receita.",
      "prioridade_validade": ["ingrediente próximo do vencimento que está sendo aproveitado"]
    }
  ]
}`;

  const completion = await client.chat.completions.create({
    model:       "llama-3.3-70b-versatile",
    max_tokens:  3000,
    temperature: 0.8,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user",   content: userPrompt   },
    ],
  });

  const text = completion.choices[0]?.message?.content ?? "";

  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("IA não retornou JSON válido");

  return JSON.parse(jsonMatch[0]) as AIResponse;
}

/* ─── Passo a passo detalhado de uma receita ───────────────── */

export async function generateDetailedSteps(
  recipeName: string,
  ingredientesUsados: { nome: string; quantidade: string }[],
  servings: number,
): Promise<{ passos: { titulo: string; descricao: string; dica?: string; tempo?: string }[] }> {
  const ingr = ingredientesUsados.map((i) => `${i.nome} (${i.quantidade})`).join(", ");

  const prompt = `Você é um chef brasileiro ensinando alguém LEIGO a cozinhar. Explique a receita "${recipeName}" de forma MUITO detalhada e didática.

INGREDIENTES: ${ingr || "use ingredientes comuns"}
PORÇÕES: ${servings} pessoa(s)

REGRAS:
1. Quebre em passos pequenos e claros (6 a 10 passos)
2. Cada passo: explique EXATAMENTE o que fazer, como saber que está no ponto, fogo alto/médio/baixo, tempo
3. Linguagem simples, como se a pessoa nunca tivesse cozinhado
4. Inclua dicas práticas quando útil (ponto da carne, como não queimar, etc.)
5. Português brasileiro

Responda APENAS com JSON válido:
{
  "passos": [
    {
      "titulo": "Prepare os ingredientes",
      "descricao": "Explicação detalhada e didática do que fazer neste passo.",
      "dica": "Dica opcional prática",
      "tempo": "5 min"
    }
  ]
}`;

  const completion = await client.chat.completions.create({
    model:       "llama-3.3-70b-versatile",
    max_tokens:  3000,
    temperature: 0.6,
    messages: [
      { role: "system", content: "Você é um chef que ensina leigos. Responda APENAS com JSON válido." },
      { role: "user",   content: prompt },
    ],
  });

  const text      = completion.choices[0]?.message?.content ?? "";
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("IA não retornou passos válidos");

  return JSON.parse(jsonMatch[0]);
}

/* ─── Vision: scan de cupom fiscal e foto da geladeira ─────── */

const VISION_MODEL = "meta-llama/llama-4-scout-17b-16e-instruct";

const STORAGE_RULES = `REGRAS DE ARMAZENAMENTO (storage):
- FREEZER: carnes cruas, frango, peixe, sorvete, congelados
- GELADEIRA: leite, queijo, iogurte, manteiga, ovos, verduras, frios
- ARMARIO: arroz, feijão, macarrão, farinhas, açúcar, sal, temperos secos, enlatados, óleo
- DESPENSA: frutas inteiras, batata, cebola, alho, tomate inteiro`;

const CATEGORY_RULES = `CATEGORIAS: FRUTA, LEGUME, VERDURA, CARNE, LATICINIOS, GRAO, BEBIDA, TEMPERO, PAO_MASSA, CONGELADO, OUTRO
UNIDADES: UNIDADE, GRAMAS, KG, ML, LITROS, FATIAS, PORCOES`;

export async function scanImageForIngredients(
  imageDataUrl: string,
  mode: "receipt" | "fridge",
): Promise<{ ingredientes: unknown[] }> {
  const modeInstruction = mode === "receipt"
    ? `Esta é uma foto de um CUPOM FISCAL / nota de supermercado brasileiro.
Extraia APENAS os itens alimentícios (ignore produtos de limpeza, higiene, etc.).
Use as quantidades e pesos que aparecem no cupom quando possível.`
    : `Esta é uma foto do INTERIOR DE UMA GELADEIRA / despensa.
Identifique todos os alimentos visíveis. Estime quantidades pela aparência.`;

  const prompt = `Você é um especialista em alimentos brasileiros analisando uma imagem.

${modeInstruction}

${CATEGORY_RULES}

${STORAGE_RULES}

Para cada alimento identificado, escolha a categoria, unidade e local corretos.
Termos brasileiros: "guisado/patinho/acém" = CARNE/FREEZER, "tapioca/farofa" = PAO_MASSA/ARMARIO.

Responda APENAS com JSON válido, sem texto adicional:
{
  "ingredientes": [
    { "name": "Nome", "category": "CATEGORIA", "quantity": 1, "unit": "UNIDADE", "storage": "LOCAL", "notes": "" }
  ]
}`;

  const completion = await client.chat.completions.create({
    model:       VISION_MODEL,
    max_tokens:  2500,
    temperature: 0.1,
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: prompt },
          { type: "image_url", image_url: { url: imageDataUrl } },
        ],
      },
    ],
  });

  const text      = completion.choices[0]?.message?.content ?? "";
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("IA não conseguiu ler a imagem");

  return JSON.parse(jsonMatch[0]) as { ingredientes: unknown[] };
}

/* ─── Planejador semanal ───────────────────────────────────── */

export async function generateWeeklyPlan(
  ingredients: Ingredient[],
  preferences: UserPreferences | null,
): Promise<{ plano: { dia: string; refeicoes: { tipo: string; nome: string; calorias: string }[] }[] }> {
  const ingredientList = ingredients
    .filter((i) => { const d = daysUntilExpiry(i.expiryDate); return d === null || d >= 0; })
    .map((i) => `- ${i.name}: ${i.quantity} ${UNIT_LABELS[i.unit as keyof typeof UNIT_LABELS] ?? i.unit}`)
    .join("\n");

  const dietInfo = preferences
    ? `Dieta: ${preferences.dietType}. Alergias: ${preferences.allergies.join(", ") || "nenhuma"}. Não gosta: ${preferences.dislikedFoods.join(", ") || "nenhum"}. ${preferences.servings} pessoa(s).${preferences.calorieGoal ? ` Meta: ${preferences.calorieGoal} kcal/dia.` : ""}`
    : "Sem restrições.";

  const prompt = `Você é um nutricionista e chef brasileiro. Crie um plano de refeições para os 7 dias da semana.

INGREDIENTES DISPONÍVEIS:
${ingredientList || "Variados"}

PREFERÊNCIAS: ${dietInfo}

REGRAS:
1. Culinária brasileira, prática e variada (não repita pratos)
2. Cada dia tem 4 refeições: café da manhã, almoço, café da tarde, janta
3. Aproveite os ingredientes disponíveis, complemente com itens comuns
4. Respeite restrições alimentares

Responda APENAS com JSON válido:
{
  "plano": [
    {
      "dia": "Segunda-feira",
      "refeicoes": [
        { "tipo": "Café da manhã", "nome": "Tapioca com queijo", "calorias": "~250 kcal" },
        { "tipo": "Almoço", "nome": "Arroz, feijão e frango grelhado", "calorias": "~600 kcal" },
        { "tipo": "Café da tarde", "nome": "Vitamina de banana", "calorias": "~200 kcal" },
        { "tipo": "Janta", "nome": "Sopa de legumes", "calorias": "~350 kcal" }
      ]
    }
  ]
}`;

  const completion = await client.chat.completions.create({
    model:       "llama-3.3-70b-versatile",
    max_tokens:  4000,
    temperature: 0.7,
    messages: [
      { role: "system", content: "Você é nutricionista brasileiro. Responda APENAS com JSON válido." },
      { role: "user",   content: prompt },
    ],
  });

  const text      = completion.choices[0]?.message?.content ?? "";
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("IA não retornou plano válido");

  return JSON.parse(jsonMatch[0]);
}
