import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "أثر — منصة تشغيل التحسين المدرسي",
  description: "منصة إدارة دورة التحسين المدرسي من المؤشر إلى الاعتماد"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
