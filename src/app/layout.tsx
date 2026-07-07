import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TPF Recyclage",
  description: "Plateforme de gestion du recyclage BTP - TPF",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
