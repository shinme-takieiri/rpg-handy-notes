import type { Metadata } from "next";
import { Cormorant_Garamond, EB_Garamond, Inter } from "next/font/google";
import "./globals.css";

const body = EB_Garamond({ variable: "--font-body", subsets: ["latin"] });
const ui = Inter({ variable: "--font-ui", subsets: ["latin"] });
const title = Cormorant_Garamond({ variable: "--font-title", subsets: ["latin"], weight: ["600", "700"] });

export const metadata: Metadata = {
  title: "Carnet de campagne",
  description: "Notes de session, carnets et registre des révélations pour une table de jeu de rôle.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${body.variable} ${ui.variable} ${title.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
