import { prisma } from "@/lib/prisma";

const ACTION_LABEL: Record<string, string> = {
  create: "إنشاء",
  update: "تعديل",
  delete: "حذف",
  approve: "اعتماد",
  reject: "رفض",
  login: "تسجيل دخول",
  logout: "تسجيل خروج"
};

export default async function PlatformAuditLogPage() {
  const logs = await prisma.auditLog.findMany({
    orderBy: { performedAt: "desc" },
    take: 100,
    include: { performer: true }
  });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl">سجل التدقيق — كل المنصة</h1>
      <div className="space-y-2">
        {logs.length === 0 && <p className="text-paper-dim">لا توجد أحداث مسجّلة بعد.</p>}
        {logs.map((log) => (
          <div key={log.id} className="bg-ink-2 border border-black/10 rounded-xl px-5 py-3 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-sm">
                <span className="font-mono-data text-gold-bright">{ACTION_LABEL[log.action] ?? log.action}</span>{" "}
                <span className="text-paper-dim">على</span>{" "}
                <span className="font-mono-data">{log.entityType}</span>
              </div>
              {(log.beforeValue || log.afterValue) && (
                <div className="text-xs text-paper-dim mt-1 truncate">
                  {log.beforeValue && <span>قبل: {log.beforeValue}</span>}
                  {log.beforeValue && log.afterValue && <span> ← </span>}
                  {log.afterValue && <span>بعد: {log.afterValue}</span>}
                </div>
              )}
            </div>
            <div className="text-xs text-paper-dim shrink-0 text-left">
              <div>{log.performer?.fullName ?? "النظام"}</div>
              <div className="font-mono-data">{log.performedAt.toLocaleString("ar-SA")}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
