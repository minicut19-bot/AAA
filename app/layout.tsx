import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OpeningAI — Hook Generator",
  description: "AI วิเคราะห์วิดีโอและสร้าง opening hook ที่ดึงดูดผู้ชม",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
