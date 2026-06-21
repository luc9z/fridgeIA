"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, ShoppingCart, Check, Sparkles, PackageCheck } from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/layout/navbar";
import { IngredientForm } from "@/components/ingredients/ingredient-form";
import type { ShoppingItem, IngredientCategory } from "@/types";
import { cn } from "@/lib/utils";

export default function ComprasPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [items, setItems]   = useState<ShoppingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [newItem, setNewItem] = useState("");
  const [buying, setBuying]   = useState<ShoppingItem | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
  }, [status, router]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res  = await fetch("/api/shopping");
      const data = await res.json();
      setItems(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (session) load(); }, [session, load]);

  async function addItem() {
    if (!newItem.trim()) return;
    setNewItem("");
    await fetch("/api/shopping", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ name: newItem.trim() }),
    });
    load();
  }

  async function toggle(item: ShoppingItem) {
    setItems((prev) => prev.map((i) => i.id === item.id ? { ...i, checked: !i.checked } : i));
    await fetch(`/api/shopping/${item.id}`, {
      method:  "PATCH",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ checked: !item.checked }),
    });
  }

  async function remove(id: string) {
    await fetch(`/api/shopping/${id}`, { method: "DELETE" });
    load();
  }

  // "Comprei" → abre form pré-preenchido; ao salvar, remove da lista
  async function handleBought() {
    if (!buying) return;
    await fetch(`/api/shopping/${buying.id}`, { method: "DELETE" });
    setBuying(null);
    toast.success("✅ Movido para o estoque!");
    load();
  }

  async function clearChecked() {
    await fetch("/api/shopping?checked=1", { method: "DELETE" });
    toast.success("Itens comprados removidos");
    load();
  }

  const pending = items.filter((i) => !i.checked);
  const done    = items.filter((i) => i.checked);

  return (
    <>
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 pt-24 pb-28 md:pb-10">

        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-brand-500/20 border border-brand-500/30 flex items-center justify-center">
            <ShoppingCart className="w-5 h-5 text-brand-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Lista de Compras</h1>
            <p className="text-xs text-slate-500">
              {pending.length} para comprar{done.length > 0 && ` · ${done.length} no carrinho`}
            </p>
          </div>
        </div>

        {/* Add bar */}
        <div className="flex gap-2 mb-6">
          <input
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") addItem(); }}
            placeholder="Adicionar item à lista..."
            className="input-field flex-1"
          />
          <button onClick={addItem} className="btn-primary px-4">
            <Plus className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <div className="text-center py-16 text-slate-500">Carregando...</div>
        ) : items.length === 0 ? (
          <div className="text-center py-16 glass-card">
            <div className="text-5xl mb-3">🛒</div>
            <p className="text-slate-400 font-medium mb-1">Lista vazia</p>
            <p className="text-slate-500 text-sm">
              Adicione itens manualmente ou gere receitas — os ingredientes faltantes vêm parar aqui.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Pending */}
            {pending.length > 0 && (
              <div className="space-y-2">
                {pending.map((item) => (
                  <ShoppingRow key={item.id} item={item} onToggle={toggle} onRemove={remove} onBuy={setBuying} />
                ))}
              </div>
            )}

            {/* Done */}
            {done.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">No carrinho ({done.length})</p>
                  <button onClick={clearChecked} className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1">
                    <Trash2 className="w-3 h-3" /> Limpar comprados
                  </button>
                </div>
                <div className="space-y-2">
                  {done.map((item) => (
                    <ShoppingRow key={item.id} item={item} onToggle={toggle} onRemove={remove} onBuy={setBuying} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Form pré-preenchido ao clicar "Comprei" */}
      {buying && (
        <IngredientForm
          prefill={{
            name:     buying.name,
            category: buying.category as IngredientCategory,
          }}
          onClose={() => setBuying(null)}
          onSaved={handleBought}
        />
      )}
    </>
  );
}

function ShoppingRow({
  item, onToggle, onRemove, onBuy,
}: {
  item: ShoppingItem;
  onToggle: (i: ShoppingItem) => void;
  onRemove: (id: string) => void;
  onBuy: (i: ShoppingItem) => void;
}) {
  return (
    <div className={cn(
      "glass-card p-3 flex items-center gap-3 transition-all",
      item.checked && "opacity-50",
    )}>
      <button
        onClick={() => onToggle(item)}
        className={cn(
          "w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition-all",
          item.checked
            ? "bg-brand-500 border-brand-500"
            : "border-surface-border hover:border-brand-500",
        )}
      >
        {item.checked && <Check className="w-4 h-4 text-white" />}
      </button>

      <div className="flex-1 min-w-0">
        <p className={cn("font-medium text-slate-100", item.checked && "line-through text-slate-500")}>
          {item.name}
        </p>
        {item.quantity && <p className="text-xs text-slate-500">{item.quantity}</p>}
      </div>

      {item.source === "RECEITA" && (
        <span className="text-[10px] text-brand-400 bg-brand-500/10 px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0">
          <Sparkles className="w-2.5 h-2.5" /> receita
        </span>
      )}

      <button
        onClick={() => onBuy(item)}
        title="Comprei — mover para o estoque"
        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-green-500/15 border border-green-500/30
                   text-green-400 text-xs font-semibold hover:bg-green-500/25 transition-colors shrink-0"
      >
        <PackageCheck className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Comprei</span>
      </button>

      <button
        onClick={() => onRemove(item.id)}
        className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors shrink-0"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
