"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Heart, Plus, X, Save } from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/layout/navbar";
import type { DietType, UserPreferences } from "@/types";
import { DIET_LABELS } from "@/types";

const DIET_KEYS = Object.keys(DIET_LABELS) as DietType[];

const COMMON_ALLERGIES = ["Amendoim", "Nozes", "Leite", "Ovos", "Trigo", "Soja", "Peixe", "Frutos do mar"];

export default function PreferenciasPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [prefs, setPrefs]   = useState<Partial<UserPreferences>>({
    dietType:     "COMUM",
    servings:     2,
    dislikedFoods: [],
    allergies:    [],
  });
  const [saving, setSaving]         = useState(false);
  const [newDislike, setNewDislike] = useState("");
  const [newAllergy, setNewAllergy] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
  }, [status, router]);

  useEffect(() => {
    if (session) {
      fetch("/api/preferences")
        .then((r) => r.json())
        .then((data) => { if (data) setPrefs(data); })
        .catch(() => {});
    }
  }, [session]);

  function addTag(field: "dislikedFoods" | "allergies", value: string) {
    if (!value.trim()) return;
    const list = prefs[field] ?? [];
    if (list.includes(value.trim())) return;
    setPrefs({ ...prefs, [field]: [...list, value.trim()] });
  }

  function removeTag(field: "dislikedFoods" | "allergies", value: string) {
    setPrefs({ ...prefs, [field]: (prefs[field] ?? []).filter((v) => v !== value) });
  }

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch("/api/preferences", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(prefs),
      });
      if (!res.ok) throw new Error();
      toast.success("Preferências salvas!");
    } catch {
      toast.error("Erro ao salvar");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 pt-24 pb-28 md:pb-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Heart className="w-6 h-6 text-brand-400" /> Preferências
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            A IA usará essas informações ao sugerir receitas
          </p>
        </div>

        <div className="space-y-5">
          {/* Diet type */}
          <div className="glass-card p-5">
            <h2 className="font-semibold mb-4">Tipo de alimentação</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {DIET_KEYS.map((key) => (
                <button
                  key={key}
                  onClick={() => setPrefs({ ...prefs, dietType: key })}
                  className={`p-3 rounded-xl border text-sm font-medium transition-all duration-200 ${
                    prefs.dietType === key
                      ? "bg-brand-500/20 border-brand-500/50 text-brand-300"
                      : "bg-surface/50 border-surface-border text-slate-400 hover:border-brand-500/30"
                  }`}
                >
                  {DIET_LABELS[key]}
                </button>
              ))}
            </div>
          </div>

          {/* Servings */}
          <div className="glass-card p-5">
            <h2 className="font-semibold mb-4">Número de pessoas</h2>
            <div className="flex items-center gap-4">
              <button
                onClick={() => setPrefs({ ...prefs, servings: Math.max(1, (prefs.servings ?? 2) - 1) })}
                className="btn-secondary w-10 h-10 flex items-center justify-center text-lg"
              >
                −
              </button>
              <span className="text-2xl font-bold w-12 text-center">{prefs.servings ?? 2}</span>
              <button
                onClick={() => setPrefs({ ...prefs, servings: Math.min(20, (prefs.servings ?? 2) + 1) })}
                className="btn-secondary w-10 h-10 flex items-center justify-center text-lg"
              >
                +
              </button>
              <span className="text-slate-400 text-sm">pessoa(s)</span>
            </div>
          </div>

          {/* Nutrition goals */}
          <div className="glass-card p-5">
            <h2 className="font-semibold mb-1 flex items-center gap-2">🎯 Metas nutricionais</h2>
            <p className="text-xs text-slate-500 mb-4">Opcional — usado no dashboard e nas sugestões da IA</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Meta de calorias / dia</label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="numeric"
                    value={prefs.calorieGoal ?? ""}
                    onChange={(e) => setPrefs({ ...prefs, calorieGoal: e.target.value ? Number(e.target.value) : null })}
                    placeholder="2000"
                    className="input-field pr-12"
                    min="0"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">kcal</span>
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Meta de proteína / dia</label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="numeric"
                    value={prefs.proteinGoal ?? ""}
                    onChange={(e) => setPrefs({ ...prefs, proteinGoal: e.target.value ? Number(e.target.value) : null })}
                    placeholder="100"
                    className="input-field pr-8"
                    min="0"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">g</span>
                </div>
              </div>
            </div>
          </div>

          {/* Allergies */}
          <div className="glass-card p-5">
            <h2 className="font-semibold mb-1">Alergias alimentares</h2>
            <p className="text-xs text-slate-500 mb-4">A IA nunca sugerirá receitas com esses ingredientes</p>

            <div className="flex flex-wrap gap-2 mb-3">
              {COMMON_ALLERGIES.map((a) => (
                <button
                  key={a}
                  onClick={() =>
                    (prefs.allergies ?? []).includes(a)
                      ? removeTag("allergies", a)
                      : addTag("allergies", a)
                  }
                  className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
                    (prefs.allergies ?? []).includes(a)
                      ? "bg-red-500/20 border-red-500/40 text-red-300"
                      : "bg-surface border-surface-border text-slate-400 hover:border-red-500/30"
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                value={newAllergy}
                onChange={(e) => setNewAllergy(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { addTag("allergies", newAllergy); setNewAllergy(""); } }}
                placeholder="Outra alergia..."
                className="input-field flex-1"
              />
              <button
                onClick={() => { addTag("allergies", newAllergy); setNewAllergy(""); }}
                className="btn-secondary px-3"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {(prefs.allergies ?? []).length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {(prefs.allergies ?? []).map((a) => (
                  <span key={a} className="flex items-center gap-1 bg-red-500/20 border border-red-500/30 text-red-300 text-xs px-2.5 py-1 rounded-full">
                    {a}
                    <button onClick={() => removeTag("allergies", a)}>
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Dislikes */}
          <div className="glass-card p-5">
            <h2 className="font-semibold mb-1">Não gosto de</h2>
            <p className="text-xs text-slate-500 mb-4">A IA evitará esses ingredientes nas sugestões</p>

            <div className="flex gap-2 mb-3">
              <input
                value={newDislike}
                onChange={(e) => setNewDislike(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { addTag("dislikedFoods", newDislike); setNewDislike(""); } }}
                placeholder="Ex: berinjela, fígado..."
                className="input-field flex-1"
              />
              <button
                onClick={() => { addTag("dislikedFoods", newDislike); setNewDislike(""); }}
                className="btn-secondary px-3"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {(prefs.dislikedFoods ?? []).length > 0 && (
              <div className="flex flex-wrap gap-2">
                {(prefs.dislikedFoods ?? []).map((f) => (
                  <span key={f} className="flex items-center gap-1 bg-surface-hover border border-surface-border text-slate-300 text-xs px-2.5 py-1 rounded-full">
                    {f}
                    <button onClick={() => removeTag("dislikedFoods", f)}>
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <button onClick={handleSave} disabled={saving} className="btn-primary w-full flex items-center justify-center gap-2 py-3">
            <Save className="w-4 h-4" />
            {saving ? "Salvando..." : "Salvar preferências"}
          </button>
        </div>
      </main>
    </>
  );
}
