import { auth, signOut } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Building2, ScrollText, Settings, ArrowRight, LogOut } from "lucide-react";

export default async function PlatformLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const isPlatformAdmin = (session?.user as any)?.isPlatformAdmin as boolean | undefined;

  if (!isPlatformAdmin) redirect("/dashboard");

  return (
    <div className="min-h-screen grid grid-cols-[240px_1fr]">
      <aside className="bg-ink-2 border-l border-black/10 p-6 flex flex-col">
        <div className="font-display text-2xl mb-2">أثر</div>
        <div className="text-xs text-gold-bright mb-8">لوحة مالك المنصة</div>
        <nav className="flex flex-col gap-1 flex-1">
          <Link href="/platform" className="flex items-center gap-2.5 text-sm text-paper-dim hover:text-gold-bright rounded-lg px-3 py-2 hover:bg-black/5">
            <Building2 size={16} strokeWidth={1.75} /> كل المدارس
          </Link>
          <Link href="/platform/audit-log" className="flex items-center gap-2.5 text-sm text-paper-dim hover:text-gold-bright rounded-lg px-3 py-2 hover:bg-black/5">
            <ScrollText size={16} strokeWidth={1.75} /> سجل التدقيق
          </Link>
          <Link href="/platform/settings" className="flex items-center gap-2.5 text-sm text-paper-dim hover:text-gold-bright rounded-lg px-3 py-2 hover:bg-black/5">
            <Settings size={16} strokeWidth={1.75} /> الإعدادات
          </Link>
          <Link href="/dashboard" className="flex items-center gap-2.5 text-sm text-paper-dim hover:text-gold-bright rounded-lg px-3 py-2 hover:bg-black/5">
            <ArrowRight size={16} strokeWidth={1.75} /> الرجوع للوحة المدرسة
          </Link>
        </nav>
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/login" });
          }}
        >
          <button className="flex items-center gap-2 text-xs text-paper-dim hover:text-clay w-full">
            <LogOut size={14} /> تسجيل الخروج
          </button>
        </form>
      </aside>
      <div className="flex flex-col">
        <header className="h-16 border-b border-black/10 flex items-center justify-between px-8">
          <div className="text-sm text-paper-dim">مشهد عابر لكل المدارس</div>
          <div className="text-sm">{session?.user?.name}</div>
        </header>
        <main className="flex-1 p-8">{children}</main>
      </div>
    </div>
  );
}
