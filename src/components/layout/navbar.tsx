"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { LogOut } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/",             label: "Início",       emoji: "🏠" },
  { href: "/geladeira",    label: "Estoque",      emoji: "🧊" },
  { href: "/receitas",     label: "Receitas",     emoji: "👨‍🍳" },
  { href: "/planejador",   label: "Planejador",   emoji: "📅" },
  { href: "/compras",      label: "Compras",      emoji: "🛒" },
  { href: "/preferencias", label: "Preferências", emoji: "❤️" },
];

export function Navbar() {
  const pathname = usePathname();
  const { data: session } = useSession();

  return (
    <>
      {/* Top bar */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-surface-border bg-surface/90 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-brand-500/20 border border-brand-500/30 flex items-center justify-center">
              <span className="text-base">🧊</span>
            </div>
            <span className="font-bold text-lg tracking-tight">
              Fridge<span className="text-brand-400">IA</span>
            </span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-1">
            {navItems.map(({ href, label, emoji }) => (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200",
                  pathname === href
                    ? "bg-brand-500/20 text-brand-300 border border-brand-500/30"
                    : "text-slate-400 hover:text-slate-100 hover:bg-surface-card",
                )}
              >
                <span className="text-base">{emoji}</span>
                {label}
              </Link>
            ))}
          </div>

          {/* User */}
          <div className="flex items-center gap-2">
            {session ? (
              <>
                <span className="hidden sm:block text-xs text-slate-500 max-w-[120px] truncate">
                  {session.user?.name ?? session.user?.email}
                </span>
                <button
                  onClick={() => signOut({ callbackUrl: "/login" })}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm text-slate-400
                             hover:text-red-400 hover:bg-red-500/10 transition-all duration-200"
                  title="Sair"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="hidden sm:inline">Sair</span>
                </button>
              </>
            ) : (
              <Link href="/login" className="btn-primary text-sm py-1.5 px-4">Entrar</Link>
            )}
          </div>
        </div>
      </nav>

      {/* Mobile bottom nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-surface/95 backdrop-blur-xl border-t border-surface-border safe-area-pb">
        <div className="flex">
          {navItems.map(({ href, label, emoji }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex-1 flex flex-col items-center gap-1 py-3 transition-all duration-200",
                  active ? "text-brand-400" : "text-slate-600",
                )}
              >
                <span className={cn("text-xl transition-transform duration-200", active && "scale-110")}>{emoji}</span>
                <span className="text-[10px] font-semibold leading-none">{label.split(" ")[0]}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </>
  );
}
