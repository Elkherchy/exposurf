import type { Metadata, Viewport } from "next";
import { Geist_Mono, Host_Grotesk, IBM_Plex_Sans_Arabic, Inter } from "next/font/google";
import { Providers } from "@/components/Providers";
import "./globals.css";
import "./ocean.css";

// Host Grotesk (texte), Geist Mono (données), IBM Plex Sans Arabic (repli arabe).
// GreenSkill : le français tient dans « latin » (é, è, ç, œ compris) ; latin-ext n'est plus préchargé.
const host = Host_Grotesk({ subsets: ["latin"], variable: "--font-host", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });
// Inter : police de l'Espace Surfrider (back-office).
// Non préchargée : elle n'est téléchargée que sur les pages de l'Espace Surfrider qui l'utilisent.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter-face", display: "swap", preload: false });
const arabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600"],
  variable: "--font-arabic",
  display: "swap",
  preload: false, // téléchargée seulement si du texte arabe s'affiche
});

export const metadata: Metadata = {
  title: { default: "ExpoSurf", template: "%s — ExpoSurf" },
  description:
    "Avant la session, savoir si l’eau est sûre. Après, transmettre sa session à Surfrider Foundation pour surveiller l’eau toute l’année.",
  applicationName: "ExpoSurf",
  appleWebApp: { capable: true, title: "ExpoSurf", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#03060C", // thème sombre par défaut
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Avant le premier rendu : thème choisi (localStorage), sombre par défaut, pour éviter le flash.
const THEME_SCRIPT = `!function(){try{var t=localStorage.getItem("theme"),d="light"===t?!1:"system"===t?matchMedia("(prefers-color-scheme: dark)").matches:!0,e=document.documentElement;e.classList.remove("light","dark");e.classList.add(d?"dark":"light");e.dataset.theme=d?"dark":"light";e.style.colorScheme=d?"dark":"light"}catch(n){}}();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" suppressHydrationWarning className={`${host.variable} ${mono.variable} ${arabic.variable} ${inter.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-dvh bg-canvas font-sans text-ink antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
