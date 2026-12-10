import type { Metadata, Viewport } from "next";
import "./globals.css";
import RegisterSW from "./register-sw";
export const metadata: Metadata = {
  title: "XUMOVOCAB — Vocabulary that stays",
  description: "Shaxsiy inglizcha-o‘zbekcha lug‘at va takrorlash tizimi",
  manifest: "/manifest.json",
};
export const viewport: Viewport = { themeColor: "#0c0d12", width: "device-width", initialScale: 1 };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="uz"><body><RegisterSW />{children}</body></html>;
}
