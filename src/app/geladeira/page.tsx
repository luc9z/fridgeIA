"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Search, SlidersHorizontal, Sparkles } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { IngredientCard } from "@/components/ingredients/ingredient-card";
import { IngredientForm } from "@/components/ingredients/ingredient-form";
import { QuickAddModal } from "@/components/ingredients/quick-add-modal";
import type { Ingredient, IngredientCategory, StorageLocation } from "@/types";
import { CATEGORY_LABELS_PLAIN, STORAGE_LABELS, STORAGE_ICONS } from "@/types";
import { getExpiryStatus } from "@/lib/utils";

const STORAGE_KEYS  = ["GELADEIRA", "FREEZER", "ARMARIO", "DESPENSA"] as const;
const CATEGORY_KEYS = Object.keys(CATEGORY_LABELS_PLAIN) as IngredientCategory[];

function EstoqueContent() {
  const { data: session, status } = useSession();
  const router       = useRouter();
  const searchParams = useSearchParams();

  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading]         = useState(true);
  const [showForm, setShowForm]       = useState(false);
  const [showQuick, setShowQuick]     = useState(false);
  const [editing, setEditing]         = useState<Ingredient | null>(null);
  const [search, setSearch]           = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterStorage, setFilterStorage]   = useState("");
  const [filterExpiry, setFilterExpiry]     = useState("");

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
  }, [status, router]);

  useEffect(() => {
    if (searchParams.get("new") === "1")   setShowForm(true);
    if (searchParams.get("quick") === "1") setShowQuick(true);
    const f = searchParams.get("filter");
    if (f) setFilterExpiry(f);
  }, [searchParams]);

  const loadIngredients = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterCategory) params.set("category", filterCategory);
      if (filterStorage)  params.set("storage",  filterStorage);
      if (search)         params.set("search",   search);

      const res  = await fetch(`/api/ingredients?${params}`);
      const data = await res.json();
      setIngredients(data);
    } finally {
      setLoading(false);
    }
  }, [filterCategory, filterStorage, search]);

  useEffect(() => { if (session) loadIngredients(); }, [session, loadIngredients]);

  const filtered = ingredients.filter((i) => {
    if (filterExpiry === "expiring") return getExpiryStatus(i.expiryDate) === "expiring";
    if (filterExpiry === "expired")  return getExpiryStatus(i.expiryDate) === "expired";
    if (filterExpiry === "fresh")    return getExpiryStatus(i.expiryDate) === "fresh";
    return true;
  });

  const storageGroups = STORAGE_KEYS.map((s) => ({
    key:   s,
    label: STORAGE_LABELS[s],
    icon:  STORAGE_ICONS[s],
    items: filtered.filter((i) => i.storage === s),
  }));

  const expiring = ingredients.filter((i) => getExpiryStatus(i.expiryDate) === "expiring").length;
  const expired  = ingredients.filter((i) => getExpiryStatus(i.expiryDate) === "expired").length;

  return (
    <>
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 pt-24 pb-28 md:pb-10">

        {/* Header */}
        <div className="flex items-start justify-between mb-6 gap-4">
          <div>
            <h1 className="text-2xl font-bold">📦 Meu Estoque</h1>
            <p className="text-sm text-slate-400 mt-0.5">
              {filtered.length} item{filtered.length !== 1 ? "s" : ""}
              {expiring > 0 && <span className="text-amber-400 ml-2">· {expiring} vencendo</span>}
              {expired  > 0 && <span className="text-red-400   ml-2">· {expired} vencido{expired !== 1 ? "s" : ""}</span>}
            </p>
          </div>

          {/* Add buttons */}
          <div className="flex gap-2 shrink-0">
            <button
              onClick={() => setShowQuick(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-500/15 border border-brand-500/30
                         text-brand-300 text-sm font-semibold hover:bg-brand-500/25 transition-all duration-200 active:scale-95"
            >
              <Sparkles className="w-4 h-4" />
              <span className="hidden sm:inline">Adicionar com IA</span>
              <span className="sm:hidden">IA</span>
            </button>
            <button
              onClick={() => { setEditing(null); setShowForm(true); }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-card border border-surface-border
                         text-slate-300 text-sm font-semibold hover:border-slate-500 transition-all duration-200 active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Manual</span>
            </button>
          </div>
        </div>

        {/* Quick add banner (if empty) */}
        {ingredients.length === 0 && !loading && (
          <div
            onClick={() => setShowQuick(true)}
            className="mb-6 p-5 rounded-2xl border border-dashed border-brand-500/40 bg-brand-500/5
                       flex items-center gap-4 cursor-pointer hover:border-brand-500/60 hover:bg-brand-500/10 transition-all"
          >
            <div className="w-12 h-12 rounded-2xl bg-brand-500/20 border border-brand-500/30 flex items-center justify-center text-2xl shrink-0">
              ✨
            </div>
            <div>
              <p className="font-bold text-brand-300">Adicionar tudo de uma vez com IA</p>
              <p className="text-sm text-slate-400 mt-0.5">
                Digite o que comprou — "1 dúzia de ovos, 500g de queijo, 2L de leite" — e a IA organiza tudo.
              </p>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="glass-card p-4 mb-6 space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome..."
              className="input-field pl-9"
            />
          </div>

          <div className="flex gap-2 flex-wrap items-center">
            <SlidersHorizontal className="w-4 h-4 text-slate-500 shrink-0" />

            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="input-field flex-1 min-w-[130px] py-1.5 text-sm"
            >
              <option value="">Todas categorias</option>
              {CATEGORY_KEYS.map((k) => (
                <option key={k} value={k}>{CATEGORY_LABELS_PLAIN[k]}</option>
              ))}
            </select>

            <select
              value={filterStorage}
              onChange={(e) => setFilterStorage(e.target.value)}
              className="input-field flex-1 min-w-[120px] py-1.5 text-sm"
            >
              <option value="">Todos os locais</option>
              {STORAGE_KEYS.map((k) => (
                <option key={k} value={k}>{STORAGE_ICONS[k]} {STORAGE_LABELS[k]}</option>
              ))}
            </select>

            <select
              value={filterExpiry}
              onChange={(e) => setFilterExpiry(e.target.value)}
              className="input-field flex-1 min-w-[140px] py-1.5 text-sm"
            >
              <option value="">Qualquer validade</option>
              <option value="expiring">⚠️ Vencendo em breve</option>
              <option value="expired">🗑️ Vencidos</option>
              <option value="fresh">✅ Em bom estado</option>
            </select>
          </div>
        </div>

        {/* List */}
        {loading ? (
          <div className="text-center py-16 text-slate-500">Carregando estoque...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 glass-card">
            <div className="text-5xl mb-3">📭</div>
            <p className="text-slate-400 font-medium mb-1">Nenhum item encontrado</p>
            <p className="text-slate-500 text-sm mb-4">Tente ajustar os filtros ou adicione novos itens</p>
            <button
              onClick={() => setShowQuick(true)}
              className="btn-primary inline-flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" /> Adicionar com IA
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {storageGroups.filter((g) => g.items.length > 0).map((group) => (
              <div key={group.key}>
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-lg">{group.icon}</span>
                  <h2 className="text-sm font-semibold text-slate-400">{group.label}</h2>
                  <span className="text-xs text-slate-600 bg-surface-card border border-surface-border px-2 py-0.5 rounded-full">
                    {group.items.length}
                  </span>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {group.items.map((i) => (
                    <IngredientCard
                      key={i.id}
                      ingredient={i}
                      onEdit={(item) => { setEditing(item); setShowForm(true); }}
                      onDeleted={loadIngredients}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {showForm && (
        <IngredientForm
          editing={editing}
          onClose={() => { setShowForm(false); setEditing(null); }}
          onSaved={loadIngredients}
        />
      )}

      {showQuick && (
        <QuickAddModal
          onClose={() => setShowQuick(false)}
          onSaved={loadIngredients}
        />
      )}
    </>
  );
}

export default function EstoquePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-brand-400 text-4xl animate-bounce">📦</div>
      </div>
    }>
      <EstoqueContent />
    </Suspense>
  );
}
