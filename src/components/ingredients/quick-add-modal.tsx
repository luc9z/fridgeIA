"use client";

import { useState, useRef } from "react";
import { X, Sparkles, Loader2, Check, Pencil, Trash2, Plus, Type, Receipt, Camera, ImageUp } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { CATEGORY_LABELS_PLAIN, STORAGE_LABELS, STORAGE_ICONS, UNIT_LABELS } from "@/types";
import type { IngredientCategory, MeasureUnit, StorageLocation } from "@/types";
import { DatePicker } from "@/components/ui/date-picker";

const CAT_OPTIONS: { key: IngredientCategory; emoji: string }[] = [
  { key: "CARNE",      emoji: "🥩" }, { key: "FRUTA",     emoji: "🍎" },
  { key: "LEGUME",     emoji: "🥕" }, { key: "VERDURA",   emoji: "🥬" },
  { key: "LATICINIOS", emoji: "🧀" }, { key: "GRAO",      emoji: "🌾" },
  { key: "PAO_MASSA",  emoji: "🍞" }, { key: "BEBIDA",    emoji: "🥤" },
  { key: "TEMPERO",    emoji: "🧄" }, { key: "CONGELADO", emoji: "🧊" },
  { key: "OUTRO",      emoji: "📦" },
];

const STORAGE_OPTIONS: { key: StorageLocation; emoji: string; label: string }[] = [
  { key: "GELADEIRA", emoji: "🧊", label: "Geladeira" },
  { key: "FREEZER",   emoji: "❄️", label: "Freezer"   },
  { key: "ARMARIO",   emoji: "🗄️", label: "Armário"   },
  { key: "DESPENSA",  emoji: "📦", label: "Despensa"  },
];

const UNIT_OPTIONS: { key: MeasureUnit; label: string; short: string }[] = [
  { key: "UNIDADE", label: "Unidade",   short: "un"      },
  { key: "KG",      label: "Quilos",    short: "kg"      },
  { key: "GRAMAS",  label: "Gramas",    short: "g"       },
  { key: "LITROS",  label: "Litros",    short: "L"       },
  { key: "ML",      label: "Mililitros",short: "ml"      },
  { key: "FATIAS",  label: "Fatias",    short: "fatias"  },
  { key: "PORCOES", label: "Porções",   short: "porções" },
];

type InputMode = "text" | "receipt" | "fridge";

interface ParsedIngredient {
  name:     string;
  category: IngredientCategory;
  quantity: number;
  unit:     MeasureUnit;
  storage:  StorageLocation;
  notes:    string;
  expiryDate?: string;
}

interface Props {
  onClose:  () => void;
  onSaved:  () => void;
}

const EXAMPLES = [
  "1 dúzia de ovos, 500g de queijo mussarela, 2L de leite",
  "2kg de frango congelado, 1 pão de forma, 3 tomates",
  "Arroz, feijão, macarrão, 1kg de carne moída",
  "Mamão, banana, maçã, suco de laranja 1L",
];


export function QuickAddModal({ onClose, onSaved }: Props) {
  const [step, setStep]         = useState<"input" | "review">("input");
  const [mode, setMode]         = useState<InputMode>("text");
  const [text, setText]         = useState("");
  const [image, setImage]       = useState<string | null>(null);
  const [loading, setLoading]   = useState(false);
  const [saving, setSaving]     = useState(false);
  const [items, setItems]       = useState<ParsedIngredient[]>([]);
  const [editIdx, setEditIdx]   = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) { toast.error("Imagem muito grande (máx 8MB)"); return; }
    const reader = new FileReader();
    reader.onload = () => setImage(reader.result as string);
    reader.readAsDataURL(file);
  }

  async function handleParse() {
    setLoading(true);
    try {
      let data;
      if (mode === "text") {
        if (!text.trim()) { setLoading(false); return; }
        const res = await fetch("/api/ai/parse-ingredients", {
          method:  "POST",
          headers: { "Content-Type": "application/json" },
          body:    JSON.stringify({ text }),
        });
        data = await res.json();
        if (!res.ok) throw new Error(data.error);
      } else {
        if (!image) { setLoading(false); return; }
        const res = await fetch("/api/ai/scan-image", {
          method:  "POST",
          headers: { "Content-Type": "application/json" },
          body:    JSON.stringify({ image, mode: mode === "fridge" ? "fridge" : "receipt" }),
        });
        data = await res.json();
        if (!res.ok) throw new Error(data.error);
      }

      const parsed = data.ingredientes ?? [];
      if (parsed.length === 0) { toast.error("Nenhum alimento detectado. Tente outra foto ou o modo texto."); setLoading(false); return; }
      setItems(parsed);
      setStep("review");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Erro ao processar. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  const canProcess = mode === "text" ? text.trim().length > 0 : !!image;

  function removeItem(idx: number) {
    setItems(items.filter((_, i) => i !== idx));
  }

  function updateItem(idx: number, field: keyof ParsedIngredient, value: string | number) {
    setItems(items.map((item, i) => i === idx ? { ...item, [field]: value } : item));
  }

  async function handleSaveAll() {
    if (items.length === 0) return;
    setSaving(true);
    let saved = 0;
    for (const item of items) {
      try {
        await fetch("/api/ingredients", {
          method:  "POST",
          headers: { "Content-Type": "application/json" },
          body:    JSON.stringify(item),
        });
        saved++;
      } catch { /* continue */ }
    }
    toast.success(`✅ ${saved} ingrediente${saved !== 1 ? "s" : ""} adicionado${saved !== 1 ? "s" : ""}!`);
    setSaving(false);
    onSaved();
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="glass-card w-full max-w-2xl max-h-[90vh] flex flex-col animate-slide-up">

        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-surface-border shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-brand-500/20 border border-brand-500/30 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-brand-400" />
            </div>
            <div>
              <h2 className="font-bold text-lg">Adicionar com IA</h2>
              <p className="text-xs text-slate-500">
                {step === "input" ? "Texto, cupom fiscal ou foto da geladeira" : `${items.length} ingrediente${items.length !== 1 ? "s" : ""} detectado${items.length !== 1 ? "s" : ""}`}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-surface-hover rounded-lg transition-colors text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step: input */}
        {step === "input" && (
          <div className="flex flex-col gap-4 p-5 flex-1 overflow-y-auto">

            {/* Mode tabs */}
            <div className="grid grid-cols-3 gap-2">
              {([
                { key: "text",    icon: Type,    label: "Texto"   },
                { key: "receipt", icon: Receipt, label: "Cupom"   },
                { key: "fridge",  icon: Camera,  label: "Geladeira" },
              ] as { key: InputMode; icon: typeof Type; label: string }[]).map(({ key, icon: Icon, label }) => (
                <button
                  key={key}
                  onClick={() => { setMode(key); setImage(null); }}
                  className={cn(
                    "flex flex-col items-center gap-1.5 py-3 rounded-xl border text-xs font-semibold transition-all",
                    mode === key
                      ? "bg-brand-500/20 border-brand-500/50 text-brand-300"
                      : "bg-surface border-surface-border text-slate-500 hover:border-slate-500",
                  )}
                >
                  <Icon className="w-5 h-5" />
                  {label}
                </button>
              ))}
            </div>

            {/* TEXT mode */}
            {mode === "text" && (
              <>
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && e.ctrlKey) handleParse(); }}
                  placeholder={"Ex: 1 dúzia de ovos, 500g de queijo, 2kg de frango, leite, pão de forma, 3 tomates..."}
                  rows={4}
                  className="input-field resize-none text-base leading-relaxed"
                  autoFocus
                />
                <div>
                  <p className="text-xs text-slate-500 mb-2">Exemplos:</p>
                  <div className="space-y-1.5">
                    {EXAMPLES.map((ex) => (
                      <button
                        key={ex}
                        onClick={() => setText(ex)}
                        className="w-full text-left text-xs text-slate-400 hover:text-brand-400 px-3 py-2
                                   rounded-xl bg-surface/50 border border-surface-border hover:border-brand-500/30
                                   transition-all duration-150 leading-relaxed"
                      >
                        <span className="text-slate-600 mr-1.5">↗</span>{ex}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* PHOTO modes */}
            {mode !== "text" && (
              <>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  capture={mode === "fridge" ? "environment" : undefined}
                  onChange={handleFile}
                  className="hidden"
                />
                {image ? (
                  <div className="relative rounded-2xl overflow-hidden border border-surface-border">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={image} alt="prévia" className="w-full max-h-64 object-contain bg-black/40" />
                    <button
                      onClick={() => setImage(null)}
                      className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/60 backdrop-blur text-white flex items-center justify-center hover:bg-black/80"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => fileRef.current?.click()}
                    className="flex flex-col items-center justify-center gap-3 py-12 rounded-2xl border-2 border-dashed
                               border-surface-border hover:border-brand-500/40 hover:bg-brand-500/5 transition-all"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-brand-500/15 border border-brand-500/30 flex items-center justify-center">
                      <ImageUp className="w-7 h-7 text-brand-400" />
                    </div>
                    <div className="text-center">
                      <p className="font-semibold text-slate-200">
                        {mode === "receipt" ? "Foto do cupom fiscal" : "Foto da geladeira"}
                      </p>
                      <p className="text-xs text-slate-500 mt-1 max-w-[240px]">
                        {mode === "receipt"
                          ? "Tire uma foto da nota do supermercado. A IA registra os itens."
                          : "Abra a geladeira e fotografe. A IA identifica os alimentos."}
                      </p>
                    </div>
                  </button>
                )}
              </>
            )}

            <button
              onClick={handleParse}
              disabled={!canProcess || loading}
              className={cn(
                "btn-primary flex items-center justify-center gap-2 py-3 text-base mt-auto",
                (!canProcess || loading) && "opacity-50 cursor-not-allowed",
              )}
            >
              {loading ? (
                <><Loader2 className="w-5 h-5 animate-spin" /> {mode === "text" ? "IA processando..." : "Lendo imagem..."}</>
              ) : (
                <><Sparkles className="w-5 h-5" /> Processar com IA</>
              )}
            </button>
          </div>
        )}

        {/* Step: review */}
        {step === "review" && (
          <div className="flex flex-col flex-1 overflow-hidden">
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {items.length === 0 && (
                <div className="text-center py-8 text-slate-400">
                  <p>Nenhum ingrediente detectado.</p>
                  <button onClick={() => setStep("input")} className="text-brand-400 text-sm mt-2 hover:text-brand-300">
                    Tentar novamente
                  </button>
                </div>
              )}

              {items.map((item, idx) => (
                <div key={idx} className="glass-card p-4">
                  {editIdx === idx ? (
                    /* Edit row — visual */
                    <div className="space-y-4">

                      {/* Nome */}
                      <input
                        autoFocus
                        value={item.name}
                        onChange={(e) => updateItem(idx, "name", e.target.value)}
                        className="input-field font-bold text-lg"
                        placeholder="Nome do ingrediente"
                      />

                      {/* Categoria — chips com emoji */}
                      <div>
                        <p className="text-[11px] text-slate-500 font-semibold uppercase tracking-wide mb-2">Categoria</p>
                        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                          {CAT_OPTIONS.map(({ key, emoji }) => (
                            <button
                              key={key}
                              onClick={() => updateItem(idx, "category", key)}
                              className={cn(
                                "shrink-0 flex flex-col items-center gap-1 px-3 py-2 rounded-xl border text-xs font-semibold transition-all",
                                item.category === key
                                  ? "bg-brand-500/20 border-brand-500/50 text-brand-300"
                                  : "bg-surface border-surface-border text-slate-500 hover:border-slate-500",
                              )}
                            >
                              <span className="text-xl">{emoji}</span>
                              <span>{CATEGORY_LABELS_PLAIN[key]}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Local — chips */}
                      <div>
                        <p className="text-[11px] text-slate-500 font-semibold uppercase tracking-wide mb-2">Local</p>
                        <div className="grid grid-cols-4 gap-2">
                          {STORAGE_OPTIONS.map(({ key, emoji, label }) => (
                            <button
                              key={key}
                              onClick={() => updateItem(idx, "storage", key)}
                              className={cn(
                                "flex flex-col items-center gap-1 py-2.5 rounded-xl border text-xs font-semibold transition-all",
                                item.storage === key
                                  ? "bg-brand-500/20 border-brand-500/50 text-brand-300"
                                  : "bg-surface border-surface-border text-slate-500 hover:border-slate-500",
                              )}
                            >
                              <span className="text-lg">{emoji}</span>
                              <span>{label}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Quantidade + Unidade */}
                      <div>
                        <p className="text-[11px] text-slate-500 font-semibold uppercase tracking-wide mb-2">Quantidade</p>
                        <div className="flex items-center gap-3 mb-3">
                          <button
                            onClick={() => updateItem(idx, "quantity", Math.max(0.5, (item.quantity || 1) - (item.quantity > 1 ? 1 : 0.5)))}
                            className="w-9 h-9 rounded-xl bg-surface-card border border-surface-border text-xl flex items-center justify-center text-slate-300 hover:border-brand-500/40 active:scale-95 transition-all shrink-0"
                          >−</button>
                          <input
                            type="number"
                            value={item.quantity}
                            onChange={(e) => updateItem(idx, "quantity", parseFloat(e.target.value) || 0)}
                            min="0"
                            step="0.5"
                            className="flex-1 text-center text-2xl font-bold bg-transparent border-b-2 border-brand-500/40 focus:border-brand-500 focus:outline-none text-slate-100 py-1"
                          />
                          <button
                            onClick={() => updateItem(idx, "quantity", (item.quantity || 1) + (item.quantity >= 1 ? 1 : 0.5))}
                            className="w-9 h-9 rounded-xl bg-surface-card border border-surface-border text-xl flex items-center justify-center text-slate-300 hover:border-brand-500/40 active:scale-95 transition-all shrink-0"
                          >+</button>
                        </div>
                        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                          {UNIT_OPTIONS.map(({ key, short, label }) => (
                            <button
                              key={key}
                              onClick={() => updateItem(idx, "unit", key)}
                              className={cn(
                                "shrink-0 px-3 py-2 rounded-xl border text-xs font-semibold transition-all",
                                item.unit === key
                                  ? "bg-brand-500/20 border-brand-500/50 text-brand-300"
                                  : "bg-surface border-surface-border text-slate-500 hover:border-slate-500",
                              )}
                            >
                              <span className="block text-sm font-bold">{short}</span>
                              <span className="block text-[10px] opacity-70">{label}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Validade */}
                      <div>
                        <p className="text-[11px] text-slate-500 font-semibold uppercase tracking-wide mb-2">
                          Validade <span className="font-normal normal-case">(opcional)</span>
                        </p>
                        <DatePicker
                          value={item.expiryDate ?? ""}
                          onChange={(v) => updateItem(idx, "expiryDate", v)}
                          placeholder="Selecionar validade"
                        />
                      </div>

                      <button
                        onClick={() => setEditIdx(null)}
                        className="btn-primary w-full flex items-center justify-center gap-2 py-3"
                      >
                        <Check className="w-4 h-4" /> Confirmar
                      </button>
                    </div>
                  ) : (
                    /* Display row */
                    <div className="flex items-center gap-3">
                      <span className="text-xl shrink-0">{STORAGE_ICONS[item.storage]}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-slate-100">{item.name}</p>
                          <span className="text-[11px] text-slate-500 bg-surface-hover px-2 py-0.5 rounded-full">
                            {CATEGORY_LABELS_PLAIN[item.category]}
                          </span>
                        </div>
                        <p className="text-sm text-slate-400 mt-0.5">
                          {item.quantity} {UNIT_LABELS[item.unit]} · {STORAGE_LABELS[item.storage]}
                          {item.expiryDate && ` · validade ${new Date(item.expiryDate).toLocaleDateString("pt-BR")}`}
                        </p>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <button
                          onClick={() => setEditIdx(idx)}
                          className="p-1.5 hover:bg-surface-hover rounded-lg transition-colors text-slate-500 hover:text-brand-400"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => removeItem(idx)}
                          className="p-1.5 hover:bg-red-500/10 rounded-lg transition-colors text-slate-500 hover:text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {/* Add another */}
              <button
                onClick={() => setItems([...items, { name: "", category: "OUTRO", quantity: 1, unit: "UNIDADE", storage: "GELADEIRA", notes: "" }])}
                className="w-full p-3 rounded-xl border border-dashed border-surface-border text-slate-500
                           hover:border-brand-500/30 hover:text-brand-400 transition-all text-sm flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" /> Adicionar mais um item
              </button>
            </div>

            {/* Footer */}
            <div className="p-5 border-t border-surface-border flex gap-3 shrink-0">
              <button onClick={() => setStep("input")} className="btn-secondary flex-1">
                ← Voltar
              </button>
              <button
                onClick={handleSaveAll}
                disabled={saving || items.length === 0}
                className="btn-primary flex-1 flex items-center justify-center gap-2"
              >
                {saving ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Salvando...</>
                ) : (
                  <><Check className="w-4 h-4" /> Salvar {items.length} item{items.length !== 1 ? "s" : ""}</>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
