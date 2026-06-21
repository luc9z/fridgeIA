# 🧊 FridgeIA — Geladeira Inteligente com IA

Cadastre os ingredientes que você tem em casa e receba sugestões inteligentes de receitas da culinária brasileira, geradas por IA. Controle validades, evite desperdício e descubra o que cozinhar com o que já tem.

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![Tailwind](https://img.shields.io/badge/Tailwind-3-38bdf8?logo=tailwindcss)
![Prisma](https://img.shields.io/badge/Prisma-5-2D3748?logo=prisma)

---

## ✨ Funcionalidades

- **📦 Controle de estoque** — cadastre alimentos por categoria, quantidade, local (geladeira/freezer/armário/despensa) e validade
- **✨ Adicionar com IA** — texto livre, **foto do cupom fiscal** ou **foto da geladeira**; a IA organiza tudo automaticamente
- **👨‍🍳 Receitas com IA** — sugestões de café da manhã, almoço, café da tarde e janta; escolha o modo: **só com o que tenho** (sem comprar nada), **pode faltar pouco** ou **criativo**
- **🍳 Modo cozinha** — ao aceitar uma receita, escolha **"já sei fazer"** (baixa direta) ou **"me ensina passo a passo"** (IA gera instruções detalhadas, um passo por vez)
- **📅 Planejador semanal** — cardápio completo de 7 dias gerado por IA
- **🛒 Lista de compras** — adicione itens manualmente ou envie os faltantes de uma receita; ao clicar em **"Comprei"** o item vai direto para o estoque, bastando completar os dados
- **🎯 Metas nutricionais** — defina meta de calorias/proteína e acompanhe o consumo do dia no dashboard
- **⚠️ Controle de validade** — alertas visuais para itens vencendo ou vencidos, com prioridade de uso na IA
- **🇧🇷 Foco brasileiro** — a IA entende termos nacionais (guisado, tapioca, farofa, sobrecoxa, etc.)
- **❤️ Preferências** — dieta, alergias, alimentos que não gosta e número de pessoas
- **🔄 Baixa automática** — ao usar uma receita, os ingredientes são descontados do estoque
- **🔐 Autenticação** — login e registro com sessão segura

---

## 🛠️ Stack

| Camada | Tecnologia |
|---|---|
| **Frontend** | Next.js 16 (App Router), React 18, TypeScript |
| **Estilo** | Tailwind CSS, tema dark |
| **Backend** | Next.js API Routes |
| **Banco** | Prisma ORM + SQLite (dev) / PostgreSQL (produção) |
| **Auth** | NextAuth.js (Credentials, JWT) |
| **IA** | Groq API — Llama 3.3 70B (texto) + Llama 4 Scout (visão) — gratuito |
| **Extras** | react-day-picker, lucide-react, sonner, react-hook-form, zod |

---

## 🚀 Como rodar

### 1. Pré-requisitos
- Node.js 18+
- Conta gratuita no [Groq Console](https://console.groq.com) para a API key

### 2. Instalar dependências
```bash
npm install
```

### 3. Variáveis de ambiente
Crie um arquivo `.env.local` na raiz (use `.env.example` como base):

```env
DATABASE_URL="file:./dev.db"
NEXTAUTH_SECRET="gere-uma-chave-aleatoria-segura"
NEXTAUTH_URL="http://localhost:3000"
GROQ_API_KEY="gsk_sua_chave_aqui"
```

> A `GROQ_API_KEY` é obtida gratuitamente em **console.groq.com → API Keys**.
> Habilite o modelo `llama-3.3-70b-versatile` em **Settings → Project → Limits**.

### 4. Criar o banco de dados
```bash
npm run db:push
```

### 5. Iniciar
```bash
npm run dev
```

Acesse **http://localhost:3000** → crie uma conta → comece a cadastrar.

---

## 📜 Scripts

| Comando | Ação |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm run start` | Servidor de produção |
| `npm run db:push` | Sincroniza o schema com o banco |
| `npm run db:studio` | Abre o Prisma Studio (visualizar dados) |

---

## 📁 Estrutura

```
src/
├── app/
│   ├── page.tsx              # Dashboard (+ progresso de calorias)
│   ├── geladeira/            # Estoque (CRUD + filtros)
│   ├── receitas/             # Sugestões de IA
│   ├── planejador/           # Planejador semanal
│   ├── compras/              # Lista de compras
│   ├── preferencias/         # Preferências + metas nutricionais
│   ├── login/  register/     # Autenticação
│   └── api/
│       ├── ingredients/      # CRUD de ingredientes
│       ├── shopping/         # CRUD da lista de compras
│       ├── nutrition/today/  # Calorias consumidas no dia
│       ├── ai/suggest/       # Geração de receitas
│       ├── ai/parse-ingredients/  # Texto livre → ingredientes
│       ├── ai/scan-image/    # Cupom fiscal / foto da geladeira (visão)
│       ├── ai/weekly-plan/   # Cardápio semanal
│       ├── ai/use-recipe/    # Baixa de estoque
│       ├── preferences/      # Preferências
│       └── auth/             # NextAuth + registro
├── components/
│   ├── ingredients/          # Form, card, quick-add com IA (texto/foto)
│   ├── recipes/              # Card de receita
│   ├── ui/                   # DatePicker (calendário)
│   └── layout/               # Navbar
├── lib/                      # prisma, auth, ai, utils
└── types/                    # Tipos e labels
```

---

## 🗄️ Modelo de dados

- **User** — usuários
- **Ingredient** — ingredientes do estoque
- **UserPreferences** — dieta, alergias, restrições, metas de calorias/proteína
- **MealHistory** — histórico de refeições preparadas (com calorias)
- **StockMovement** — movimentação de estoque (baixas)
- **ShoppingItem** — itens da lista de compras
- **MealPlan** — refeições do planejador semanal

---
