import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Toaster } from "sonner";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "FridgeIA — Sua Geladeira Inteligente",
  description: "Cadastre seus ingredientes e receba sugestões de receitas com IA",
  icons: { icon: "/favicon.ico" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={inter.variable}>
      <body className="min-h-screen bg-surface text-slate-100 antialiased">
        <Providers>
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              style: { background: "#1e293b", border: "1px solid #334155", color: "#f1f5f9" },
            }}
          />
        </Providers>
      </body>
    </html>
  );
}
