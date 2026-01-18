import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#8b5cf6",
  colorScheme: "dark",
};

export const metadata: Metadata = {
  title: "Verdict - Assistant Décisionnel IA",
  description: "Décris ton dilemme, réponds à quelques questions, obtiens une décision claire. Verdict t'aide à trancher grâce à l'intelligence artificielle.",
  keywords: ["décision", "IA", "assistant", "aide", "choix", "dilemme", "verdict", "intelligence artificielle"],
  authors: [{ name: "Verdict" }],
  creator: "Verdict",
  publisher: "Verdict",
  robots: "index, follow",
  
  // Open Graph
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: "https://verdict.app",
    siteName: "Verdict",
    title: "Verdict - Assistant Décisionnel IA",
    description: "Décris ton dilemme, réponds à quelques questions, obtiens une décision claire.",
    images: [
      {
        url: "/logo.svg",
        width: 512,
        height: 512,
        alt: "Verdict Logo",
      },
    ],
  },
  
  // Twitter
  twitter: {
    card: "summary",
    title: "Verdict - Assistant Décisionnel IA",
    description: "Décris ton dilemme, obtiens une décision claire grâce à l'IA.",
    images: ["/logo.svg"],
  },
  
  // Icons
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: "/logo.svg",
  },
  
  // PWA
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Verdict",
  },
  
  // Verification (à remplir si besoin)
  // verification: {
  //   google: "...",
  // },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <head>
        {/* Preconnect for performance */}
        <link rel="preconnect" href="https://api.openai.com" />
        <link rel="dns-prefetch" href="https://api.openai.com" />
      </head>
      <body className={`${nunito.variable} antialiased`}>
        <a 
          href="#main-content" 
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#8b5cf6] focus:text-white focus:rounded-lg"
        >
          Aller au contenu principal
        </a>
        {children}
      </body>
    </html>
  );
}
