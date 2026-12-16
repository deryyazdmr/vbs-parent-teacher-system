import "./styles/globals.css";
import type { Metadata } from "next";
import ThemeController from "@/components/ThemeController";
import PushRegister from "@/components/PushRegister";

export const metadata: Metadata = {
  title: "Okul İletişim",
  description: "Öğretmen ve Veli Platformu",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body className="antialiased">
        <ThemeController />
        <PushRegister />
        {children}
      </body>
    </html>
  );
}
