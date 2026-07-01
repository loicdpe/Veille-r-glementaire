import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mon Patrimoine",
  description: "Suivi de patrimoine personnel, sans frais.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-neutral-950 text-neutral-100 font-sans">
        {children}
      </body>
    </html>
  );
}
