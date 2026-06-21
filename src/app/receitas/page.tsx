"use client";

import { useState, useEffect, Suspense } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Zap, ChefHat, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/layout/navbar";
import { RecipeCard } from "@/components/recipes/recipe-card";
import { CookingMode } from "@/components/recipes/cooking-mode";
import type { AIResponse, RecipeSuggestion, MealType } from "@/types";
import { MEAL_LABELS, MEAL_EMOJIS, MEAL_DESCRIPTIONS } from "@/types";
import { cn } from "@/lib/utils";

const MEAL_OPTIONS: { key: MealType | "TUDO"; colors: string }[] = [
  { key: "TUDO",       colors: "border-brand-500/40 bg-brand-500/10 text-brand-300 hover:border-brand-500/60"   },
  { key: "CAFE_MANHA", colors: "border-amber-500/40 bg-amber-500/10 text-amber-300 hover:border-amber-500/60"   },
  { key: "ALMOCO",     colors: "border-green-500/40 bg-green-500/10 text-green-300 hover:border-green-500/60"   },
  { key: "CAFE_TARDE", colors: "border-orange-500/40 bg-orange-500/10 text-orange-300 hover:border-orange-500/60"},
  { key: "JANTA",      colors: "border-indigo-500/40 bg-indigo-500/10 text-indigo-300 hover:border-indigo-500/60"},
];

const LABELS: Record<"TUDO" | MealType, string> = {
  TUDO: "Dia completo",
  ...MEAL_LABELS,
};

function ReceitasContent() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [mealType, setMealType]    = useState<MealType | "TUDO">("ALMOCO");
  const [mode, setMode]            = useState<"only_have" | "allow_few" | "creative">("allow_few");
  const [loading, setLoading]      = useState(false);
  const [result, setResult]        = useState<AIResponse | null>(null);
  const [cooking, setCooking]      = useState<RecipeSuggestion | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
  }, [status, router]);

  useEffect(() => {
    const m = searchParams.get("meal") as MealType | null;
    if (m && Object.keys(MEAL_LABELS).includes(m)) setMealType(m);
  }, [searchParams]);

  // Restaura receitas geradas anteriormente (evita gastar token de novo)
  useEffect(() => {
    const saved = localStorage.getItem("fridgeia_recipes");
    if (saved) {
      try {
        const { result: r, mealType: mt, mode: md } = JSON.parse(saved);
        if (r) setResult(r);
        if (mt) setMealType(mt);
        if (md) setMode(md);
      } catch {}
    }
  }, []);

  async function handleGenerate() {
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/ai/suggest", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ mealType, mode }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erro ao gerar receitas");

      setResult(data);
      localStorage.setItem("fridgeia_recipes", JSON.stringify({ result: data, mealType, mode }));
      toast.success(`✨ ${data.receitas.length} receita(s) sugerida(s)!`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Erro ao gerar receitas");
    } finally {
      setLoading(false);
    }
  }

  // Abre o modo cozinha (passo a passo + baixa de estoque)
  function handleUseRecipe(recipe: RecipeSuggestion) {
    setCooking(recipe);
  }

  // Chamado ao concluir no modo cozinha — dá baixa no estoque
  async function deductStock(recipe: RecipeSuggestion) {
    try {
      const res = await fetch("/api/ai/use-recipe", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ recipe, mealType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      const deducted = data.deductions.filter((d: { deducted: boolean }) => d.deducted).length;
      toast.success(`🍽️ ${deducted} ingrediente(s) descontado(s) do estoque.`);
    } catch {
      toast.error("Erro ao dar baixa no estoque");
    }
  }

  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 pt-24 pb-28 md:pb-10">

        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-brand-500/20 border border-brand-500/30 flex items-center justify-center">
              <ChefHat className="w-5 h-5 text-brand-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Receitas com IA</h1>
              <p className="text-slate-400 text-xs">Culinária brasileira e muito mais</p>
            </div>
          </div>
        </div>

        {/* Meal type selector */}
        <div className="glass-card p-5 mb-6">
          <p className="text-sm font-semibold text-slate-300 mb-4">Escolha o tipo de refeição</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 mb-5">
            {MEAL_OPTIONS.map(({ key, colors }) => (
              <button
                key={key}
                onClick={() => setMealType(key)}
                className={cn(
                  "relative p-4 rounded-2xl border text-left transition-all duration-200 group",
                  mealType === key
                    ? colors + " ring-1 ring-current scale-[1.02]"
                    : "border-surface-border bg-surface/50 text-slate-400 hover:border-slate-600",
                )}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl group-hover:scale-110 transition-transform duration-200">
                    {MEAL_EMOJIS[key]}
                  </span>
                  <div>
                    <p className="font-semibold text-sm leading-tight">{LABELS[key]}</p>
                    <p className="text-[11px] opacity-70 mt-0.5 leading-tight">
                      {MEAL_DESCRIPTIONS[key]}
                    </p>
                  </div>
                </div>
                {mealType === key && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-current opacity-80" />
                )}
              </button>
            ))}
          </div>

          {/* Modo de geração */}
          <p className="text-sm font-semibold text-slate-300 mb-2">Como gerar?</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-5">
            {([
              { key: "only_have", emoji: "✅", title: "Só com o que tenho", desc: "Sem precisar comprar nada" },
              { key: "allow_few", emoji: "🛒", title: "Pode faltar pouco",  desc: "1 ou 2 itens simples" },
              { key: "creative",  emoji: "✨", title: "Criativo",           desc: "As melhores opções" },
            ] as { key: typeof mode; emoji: string; title: string; desc: string }[]).map(({ key, emoji, title, desc }) => (
              <button
                key={key}
                onClick={() => setMode(key)}
                className={cn(
                  "p-3 rounded-xl border text-left transition-all duration-200",
                  mode === key
                    ? "bg-brand-500/20 border-brand-500/50 ring-1 ring-brand-500/40"
                    : "border-surface-border bg-surface/50 hover:border-slate-600",
                )}
              >
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className="text-base">{emoji}</span>
                  <span className={cn("text-sm font-semibold", mode === key ? "text-brand-300" : "text-slate-300")}>{title}</span>
                </div>
                <p className="text-[11px] text-slate-500 leading-tight">{desc}</p>
              </button>
            ))}
          </div>

          <button
            onClick={handleGenerate}
            disabled={loading}
            className={cn(
              "w-full flex items-center justify-center gap-2.5 py-4 rounded-2xl font-bold text-base transition-all duration-200",
              loading
                ? "bg-surface-card border border-surface-border text-slate-500 cursor-not-allowed"
                : "bg-gradient-to-r from-brand-600 to-brand-500 hover:from-brand-500 hover:to-brand-400 text-white shadow-lg shadow-brand-500/20 active:scale-95",
            )}
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                A IA está pensando nas melhores receitas...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                Gerar sugestões com IA
                <Zap className="w-4 h-4 opacity-80" />
              </>
            )}
          </button>
        </div>

        {/* Results */}
        {result && (
          <div className="animate-slide-up">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-4 h-4 text-brand-400" />
              <h2 className="text-base font-bold text-slate-200">
                {result.receitas.length} receita{result.receitas.length !== 1 ? "s" : ""} sugerida{result.receitas.length !== 1 ? "s" : ""}
              </h2>
              <span className="text-slate-500 text-sm">para {result.tipo_refeicao}</span>
            </div>
            <div className="space-y-4">
              {result.receitas.map((recipe, idx) => (
                <RecipeCard
                  key={idx}
                  recipe={recipe}
                  onUseRecipe={handleUseRecipe}
                />
              ))}
            </div>
          </div>
        )}

        {/* Empty / intro state */}
        {!result && !loading && (
          <div className="text-center py-14 glass-card">
            <div className="text-6xl mb-4">👨‍🍳</div>
            <h3 className="font-bold text-xl mb-2">Pronto para cozinhar?</h3>
            <p className="text-slate-400 text-sm max-w-xs mx-auto leading-relaxed">
              Selecione a refeição e a IA analisa seus ingredientes para sugerir receitas da culinária brasileira e além.
            </p>
            <div className="flex flex-wrap justify-center gap-2 mt-5">
              {["🍳 Omelete", "🍚 Arroz", "🥗 Salada", "🍞 Tapioca", "🥩 Frango", "🍜 Macarrão"].map((tag) => (
                <span key={tag} className="text-xs px-3 py-1.5 rounded-full bg-surface-card border border-surface-border text-slate-400">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}
      </main>

      {cooking && (
        <CookingMode
          recipe={cooking}
          onClose={() => setCooking(null)}
          onFinish={() => deductStock(cooking)}
        />
      )}
    </>
  );
}

export default function ReceitasPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-brand-400 animate-pulse-slow text-4xl">🍳</div>
      </div>
    }>
      <ReceitasContent />
    </Suspense>
  );
}
