"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { CalendarRange, Sparkles, Loader2, Flame } from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/layout/navbar";

interface Meal { tipo: string; nome: string; calorias: string }
interface DayPlan { dia: string; refeicoes: Meal[] }

const MEAL_EMOJI: Record<string, string> = {
  "café da manhã": "☀️", "almoço": "🍽️", "café da tarde": "☕", "janta": "🌙",
};

function emojiFor(tipo: string): string {
  const t = tipo.toLowerCase();
  for (const key in MEAL_EMOJI) if (t.includes(key.split(" ")[1] ?? key)) return MEAL_EMOJI[key];
  if (t.includes("manhã") || t.includes("manha")) return "☀️";
  if (t.includes("almo"))  return "🍽️";
  if (t.includes("tarde")) return "☕";
  if (t.includes("jant"))  return "🌙";
  return "🍴";
}

export default function PlanejadorPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [plan, setPlan]       = useState<DayPlan[] | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
  }, [status, router]);

  // Restore last generated plan from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("fridgeia_weekplan");
    if (saved) { try { setPlan(JSON.parse(saved)); } catch {} }
  }, []);

  async function generate() {
    setLoading(true);
    try {
      const res  = await fetch("/api/ai/weekly-plan", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setPlan(data.plano);
      localStorage.setItem("fridgeia_weekplan", JSON.stringify(data.plano));
      toast.success("📅 Plano da semana gerado!");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Erro ao gerar plano");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 pt-24 pb-28 md:pb-10">

        <div className="flex items-start justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-500/20 border border-brand-500/30 flex items-center justify-center">
              <CalendarRange className="w-5 h-5 text-brand-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Planejador Semanal</h1>
              <p className="text-xs text-slate-500">Cardápio dos 7 dias gerado por IA</p>
            </div>
          </div>

          <button
            onClick={generate}
            disabled={loading}
            className="btn-primary flex items-center gap-2 shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span className="hidden sm:inline">{plan ? "Gerar novo" : "Gerar plano"}</span>
            <span className="sm:hidden">IA</span>
          </button>
        </div>

        {loading && (
          <div className="text-center py-20 glass-card">
            <Loader2 className="w-8 h-8 animate-spin text-brand-400 mx-auto mb-3" />
            <p className="text-slate-400">Montando seu cardápio da semana...</p>
            <p className="text-slate-600 text-xs mt-1">Isso pode levar alguns segundos</p>
          </div>
        )}

        {!loading && !plan && (
          <div className="text-center py-16 glass-card">
            <div className="text-6xl mb-4">📅</div>
            <h3 className="font-bold text-xl mb-2">Planeje sua semana inteira</h3>
            <p className="text-slate-400 text-sm max-w-sm mx-auto mb-6">
              A IA monta um cardápio completo de 7 dias com café da manhã, almoço, café da tarde e janta — usando seus ingredientes e preferências.
            </p>
            <button onClick={generate} className="btn-primary inline-flex items-center gap-2 px-6 py-3">
              <Sparkles className="w-5 h-5" /> Gerar plano da semana
            </button>
          </div>
        )}

        {!loading && plan && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {plan.map((day, idx) => (
              <div key={idx} className="glass-card p-4 animate-slide-up" style={{ animationDelay: `${idx * 40}ms` }}>
                <h2 className="font-bold text-brand-300 mb-3 pb-2 border-b border-surface-border">
                  {day.dia}
                </h2>
                <div className="space-y-3">
                  {day.refeicoes.map((meal, i) => (
                    <div key={i} className="flex gap-2.5">
                      <span className="text-lg leading-none mt-0.5 shrink-0">{emojiFor(meal.tipo)}</span>
                      <div className="min-w-0">
                        <p className="text-[11px] text-slate-500 uppercase tracking-wide">{meal.tipo}</p>
                        <p className="text-sm text-slate-200 font-medium leading-tight">{meal.nome}</p>
                        {meal.calorias && (
                          <p className="text-[11px] text-orange-400/80 flex items-center gap-1 mt-0.5">
                            <Flame className="w-2.5 h-2.5" /> {meal.calorias}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
