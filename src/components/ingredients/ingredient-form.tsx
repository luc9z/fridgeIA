"use client";

import { useState } from "react";
import { X, ArrowLeft, Check, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { DatePicker } from "@/components/ui/date-picker";
import type { Ingredient, IngredientCategory, MeasureUnit, StorageLocation } from "@/types";
import { cn } from "@/lib/utils";

/* ─── Config ─────────────────────────────────────────────── */

const CATEGORIES: { key: IngredientCategory; emoji: string; label: string }[] = [
  { key: "CARNE",     emoji: "🥩", label: "Carne"      },
  { key: "FRUTA",     emoji: "🍎", label: "Fruta"      },
  { key: "LEGUME",    emoji: "🥕", label: "Legume"     },
  { key: "VERDURA",   emoji: "🥬", label: "Verdura"    },
  { key: "LATICINIOS",emoji: "🧀", label: "Laticínio"  },
  { key: "GRAO",      emoji: "🌾", label: "Grão"       },
  { key: "PAO_MASSA", emoji: "🍞", label: "Pão/Massa"  },
  { key: "BEBIDA",    emoji: "🥤", label: "Bebida"     },
  { key: "TEMPERO",   emoji: "🧄", label: "Tempero"    },
  { key: "CONGELADO", emoji: "🧊", label: "Congelado"  },
  { key: "OUTRO",     emoji: "📦", label: "Outro"      },
];

const STORAGES: { key: StorageLocation; emoji: string; label: string; desc: string }[] = [
  { key: "GELADEIRA", emoji: "🧊", label: "Geladeira", desc: "Frescos e frios"       },
  { key: "FREEZER",   emoji: "❄️", label: "Freezer",   desc: "Carnes e congelados"  },
  { key: "ARMARIO",   emoji: "🗄️", label: "Armário",   desc: "Secos e enlatados"    },
  { key: "DESPENSA",  emoji: "📦", label: "Despensa",  desc: "Frutas e tubérculos"  },
];

const UNITS: { key: MeasureUnit; label: string; short: string }[] = [
  { key: "UNIDADE", label: "Unidade(s)",  short: "un"      },
  { key: "KG",      label: "Quilos",      short: "kg"      },
  { key: "GRAMAS",  label: "Gramas",      short: "g"       },
  { key: "LITROS",  label: "Litros",      short: "L"       },
  { key: "ML",      label: "Mililitros",  short: "ml"      },
  { key: "FATIAS",  label: "Fatias",      short: "fatias"  },
  { key: "PORCOES", label: "Porções",     short: "porções" },
];

// Smart default storage by category
const DEFAULT_STORAGE: Record<IngredientCategory, StorageLocation> = {
  CARNE:      "FREEZER",
  CONGELADO:  "FREEZER",
  FRUTA:      "DESPENSA",
  LEGUME:     "GELADEIRA",
  VERDURA:    "GELADEIRA",
  LATICINIOS: "GELADEIRA",
  BEBIDA:     "GELADEIRA",
  GRAO:       "ARMARIO",
  PAO_MASSA:  "ARMARIO",
  TEMPERO:    "ARMARIO",
  OUTRO:      "GELADEIRA",
};

// Smart default unit by category
const DEFAULT_UNIT: Record<IngredientCategory, MeasureUnit> = {
  CARNE:      "KG",
  FRUTA:      "UNIDADE",
  LEGUME:     "UNIDADE",
  VERDURA:    "UNIDADE",
  LATICINIOS: "UNIDADE",
  BEBIDA:     "LITROS",
  GRAO:       "KG",
  PAO_MASSA:  "UNIDADE",
  TEMPERO:    "GRAMAS",
  CONGELADO:  "GRAMAS",
  OUTRO:      "UNIDADE",
};

type Step = "name" | "category" | "storage" | "quantity" | "expiry";

const STEPS: Step[] = ["name", "category", "storage", "quantity", "expiry"];

const STEP_LABELS: Record<Step, string> = {
  name:     "Nome",
  category: "Categoria",
  storage:  "Local",
  quantity: "Quantidade",
  expiry:   "Validade",
};

interface Props {
  onClose: () => void;
  onSaved: () => void;
  editing?: Ingredient | null;
  prefill?: { name?: string; category?: IngredientCategory };
}

interface FormState {
  name:       string;
  category:   IngredientCategory | "";
  storage:    StorageLocation     | "";
  quantity:   string;
  unit:       MeasureUnit;
  expiryDate: string;
  notes:      string;
}

/* ─── Component ──────────────────────────────────────────── */

export function IngredientForm({ onClose, onSaved, editing, prefill }: Props) {
  // Se veio com nome pré-preenchido (da lista de compras), começa na categoria
  const [step, setStep] = useState<Step>(prefill?.name && !editing ? "category" : "name");
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<FormState>({
    name:       editing?.name       ?? prefill?.name     ?? "",
    category:   (editing?.category  ?? prefill?.category ?? "") as IngredientCategory | "",
    storage:    (editing?.storage   ?? "") as StorageLocation     | "",
    quantity:   editing ? String(editing.quantity) : "1",
    unit:       (editing?.unit      ?? "UNIDADE") as MeasureUnit,
    expiryDate: editing?.expiryDate ? editing.expiryDate.split("T")[0] : "",
    notes:      editing?.notes      ?? "",
  });

  const stepIdx    = STEPS.indexOf(step);
  const isEditing  = !!editing;

  function goNext() {
    const next = STEPS[stepIdx + 1];
    if (next) setStep(next);
  }

  function goBack() {
    const prev = STEPS[stepIdx - 1];
    if (prev) setStep(prev);
  }

  function pickCategory(key: IngredientCategory) {
    setForm((f) => ({
      ...f,
      category: key,
      storage:  f.storage || DEFAULT_STORAGE[key],
      unit:     DEFAULT_UNIT[key],
    }));
    setTimeout(goNext, 160);
  }

  function pickStorage(key: StorageLocation) {
    setForm((f) => ({ ...f, storage: key }));
    setTimeout(goNext, 160);
  }

  async function handleSave() {
    if (!form.name || !form.category || !form.storage) {
      toast.error("Preencha todos os campos");
      return;
    }
    setSaving(true);
    try {
      const url    = editing ? `/api/ingredients/${editing.id}` : "/api/ingredients";
      const method = editing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name:       form.name.trim(),
          category:   form.category,
          quantity:   parseFloat(form.quantity) || 1,
          unit:       form.unit,
          expiryDate: form.expiryDate || null,
          storage:    form.storage,
          notes:      form.notes,
        }),
      });

      if (!res.ok) throw new Error();
      toast.success(editing ? "✅ Ingrediente atualizado!" : "✅ Ingrediente adicionado!");
      onSaved();
      onClose();
    } catch {
      toast.error("Erro ao salvar");
      setSaving(false);
    }
  }

  const canProceed: Record<Step, boolean> = {
    name:     form.name.trim().length > 0,
    category: !!form.category,
    storage:  !!form.storage,
    quantity: parseFloat(form.quantity) > 0,
    expiry:   true, // always optional
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-sm">
      <div className="glass-card w-full sm:max-w-md flex flex-col animate-slide-up rounded-t-3xl sm:rounded-2xl max-h-[92vh]">

        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-4 shrink-0">
          <div className="flex items-center gap-3">
            {stepIdx > 0 && (
              <button
                onClick={goBack}
                className="w-8 h-8 rounded-xl bg-surface-hover flex items-center justify-center
                           text-slate-400 hover:text-slate-100 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">
                {isEditing ? "Editar" : "Novo"} · Passo {stepIdx + 1}/{STEPS.length}
              </p>
              <h2 className="text-lg font-bold leading-tight">{STEP_LABELS[step]}</h2>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-xl hover:bg-surface-hover flex items-center justify-center text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Progress bar */}
        <div className="px-5 mb-5 shrink-0">
          <div className="h-1 rounded-full bg-surface-hover">
            <div
              className="h-1 rounded-full bg-brand-500 transition-all duration-500"
              style={{ width: `${((stepIdx + 1) / STEPS.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Steps */}
        <div className="flex-1 overflow-y-auto px-5 pb-5">

          {/* STEP: name */}
          {step === "name" && (
            <div className="space-y-4">
              <p className="text-slate-400 text-sm">Como se chama esse ingrediente?</p>
              <input
                autoFocus
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                onKeyDown={(e) => { if (e.key === "Enter" && canProceed.name) goNext(); }}
                placeholder="Ex: Frango, Ovos, Arroz, Leite..."
                className="input-field text-xl py-4 font-semibold"
              />

              {/* Quick suggestions */}
              <div>
                <p className="text-xs text-slate-600 mb-2">Sugestões rápidas</p>
                <div className="flex flex-wrap gap-2">
                  {["Ovos", "Frango", "Arroz", "Feijão", "Leite", "Queijo", "Carne moída", "Tomate", "Cebola", "Alho"].map((s) => (
                    <button
                      key={s}
                      onClick={() => { setForm({ ...form, name: s }); }}
                      className={cn(
                        "text-sm px-3 py-1.5 rounded-full border transition-all duration-150",
                        form.name === s
                          ? "bg-brand-500/20 border-brand-500/40 text-brand-300"
                          : "bg-surface-card border-surface-border text-slate-400 hover:border-slate-500",
                      )}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP: category */}
          {step === "category" && (
            <div className="space-y-3">
              <p className="text-slate-400 text-sm">Qual é a categoria de <span className="text-slate-200 font-semibold">"{form.name}"</span>?</p>
              <div className="grid grid-cols-3 gap-2.5">
                {CATEGORIES.map(({ key, emoji, label }) => (
                  <button
                    key={key}
                    onClick={() => pickCategory(key)}
                    className={cn(
                      "flex flex-col items-center gap-2 py-4 px-2 rounded-2xl border transition-all duration-200 active:scale-95",
                      form.category === key
                        ? "bg-brand-500/20 border-brand-500/50 scale-105 shadow-lg shadow-brand-500/10"
                        : "bg-surface-card border-surface-border hover:border-slate-600 hover:bg-surface-hover",
                    )}
                  >
                    <span className="text-3xl leading-none">{emoji}</span>
                    <span className={cn("text-xs font-semibold", form.category === key ? "text-brand-300" : "text-slate-400")}>
                      {label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* STEP: storage */}
          {step === "storage" && (
            <div className="space-y-3">
              <p className="text-slate-400 text-sm">Onde você guarda <span className="text-slate-200 font-semibold">"{form.name}"</span>?</p>
              <div className="space-y-2.5">
                {STORAGES.map(({ key, emoji, label, desc }) => (
                  <button
                    key={key}
                    onClick={() => pickStorage(key)}
                    className={cn(
                      "w-full flex items-center gap-4 p-4 rounded-2xl border transition-all duration-200 text-left active:scale-[0.98]",
                      form.storage === key
                        ? "bg-brand-500/20 border-brand-500/50 shadow-lg shadow-brand-500/10"
                        : "bg-surface-card border-surface-border hover:border-slate-500 hover:bg-surface-hover",
                    )}
                  >
                    <span className="text-3xl leading-none shrink-0">{emoji}</span>
                    <div className="flex-1">
                      <p className={cn("font-bold", form.storage === key ? "text-brand-200" : "text-slate-200")}>{label}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{desc}</p>
                    </div>
                    {form.storage === key && <Check className="w-5 h-5 text-brand-400 shrink-0" />}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* STEP: quantity */}
          {step === "quantity" && (
            <div className="space-y-5">
              <p className="text-slate-400 text-sm">Qual a quantidade de <span className="text-slate-200 font-semibold">"{form.name}"</span>?</p>

              {/* Big number input */}
              <div className="flex items-center gap-3 justify-center">
                <button
                  onClick={() => setForm((f) => ({ ...f, quantity: String(Math.max(0.5, parseFloat(f.quantity) - (parseFloat(f.quantity) > 1 ? 1 : 0.5))) }))}
                  className="w-12 h-12 rounded-2xl bg-surface-card border border-surface-border text-2xl font-bold
                             flex items-center justify-center text-slate-300 hover:border-brand-500/40 active:scale-95 transition-all"
                >
                  −
                </button>
                <input
                  type="number"
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                  min="0"
                  step="0.5"
                  className="w-28 text-center text-4xl font-bold bg-transparent border-b-2 border-brand-500/50
                             focus:outline-none focus:border-brand-500 text-slate-100 py-2"
                />
                <button
                  onClick={() => setForm((f) => ({ ...f, quantity: String(parseFloat(f.quantity) + (parseFloat(f.quantity) >= 1 ? 1 : 0.5)) }))}
                  className="w-12 h-12 rounded-2xl bg-surface-card border border-surface-border text-2xl font-bold
                             flex items-center justify-center text-slate-300 hover:border-brand-500/40 active:scale-95 transition-all"
                >
                  +
                </button>
              </div>

              {/* Unit selector horizontal scroll */}
              <div>
                <p className="text-xs text-slate-500 mb-2">Unidade de medida</p>
                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                  {UNITS.map(({ key, label, short }) => (
                    <button
                      key={key}
                      onClick={() => setForm({ ...form, unit: key })}
                      className={cn(
                        "shrink-0 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all duration-150 active:scale-95",
                        form.unit === key
                          ? "bg-brand-500/20 border-brand-500/50 text-brand-300"
                          : "bg-surface-card border-surface-border text-slate-400 hover:border-slate-500",
                      )}
                    >
                      <span className="block text-base font-bold">{short}</span>
                      <span className="block text-[10px] opacity-70">{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP: expiry */}
          {step === "expiry" && (
            <div className="space-y-5">
              <p className="text-slate-400 text-sm">
                Tem data de validade? <span className="text-slate-500 text-xs">(opcional)</span>
              </p>

              <div className="space-y-3">
                <DatePicker
                  value={form.expiryDate}
                  onChange={(v) => setForm({ ...form, expiryDate: v })}
                  placeholder="Toque para selecionar a validade"
                />

<input
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Observações (opcional)..."
                  className="input-field text-sm"
                />
              </div>

              {/* Summary */}
              <div className="p-4 rounded-2xl bg-green-500/10 border border-green-500/20 space-y-1.5">
                <p className="text-xs font-semibold text-green-400 mb-2">Resumo do item</p>
                {(
                  [
                    ["📝", form.name],
                    [CATEGORIES.find((c) => c.key === form.category)?.emoji ?? "📦", CATEGORIES.find((c) => c.key === form.category)?.label ?? ""],
                    [STORAGES.find((s) => s.key === form.storage)?.emoji ?? "📦", STORAGES.find((s) => s.key === form.storage)?.label ?? ""],
                    ["⚖️", `${form.quantity} ${UNITS.find((u) => u.key === form.unit)?.short ?? ""}`],
                    ...(form.expiryDate ? [["📅", new Date(form.expiryDate + "T00:00:00").toLocaleDateString("pt-BR")]] : []),
                  ] as [string, string][]
                ).map(([icon, text], i) => (
                  <div key={i} className="flex items-center gap-2 text-sm text-slate-300">
                    <span>{icon}</span><span>{text}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer CTA */}
        <div className="px-5 pb-6 pt-3 shrink-0 border-t border-surface-border/50">
          {step === "expiry" ? (
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn-primary w-full py-4 text-base flex items-center justify-center gap-2"
            >
              {saving ? "Salvando..." : (
                <><Check className="w-5 h-5" /> {isEditing ? "Salvar alterações" : "Adicionar ao estoque"}</>
              )}
            </button>
          ) : (
            <button
              onClick={goNext}
              disabled={!canProceed[step]}
              className={cn(
                "w-full py-4 rounded-2xl text-base font-bold flex items-center justify-center gap-2 transition-all duration-200",
                canProceed[step]
                  ? "bg-brand-500 hover:bg-brand-400 text-white active:scale-95"
                  : "bg-surface-card border border-surface-border text-slate-600 cursor-not-allowed",
              )}
            >
              Continuar <ChevronRight className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
