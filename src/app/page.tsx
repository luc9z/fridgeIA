"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Refrigerator, ChefHat, Plus, AlertTriangle, Package, Zap,
  Flame, Clock, TrendingUp, ArrowRight,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import type { Ingredient } from "@/types";
import { getExpiryStatus, daysUntilExpiry, formatDate } from "@/lib/utils";
import { STORAGE_ICONS, CATEGORY_LABELS_PLAIN, UNIT_LABELS, MEAL_EMOJIS, MEAL_LABELS } from "@/types";
import type { MealType } from "@/types";

const QUICK_MEALS: { key: MealType; bg: string; border: string; text: string }[] = [
  { key: "CAFE_MANHA", bg: "bg-amber-500/10",  border: "border-amber-500/30",  text: "text-amber-300"  },
  { key: "ALMOCO",     bg: "bg-green-500/10",   border: "border-green-500/30",   text: "text-green-300"  },
  { key: "CAFE_TARDE", bg: "bg-orange-500/10",  border: "border-orange-500/30",  text: "text-orange-300" },
  { key: "JANTA",      bg: "bg-indigo-500/10",  border: "border-indigo-500/30",  text: "text-indigo-300" },
];

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(true);
  const [nutrition, setNutrition] = useState<{ consumed: number; goal: number | null } | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
  }, [status, router]);

  useEffect(() => {
    if (session) {
      fetch("/api/ingredients")
        .then((r) => r.json())
        .then((data) => { setIngredients(data); setLoading(false); })
        .catch(() => setLoading(false));
      fetch("/api/nutrition/today")
        .then((r) => r.json())
        .then((data) => setNutrition(data))
        .catch(() => {});
    }
  }, [session]);

  if (status === "loading" || loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3">
        <div className="text-5xl animate-bounce">🧊</div>
        <p className="text-slate-500 text-sm">Carregando...</p>
      </div>
    );
  }

  const expiring = ingredients.filter((i) => getExpiryStatus(i.expiryDate) === "expiring");
  const expired  = ingredients.filter((i) => getExpiryStatus(i.expiryDate) === "expired");
  const total    = ingredients.length;
  const firstName = session?.user?.name?.split(" ")[0] ?? "Chef";

  const greetingHour = new Date().getHours();
  const greeting = greetingHour < 12 ? "Bom dia" : greetingHour < 18 ? "Boa tarde" : "Boa noite";

  return (
    <>
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 pt-24 pb-28 md:pb-10">

        {/* Hero greeting */}
        <div className="relative mb-8 p-6 rounded-2xl overflow-hidden border border-brand-500/20 bg-gradient-to-br from-brand-500/10 via-surface-card to-surface-card">
          <div className="absolute top-0 right-0 text-[120px] opacity-5 leading-none select-none pointer-events-none">🍳</div>
          <p className="text-sm text-brand-400 font-medium mb-1">{greeting}, {firstName}! 👋</p>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-100 mb-2">
            O que vamos cozinhar hoje?
          </h1>
          <p className="text-slate-400 text-sm">
            {total === 0
              ? "Cadastre seus ingredientes e a IA sugere as melhores receitas."
              : `Você tem ${total} iten${total !== 1 ? "s" : ""} disponíveis. Deixa a IA trabalhar!`}
          </p>
          <Link
            href="/receitas"
            className="mt-4 inline-flex items-center gap-2 btn-primary"
          >
            <Zap className="w-4 h-4" />
            Gerar receita com IA
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
          <div className="glass-card p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-500/20 flex items-center justify-center text-xl">📦</div>
            <div>
              <p className="text-xl font-bold">{total}</p>
              <p className="text-xs text-slate-500">Ingredientes</p>
            </div>
          </div>
          <div className="glass-card p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center text-xl">⚠️</div>
            <div>
              <p className="text-xl font-bold text-amber-400">{expiring.length}</p>
              <p className="text-xs text-slate-500">Vencendo logo</p>
            </div>
          </div>
          <div className="glass-card p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-500/20 flex items-center justify-center text-xl">🗑️</div>
            <div>
              <p className="text-xl font-bold text-red-400">{expired.length}</p>
              <p className="text-xs text-slate-500">Vencidos</p>
            </div>
          </div>
          <div className="glass-card p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-green-500/20 flex items-center justify-center text-xl">✅</div>
            <div>
              <p className="text-xl font-bold text-green-400">{total - expired.length}</p>
              <p className="text-xs text-slate-500">Ok para usar</p>
            </div>
          </div>
        </div>

        {/* Calorie progress (when goal is set) */}
        {nutrition?.goal ? (
          <div className="glass-card p-5 mb-8">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                <Flame className="w-4 h-4 text-orange-400" /> Calorias de hoje
              </h2>
              <span className="text-sm">
                <span className="font-bold text-slate-100">{nutrition.consumed}</span>
                <span className="text-slate-500"> / {nutrition.goal} kcal</span>
              </span>
            </div>
            <div className="h-3 rounded-full bg-surface-hover overflow-hidden">
              <div
                className={`h-3 rounded-full transition-all duration-700 ${
                  nutrition.consumed > nutrition.goal
                    ? "bg-gradient-to-r from-amber-500 to-red-500"
                    : "bg-gradient-to-r from-brand-600 to-brand-400"
                }`}
                style={{ width: `${Math.min(100, (nutrition.consumed / nutrition.goal) * 100)}%` }}
              />
            </div>
            <p className="text-xs text-slate-500 mt-2">
              {nutrition.consumed === 0
                ? "Nenhuma refeição registrada hoje. Use uma receita para contabilizar."
                : nutrition.consumed > nutrition.goal
                ? `Você passou ${nutrition.consumed - nutrition.goal} kcal da meta.`
                : `Faltam ${nutrition.goal - nutrition.consumed} kcal para a meta.`}
            </p>
          </div>
        ) : null}

        {/* Quick meal shortcuts */}
        <div className="mb-8">
          <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
            <Flame className="w-4 h-4 text-brand-400" /> Gerar receita rápida
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {QUICK_MEALS.map(({ key, bg, border, text }) => (
              <Link
                key={key}
                href={`/receitas?meal=${key}`}
                className={`${bg} border ${border} rounded-2xl p-4 flex flex-col items-center gap-2
                           hover:scale-105 transition-all duration-200 active:scale-100 group`}
              >
                <span className="text-3xl group-hover:scale-110 transition-transform duration-200">
                  {MEAL_EMOJIS[key]}
                </span>
                <span className={`text-sm font-semibold ${text}`}>{MEAL_LABELS[key]}</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Expiry alerts */}
          {(expiring.length > 0 || expired.length > 0) && (
            <div className="glass-card p-5">
              <h2 className="font-bold mb-4 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                Alertas de validade
                <span className="ml-auto text-xs text-slate-500 font-normal">use com prioridade</span>
              </h2>
              <div className="space-y-2">
                {[
                  ...expired.map((i) => ({ ...i, _status: "expired" as const })),
                  ...expiring.map((i) => ({ ...i, _status: "expiring" as const })),
                ].slice(0, 6).map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between p-3 rounded-xl ${
                      item._status === "expired"
                        ? "bg-red-500/10 border border-red-500/20"
                        : "bg-amber-500/10 border border-amber-500/20"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-base">{STORAGE_ICONS[item.storage as keyof typeof STORAGE_ICONS]}</span>
                      <span className="text-sm font-medium truncate">{item.name}</span>
                    </div>
                    <span className={`text-xs shrink-0 ml-2 ${item._status === "expired" ? "text-red-400" : "text-amber-400"}`}>
                      {item._status === "expired"
                        ? `Venceu ${formatDate(item.expiryDate)}`
                        : `${daysUntilExpiry(item.expiryDate)}d restantes`}
                    </span>
                  </div>
                ))}
              </div>
              {expiring.length + expired.length > 6 && (
                <Link href="/geladeira?filter=expiring" className="text-xs text-brand-400 mt-3 block text-center hover:text-brand-300">
                  Ver todos os alertas →
                </Link>
              )}
            </div>
          )}

          {/* Recently added */}
          {total > 0 && (
            <div className="glass-card p-5">
              <h2 className="font-bold mb-4 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-brand-400" />
                Últimos adicionados
                <Link href="/geladeira" className="ml-auto text-xs text-brand-400 hover:text-brand-300 font-normal">
                  Ver todos →
                </Link>
              </h2>
              <div className="space-y-2">
                {[...ingredients].reverse().slice(0, 6).map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-3 rounded-xl bg-surface/50 border border-surface-border hover:border-brand-500/20 transition-colors">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-base">{STORAGE_ICONS[item.storage as keyof typeof STORAGE_ICONS]}</span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{item.name}</p>
                        <p className="text-[11px] text-slate-500">{CATEGORY_LABELS_PLAIN[item.category as keyof typeof CATEGORY_LABELS_PLAIN]}</p>
                      </div>
                    </div>
                    <span className="text-xs text-slate-400 shrink-0 ml-2">
                      {item.quantity} {UNIT_LABELS[item.unit as keyof typeof UNIT_LABELS] ?? item.unit}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick actions */}
          <div className={`grid grid-cols-2 gap-3 ${total > 0 ? "md:col-span-2" : "md:col-span-2"}`}>
            <Link
              href="/geladeira"
              className="glass-card p-5 flex items-center gap-4 hover:border-green-500/40 transition-all duration-200 group"
            >
              <div className="w-12 h-12 rounded-2xl bg-green-500/15 border border-green-500/25 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
                ➕
              </div>
              <div>
                <p className="font-bold text-slate-100">Adicionar item</p>
                <p className="text-xs text-slate-500 mt-0.5">Geladeira, freezer ou armário</p>
              </div>
            </Link>
            <Link
              href="/geladeira"
              className="glass-card p-5 flex items-center gap-4 hover:border-sky-500/40 transition-all duration-200 group"
            >
              <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-500/25 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
                🧊
              </div>
              <div>
                <p className="font-bold text-slate-100">Ver estoque</p>
                <p className="text-xs text-slate-500 mt-0.5">{total} iten{total !== 1 ? "s" : ""} cadastrado{total !== 1 ? "s" : ""}</p>
              </div>
            </Link>
          </div>

          {/* Empty state */}
          {total === 0 && (
            <div className="md:col-span-2 glass-card p-10 text-center">
              <div className="text-6xl mb-4">🛒</div>
              <h3 className="font-bold text-xl mb-2">Comece cadastrando seus ingredientes</h3>
              <p className="text-slate-400 text-sm mb-6 max-w-sm mx-auto">
                Adicione o que tem na geladeira, freezer, armário e despensa. A IA analisa tudo e sugere as melhores receitas da culinária brasileira.
              </p>
              <Link href="/geladeira" className="btn-primary inline-flex items-center gap-2 text-base px-6 py-3">
                <Plus className="w-5 h-5" /> Cadastrar primeiro ingrediente
              </Link>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
