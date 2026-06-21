"use client";

import { useState } from "react";
import {
  X, ChefHat, CheckCircle2, Loader2, Lightbulb, Clock,
  ChevronLeft, ChevronRight, Sparkles, Zap,
} from "lucide-react";
import { toast } from "sonner";
import type { RecipeSuggestion } from "@/types";
import { cn } from "@/lib/utils";

interface Step { titulo: string; descricao: string; dica?: string; tempo?: string }

interface Props {
  recipe:   RecipeSuggestion;
  onClose:  () => void;
  onFinish: () => void; // dá baixa no estoque
}

type Phase = "choose" | "loading" | "guided" | "done";

export function CookingMode({ recipe, onClose, onFinish }: Props) {
  const [phase, setPhase]   = useState<Phase>("choose");
  const [steps, setSteps]   = useState<Step[]>([]);
  const [current, setCurrent] = useState(0);
  const [finishing, setFinishing] = useState(false);

  async function startGuided() {
    setPhase("loading");
    try {
      const res  = await fetch("/api/ai/recipe-steps", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ recipe }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      if (!data.passos?.length) throw new Error("Sem passos");
      setSteps(data.passos);
      setCurrent(0);
      setPhase("guided");
    } catch {
      // Fallback: usa o modo_preparo básico que já veio na receita
      const fallback = (recipe.modo_preparo ?? []).map((p, i) => ({
        titulo: `Passo ${i + 1}`, descricao: p,
      }));
      if (fallback.length) {
        setSteps(fallback);
        setCurrent(0);
        setPhase("guided");
        toast.message("Mostrando o preparo resumido");
      } else {
        toast.error("Não foi possível carregar o passo a passo");
        setPhase("choose");
      }
    }
  }

  async function finish() {
    setFinishing(true);
    await onFinish();
    setFinishing(false);
    setPhase("done");
  }

  const isLast = current === steps.length - 1;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm">
      <div className="glass-card w-full sm:max-w-lg flex flex-col animate-slide-up rounded-t-3xl sm:rounded-2xl max-h-[92vh]">

        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-4 shrink-0 border-b border-surface-border/50">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-brand-500/20 border border-brand-500/30 flex items-center justify-center shrink-0">
              <ChefHat className="w-4 h-4 text-brand-400" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-slate-500 uppercase tracking-wide">Modo cozinha</p>
              <h2 className="font-bold leading-tight truncate">{recipe.nome}</h2>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-xl hover:bg-surface-hover flex items-center justify-center text-slate-400 shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* PHASE: choose */}
        {phase === "choose" && (
          <div className="p-5 space-y-3">
            <p className="text-slate-400 text-sm text-center mb-4">Como você quer preparar?</p>

            <button
              onClick={startGuided}
              className="w-full p-5 rounded-2xl border border-brand-500/40 bg-brand-500/10 hover:bg-brand-500/15
                         transition-all text-left flex items-center gap-4 active:scale-[0.98]"
            >
              <span className="text-3xl shrink-0">👨‍🍳</span>
              <div>
                <p className="font-bold text-brand-200">Me ensina passo a passo</p>
                <p className="text-xs text-slate-400 mt-0.5">A IA explica em detalhes, um passo de cada vez</p>
              </div>
            </button>

            <button
              onClick={finish}
              disabled={finishing}
              className="w-full p-5 rounded-2xl border border-surface-border bg-surface/50 hover:border-slate-500
                         transition-all text-left flex items-center gap-4 active:scale-[0.98]"
            >
              <span className="text-3xl shrink-0">✅</span>
              <div>
                <p className="font-bold text-slate-200">Já sei fazer</p>
                <p className="text-xs text-slate-500 mt-0.5">Pular direto e dar baixa no estoque</p>
              </div>
            </button>
          </div>
        )}

        {/* PHASE: loading */}
        {phase === "loading" && (
          <div className="p-10 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-brand-400" />
            <p className="text-slate-400 text-sm">Preparando o passo a passo...</p>
            <p className="text-slate-600 text-xs">Explicação detalhada pra você</p>
          </div>
        )}

        {/* PHASE: guided */}
        {phase === "guided" && steps.length > 0 && (
          <>
            {/* Progress */}
            <div className="px-5 pt-4 shrink-0">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-brand-400">
                  Passo {current + 1} de {steps.length}
                </span>
                <span className="text-xs text-slate-500">{Math.round(((current + 1) / steps.length) * 100)}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-surface-hover">
                <div
                  className="h-1.5 rounded-full bg-brand-500 transition-all duration-500"
                  style={{ width: `${((current + 1) / steps.length) * 100}%` }}
                />
              </div>
            </div>

            {/* Step content */}
            <div className="flex-1 overflow-y-auto px-5 py-5">
              <div className="flex items-start gap-3 mb-4">
                <span className="shrink-0 w-9 h-9 rounded-full bg-brand-500/20 border border-brand-500/40
                                 text-brand-400 font-bold flex items-center justify-center">
                  {current + 1}
                </span>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-slate-100 leading-tight">{steps[current].titulo}</h3>
                  {steps[current].tempo && (
                    <span className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                      <Clock className="w-3 h-3" /> {steps[current].tempo}
                    </span>
                  )}
                </div>
              </div>

              <p className="text-slate-300 leading-relaxed text-[15px]">{steps[current].descricao}</p>

              {steps[current].dica && (
                <div className="flex items-start gap-2.5 mt-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                  <Lightbulb className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <p className="text-xs text-amber-200/90 leading-relaxed">{steps[current].dica}</p>
                </div>
              )}
            </div>

            {/* Nav */}
            <div className="px-5 pb-6 pt-3 shrink-0 border-t border-surface-border/50 flex gap-3">
              <button
                onClick={() => setCurrent((c) => Math.max(0, c - 1))}
                disabled={current === 0}
                className={cn(
                  "px-4 py-3 rounded-2xl border border-surface-border text-slate-300 flex items-center gap-1 transition-all",
                  current === 0 ? "opacity-40 cursor-not-allowed" : "hover:bg-surface-hover active:scale-95",
                )}
              >
                <ChevronLeft className="w-4 h-4" /> Voltar
              </button>

              {isLast ? (
                <button
                  onClick={finish}
                  disabled={finishing}
                  className="btn-primary flex-1 py-3 flex items-center justify-center gap-2"
                >
                  {finishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  Concluir e dar baixa
                </button>
              ) : (
                <button
                  onClick={() => setCurrent((c) => Math.min(steps.length - 1, c + 1))}
                  className="btn-primary flex-1 py-3 flex items-center justify-center gap-1"
                >
                  Próximo <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </>
        )}

        {/* PHASE: done */}
        {phase === "done" && (
          <div className="p-10 flex flex-col items-center justify-center gap-3 text-center">
            <div className="text-6xl mb-2">🎉</div>
            <h3 className="font-bold text-xl">Bom apetite!</h3>
            <p className="text-slate-400 text-sm">Os ingredientes foram descontados do seu estoque.</p>
            <button onClick={onClose} className="btn-primary mt-3 px-6 py-2.5">Fechar</button>
          </div>
        )}
      </div>
    </div>
  );
}
