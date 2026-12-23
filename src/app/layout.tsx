import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BscanK — Scan ISBN & Quick Summary",
  description:
    "Scan any book's ISBN barcode or front cover to instantly fetch metadata and a 3-bullet AI summary, saved locally in your browser.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#FAF9F6",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-[#FAF9F6] text-[#141414] antialiased selection:bg-[#D95D39]/20 selection:text-[#141414]">
        {children}
      </body>
    </html>
  );
}
