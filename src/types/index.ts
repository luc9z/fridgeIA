export type IngredientCategory =
  | "FRUTA" | "LEGUME" | "VERDURA" | "CARNE"
  | "LATICINIOS" | "GRAO" | "BEBIDA" | "TEMPERO"
  | "PAO_MASSA" | "CONGELADO" | "OUTRO";

export type MeasureUnit =
  | "UNIDADE" | "GRAMAS" | "KG" | "ML" | "LITROS" | "FATIAS" | "PORCOES";

export type StorageLocation = "GELADEIRA" | "FREEZER" | "ARMARIO" | "DESPENSA";

export type MealType = "CAFE_MANHA" | "ALMOCO" | "CAFE_TARDE" | "JANTA";

export type DietType =
  | "COMUM" | "VEGETARIANA" | "VEGANA"
  | "LOW_CARB" | "SEM_LACTOSE" | "SEM_GLUTEN";

export interface Ingredient {
  id: string;
  userId: string;
  name: string;
  category: IngredientCategory;
  quantity: number;
  unit: MeasureUnit;
  expiryDate?: string | null;
  storage: StorageLocation;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  expiryStatus?: "fresh" | "expiring" | "expired";
}

export interface UserPreferences {
  id: string;
  userId: string;
  dislikedFoods: string[];
  allergies: string[];
  dietType: DietType;
  servings: number;
  calorieGoal?: number | null;
  proteinGoal?: number | null;
}

export interface ShoppingItem {
  id: string;
  userId: string;
  name: string;
  quantity: string;
  category: IngredientCategory;
  checked: boolean;
  source: "MANUAL" | "RECEITA";
  createdAt: string;
}

export interface RecipeSuggestion {
  nome: string;
  refeicao?: string;
  ingredientes_usados: { nome: string; quantidade: string }[];
  ingredientes_faltantes: { nome: string; quantidade: string }[];
  modo_preparo: string[];
  tempo_preparo: string;
  dificuldade: "fácil" | "médio" | "difícil";
  calorias_estimadas?: string;
  observacoes: string;
  prioridade_validade?: string[];
}

export interface AIResponse {
  tipo_refeicao: string;
  receitas: RecipeSuggestion[];
}

export const CATEGORY_LABELS: Record<IngredientCategory, string> = {
  FRUTA:     "🍎 Fruta",
  LEGUME:    "🥕 Legume",
  VERDURA:   "🥬 Verdura",
  CARNE:     "🥩 Carne",
  LATICINIOS:"🧀 Laticínio",
  GRAO:      "🌾 Grão",
  BEBIDA:    "🥤 Bebida",
  TEMPERO:   "🧄 Tempero",
  PAO_MASSA: "🍞 Pão/Massa",
  CONGELADO: "🧊 Congelado",
  OUTRO:     "📦 Outro",
};

export const CATEGORY_LABELS_PLAIN: Record<IngredientCategory, string> = {
  FRUTA:     "Fruta",
  LEGUME:    "Legume",
  VERDURA:   "Verdura",
  CARNE:     "Carne",
  LATICINIOS:"Laticínio",
  GRAO:      "Grão",
  BEBIDA:    "Bebida",
  TEMPERO:   "Tempero",
  PAO_MASSA: "Pão/Massa",
  CONGELADO: "Congelado",
  OUTRO:     "Outro",
};

export const UNIT_LABELS: Record<MeasureUnit, string> = {
  UNIDADE: "un",
  GRAMAS:  "g",
  KG:      "kg",
  ML:      "ml",
  LITROS:  "L",
  FATIAS:  "fatias",
  PORCOES: "porções",
};

export const STORAGE_LABELS: Record<StorageLocation, string> = {
  GELADEIRA: "Geladeira",
  FREEZER:   "Freezer",
  ARMARIO:   "Armário",
  DESPENSA:  "Despensa",
};

export const MEAL_LABELS: Record<MealType, string> = {
  CAFE_MANHA: "Café da Manhã",
  ALMOCO:     "Almoço",
  CAFE_TARDE: "Café da Tarde",
  JANTA:      "Janta",
};

export const MEAL_EMOJIS: Record<MealType | "TUDO", string> = {
  CAFE_MANHA: "☀️",
  ALMOCO:     "🍽️",
  CAFE_TARDE: "☕",
  JANTA:      "🌙",
  TUDO:       "✨",
};

export const MEAL_DESCRIPTIONS: Record<MealType | "TUDO", string> = {
  CAFE_MANHA: "Pão, tapioca, ovos, frutas...",
  ALMOCO:     "Arroz, feijão, proteína, salada...",
  CAFE_TARDE: "Lanche, bolo, vitamina...",
  JANTA:      "Sopa, macarrão, omelete...",
  TUDO:       "Sugestões para o dia todo",
};

export const DIET_LABELS: Record<DietType, string> = {
  COMUM:       "🍽️ Comum",
  VEGETARIANA: "🥦 Vegetariana",
  VEGANA:      "🌱 Vegana",
  LOW_CARB:    "💪 Low Carb",
  SEM_LACTOSE: "🥛 Sem Lactose",
  SEM_GLUTEN:  "🌾 Sem Glúten",
};

export const STORAGE_ICONS: Record<StorageLocation, string> = {
  GELADEIRA: "🧊",
  FREEZER:   "❄️",
  ARMARIO:   "🗄️",
  DESPENSA:  "📦",
};

export const CATEGORY_COLORS: Record<IngredientCategory, string> = {
  FRUTA:     "bg-pink-500/20 text-pink-300 border-pink-500/30",
  LEGUME:    "bg-orange-500/20 text-orange-300 border-orange-500/30",
  VERDURA:   "bg-green-500/20 text-green-300 border-green-500/30",
  CARNE:     "bg-red-500/20 text-red-300 border-red-500/30",
  LATICINIOS:"bg-blue-500/20 text-blue-300 border-blue-500/30",
  GRAO:      "bg-yellow-500/20 text-yellow-300 border-yellow-500/30",
  BEBIDA:    "bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
  TEMPERO:   "bg-purple-500/20 text-purple-300 border-purple-500/30",
  PAO_MASSA: "bg-amber-500/20 text-amber-300 border-amber-500/30",
  CONGELADO: "bg-sky-500/20 text-sky-300 border-sky-500/30",
  OUTRO:     "bg-slate-500/20 text-slate-300 border-slate-500/30",
};
