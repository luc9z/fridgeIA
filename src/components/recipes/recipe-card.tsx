"use client";

import { useState } from "react";
import {
  Clock, ChefHat, CheckCircle2, XCircle, ChevronDown,
  ChevronUp, AlertTriangle, Minus, Flame, Star, ShoppingCart,
} from "lucide-react";
import { toast } from "sonner";
import type { RecipeSuggestion } from "@/types";
import { MEAL_EMOJIS } from "@/types";
import { cn } from "@/lib/utils";

interface Props {
  recipe: RecipeSuggestion;
  onUseRecipe?: (recipe: RecipeSuggestion) => void;
}

const difficultyConfig = {
  "fácil":   { color: "text-green-400 bg-green-500/10 border-green-500/30",  icon: "⚡", label: "Fácil"   },
  "médio":   { color: "text-amber-400 bg-amber-500/10 border-amber-500/30",  icon: "🔥", label: "Médio"   },
  "difícil": { color: "text-red-400   bg-red-500/10   border-red-500/30",    icon: "💪", label: "Difícil" },
};

function getMealEmoji(refeicao?: string): string {
  if (!refeicao) return "🍽️";
  const r = refeicao.toLowerCase();
  if (r.includes("manhã") || r.includes("manha")) return MEAL_EMOJIS["CAFE_MANHA"];
  if (r.includes("almoço") || r.includes("almoco")) return MEAL_EMOJIS["ALMOCO"];
  if (r.includes("tarde")) return MEAL_EMOJIS["CAFE_TARDE"];
  if (r.includes("janta") || r.includes("jantar")) return MEAL_EMOJIS["JANTA"];
  return "🍽️";
}

export function RecipeCard({ recipe, onUseRecipe }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [addingToList, setAddingToList] = useState(false);

  async function handleAddMissingToList() {
    if (!recipe.ingredientes_faltantes?.length) return;
    setAddingToList(true);
    try {
      const res = await fetch("/api/shopping", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: recipe.ingredientes_faltantes.map((it) => ({ name: it.nome, quantity: it.quantidade })),
        }),
      });
      if (!res.ok) throw new Error();
      toast.success("🛒 Faltantes adicionados à lista de compras!");
    } catch {
      toast.error("Erro ao adicionar à lista");
    } finally {
      setAddingToList(false);
    }
  }

  const missingCount = recipe.ingredientes_faltantes?.length ?? 0;
  const usedCount    = recipe.ingredientes_usados?.length ?? 0;
  const diff         = difficultyConfig[recipe.dificuldade] ?? difficultyConfig["fácil"];
  const mealEmoji    = getMealEmoji(recipe.refeicao);

  return (
    <div className={cn(
      "glass-card overflow-hidden transition-all duration-300",
      expanded && "border-brand-500/30",
    )}>
      {/* Card header */}
      <div className="p-5">
        {recipe.refeicao && (
          <div className="flex items-center gap-1.5 mb-3">
            <span className="text-base">{mealEmoji}</span>
            <span className="text-xs text-slate-500 capitalize">{recipe.refeicao}</span>
          </div>
        )}

        <div className="flex items-start justify-between gap-3 mb-4">
          <h3 className="text-lg font-bold text-slate-100 leading-tight">{recipe.nome}</h3>
          <span className={cn(
            "shrink-0 text-xs px-2.5 py-1 rounded-full border font-semibold flex items-center gap-1",
            diff.color,
          )}>
            {diff.icon} {diff.label}
          </span>
        </div>

        {/* Meta row */}
        <div className="flex flex-wrap gap-3 mb-4">
          <div className="flex items-center gap-1.5 text-sm text-slate-400">
            <Clock className="w-3.5 h-3.5 text-brand-500" />
            {recipe.tempo_preparo}
          </div>
          {recipe.calorias_estimadas && (
            <div className="flex items-center gap-1.5 text-sm text-slate-400">
              <Flame className="w-3.5 h-3.5 text-orange-500" />
              {recipe.calorias_estimadas}
            </div>
          )}
          <div className="flex items-center gap-1.5 text-sm text-green-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {usedCount} disponíve{usedCount !== 1 ? "is" : "l"}
          </div>
          {missingCount > 0 && (
            <div className="flex items-center gap-1.5 text-sm text-amber-400">
              <XCircle className="w-3.5 h-3.5" />
              {missingCount} faltando
            </div>
          )}
        </div>

        {/* Expiry priority alert */}
        {recipe.prioridade_validade && recipe.prioridade_validade.length > 0 && (
          <div className="flex items-start gap-2 mb-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-amber-300 mb-0.5">Use com prioridade</p>
              <p className="text-xs text-amber-400/80">{recipe.prioridade_validade.join(", ")}</p>
            </div>
          </div>
        )}

        {/* Ingredient preview */}
        <div className="flex flex-wrap gap-1.5 mb-4">
          {recipe.ingredientes_usados.slice(0, 5).map((item, idx) => (
            <span
              key={idx}
              className="text-xs px-2.5 py-1 rounded-full bg-green-500/10 border border-green-500/20 text-green-300"
            >
              ✓ {item.nome}
            </span>
          ))}
          {usedCount > 5 && (
            <span className="text-xs px-2.5 py-1 rounded-full bg-surface-hover border border-surface-border text-slate-400">
              +{usedCount - 5} mais
            </span>
          )}
          {recipe.ingredientes_faltantes.slice(0, 2).map((item, idx) => (
            <span
              key={idx}
              className="text-xs px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-300"
            >
              + {item.nome}
            </span>
          ))}
        </div>

        <button
          onClick={() => setExpanded(!expanded)}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-surface-border
                     text-sm text-slate-400 hover:text-brand-400 hover:border-brand-500/30 transition-all duration-200"
        >
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          {expanded ? "Ocultar receita" : "Ver receita completa"}
        </button>
      </div>

      {/* Expanded content */}
      {expanded && (
        <div className="border-t border-surface-border bg-surface/30">
          <div className="p-5 space-y-6">

            {/* Ingredients side by side */}
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <h4 className="text-sm font-semibold text-green-400 mb-3 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Você tem
                </h4>
                <ul className="space-y-2">
                  {recipe.ingredientes_usados.map((item, idx) => (
                    <li key={idx} className="flex items-center gap-2.5 text-sm">
                      <span className="w-5 h-5 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-3 h-3 text-green-400" />
                      </span>
                      <span className="text-slate-200 font-medium">{item.nome}</span>
                      <span className="text-slate-500 ml-auto shrink-0">{item.quantidade}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {missingCount > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-amber-400 mb-3 flex items-center gap-1.5">
                    <Minus className="w-4 h-4" /> Precisa comprar
                  </h4>
                  <ul className="space-y-2">
                    {recipe.ingredientes_faltantes.map((item, idx) => (
                      <li key={idx} className="flex items-center gap-2.5 text-sm">
                        <span className="w-5 h-5 rounded-full bg-amber-500/20 border border-amber-500/30 flex items-center justify-center shrink-0">
                          <Minus className="w-3 h-3 text-amber-400" />
                        </span>
                        <span className="text-slate-400 font-medium">{item.nome}</span>
                        <span className="text-slate-500 ml-auto shrink-0">{item.quantidade}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Step by step */}
            <div>
              <h4 className="text-sm font-semibold text-slate-200 mb-4 flex items-center gap-1.5">
                <ChefHat className="w-4 h-4 text-brand-400" /> Modo de preparo
              </h4>
              <ol className="space-y-3">
                {recipe.modo_preparo.map((step, idx) => (
                  <li key={idx} className="flex gap-3">
                    <span className="shrink-0 w-6 h-6 rounded-full bg-brand-500/20 border border-brand-500/30
                                     text-brand-400 text-xs flex items-center justify-center font-bold mt-0.5">
                      {idx + 1}
                    </span>
                    <span className="text-sm text-slate-300 leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Tip */}
            {recipe.observacoes && (
              <div className="flex items-start gap-3 p-4 rounded-xl bg-brand-500/10 border border-brand-500/20">
                <Star className="w-4 h-4 text-brand-400 shrink-0 mt-0.5" />
                <p className="text-xs text-slate-300 leading-relaxed">
                  <span className="text-brand-400 font-semibold">Dica do chef: </span>
                  {recipe.observacoes}
                </p>
              </div>
            )}

            {/* CTAs */}
            <div className="space-y-2">
              {missingCount > 0 && (
                <button
                  onClick={handleAddMissingToList}
                  disabled={addingToList}
                  className="btn-secondary w-full py-2.5 flex items-center justify-center gap-2 text-sm"
                >
                  <ShoppingCart className="w-4 h-4" />
                  {addingToList ? "Adicionando..." : `Adicionar ${missingCount} faltante${missingCount !== 1 ? "s" : ""} à lista de compras`}
                </button>
              )}
              {onUseRecipe && (
                <button
                  onClick={() => onUseRecipe(recipe)}
                  className="btn-primary w-full py-3 flex items-center justify-center gap-2 text-base"
                >
                  🍳 Vou fazer essa receita!
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
