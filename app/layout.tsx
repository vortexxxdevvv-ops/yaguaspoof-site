import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://yagua.store"),
  title: {
    default: "YaguaSpoof — spoofer de hardware para Windows",
    template: "%s · YaguaSpoof",
  },
  description:
    "Rotación de identidad de hardware desde el kernel: disco, BIOS, RAM, MAC, GPU, monitor y huella del sistema. Licencia por asiento, sin modo de prueba de Windows.",
  applicationName: "YaguaSpoof",
  keywords: ["spoofer", "hwid", "anticheat", "Windows", "YaguaSpoof"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "https://yagua.store",
    siteName: "YaguaSpoof",
    title: "YaguaSpoof — spoofer de hardware para Windows",
    description:
      "Cambiá la identidad del equipo desde el kernel. Disco, BIOS, RAM, MAC, GPU y monitor. Licencia atada a un solo HWID.",
    locale: "es_AR",
  },
  twitter: {
    card: "summary_large_image",
    title: "YaguaSpoof — spoofer de hardware",
    description: "Identidad de hardware nueva por sesión. Licencia por asiento.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#041a20",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
