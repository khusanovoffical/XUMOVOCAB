import type { Metadata } from "next";
import "./globals.css";
import RegisterSW from "./register-sw";
export const metadata: Metadata = {
  title: "XUMOVOCAB — Vocabulary that stays",
  description: "Shaxsiy inglizcha-o‘zbekcha lug‘at va takrorlash tizimi",
  manifest: "/manifest.json",
  themeColor: "#0c0d12"
};
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="uz"><body><RegisterSW />{children}</body></html>;
}
