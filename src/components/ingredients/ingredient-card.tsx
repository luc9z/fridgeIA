"use client";

import { Pencil, Trash2, AlertTriangle, PackageX } from "lucide-react";
import { toast } from "sonner";
import type { Ingredient } from "@/types";
import {
  CATEGORY_LABELS_PLAIN, UNIT_LABELS, STORAGE_ICONS, CATEGORY_COLORS,
} from "@/types";
import { cn, getExpiryStatus, daysUntilExpiry, formatDate } from "@/lib/utils";

interface Props {
  ingredient: Ingredient;
  onEdit: (i: Ingredient) => void;
  onDeleted: () => void;
}

export function IngredientCard({ ingredient: i, onEdit, onDeleted }: Props) {
  const expiryStatus = getExpiryStatus(i.expiryDate);
  const days         = daysUntilExpiry(i.expiryDate);

  async function handleDelete() {
    if (!confirm(`Remover "${i.name}"?`)) return;
    try {
      const res = await fetch(`/api/ingredients/${i.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.success(`"${i.name}" removido`);
      onDeleted();
    } catch {
      toast.error("Erro ao remover");
    }
  }

  const catColor = CATEGORY_COLORS[i.category as keyof typeof CATEGORY_COLORS] ?? "bg-slate-500/20 text-slate-300 border-slate-500/30";

  return (
    <div
      className={cn(
        "glass-card p-4 flex flex-col gap-3 transition-all duration-200 hover:border-brand-500/30 hover:shadow-lg hover:shadow-brand-500/5",
        expiryStatus === "expired"  && "border-red-500/40   bg-red-500/5",
        expiryStatus === "expiring" && "border-amber-500/40 bg-amber-500/5",
      )}
    >
      {/* Top row */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1.5">
            <span className="text-lg">{STORAGE_ICONS[i.storage as keyof typeof STORAGE_ICONS]}</span>
            <h3 className="font-semibold text-slate-100 truncate">{i.name}</h3>
          </div>
          <span className={cn("text-[11px] px-2 py-0.5 rounded-full border", catColor)}>
            {CATEGORY_LABELS_PLAIN[i.category as keyof typeof CATEGORY_LABELS_PLAIN] ?? i.category}
          </span>
        </div>

        <div className="flex gap-1 shrink-0">
          <button
            onClick={() => onEdit(i)}
            className="p-1.5 hover:bg-surface-hover rounded-lg transition-colors text-slate-500 hover:text-brand-400"
            title="Editar"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleDelete}
            className="p-1.5 hover:bg-red-500/10 rounded-lg transition-colors text-slate-500 hover:text-red-400"
            title="Remover"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Quantity */}
      <div className="flex items-center justify-between">
        <span className="text-sm font-bold text-slate-200">
          {i.quantity} <span className="font-normal text-slate-400">{UNIT_LABELS[i.unit as keyof typeof UNIT_LABELS] ?? i.unit}</span>
        </span>
      </div>

      {/* Expiry badge */}
      {i.expiryDate && (
        <div>
          {expiryStatus === "expired" && (
            <span className="badge-expired flex items-center gap-1 w-fit">
              <PackageX className="w-3 h-3" /> Venceu em {formatDate(i.expiryDate)}
            </span>
          )}
          {expiryStatus === "expiring" && (
            <span className="badge-expiring flex items-center gap-1 w-fit">
              <AlertTriangle className="w-3 h-3" />
              Vence em {days === 0 ? "hoje!" : `${days}d`} — {formatDate(i.expiryDate)}
            </span>
          )}
          {expiryStatus === "fresh" && (
            <span className="badge-fresh w-fit">
              ✓ Válido até {formatDate(i.expiryDate)}
            </span>
          )}
        </div>
      )}

      {i.notes && (
        <p className="text-xs text-slate-500 leading-relaxed border-t border-surface-border pt-2">{i.notes}</p>
      )}
    </div>
  );
}
