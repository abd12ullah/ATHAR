import { prisma } from "@/lib/prisma";
import { viewSchoolAsPlatformAdmin, toggleSchoolSubscription, updateSubscriptionPlan, runAutoSuspendExpiredSchools } from "@/app/(dashboard)/dashboard/actions";
import { cookies } from "next/headers";
import Link from "next/link";
import { UserPlus } from "lucide-react";

const SUBSCRIPTION_LABEL: Record<string, string> = {
  trial: "تجريبية",
  active: "نشطة",
  suspended: "موقوفة",
  ended: "منتهية"
};

const PLAN_LABEL: Record<string, string> = { trial: "تجريبية", basic: "أساسية", premium: "مميزة" };

export default async function PlatformSchoolsPage() {
  const cookieStore = cookies();
  const credsRaw = cookieStore.get("athar_new_school_credentials")?.value;
  const newCredentials = credsRaw ? JSON.parse(credsRaw) : null;
  if (newCredentials) cookieStore.delete("athar_new_school_credentials");

  const schools = await prisma.school.findMany({
    include: {
      cycles: {
        orderBy: { startDate: "desc" },
        take: 1,
        include: {
          gaps: { where: { status: { notIn: ["closed", "impact_verified"] } } },
          plan: { include: { goals: { include: { actions: true } } } }
        }
      }
    },
    orderBy: { joinedAt: "asc" }
  });

  const totals = {
    schools: schools.length,
    openGaps: schools.reduce((s, sc) => s + (sc.cycles[0]?.gaps.length ?? 0), 0),
    activeActions: schools.reduce(
      (s, sc) => s + (sc.cycles[0]?.plan?.goals.flatMap((g) => g.actions).filter((a) => a.status === "in_progress").length ?? 0),
      0
    )
  };

  return (
    <div className="space-y-8">
      {newCredentials && (
        <div className="bg-gold/10 border border-gold/40 rounded-2xl p-5">
          <h3 className="font-semibold text-sm mb-2">
            تم إنشاء "{newCredentials.schoolName}" — بيانات الدخول (تظهر مرة واحدة فقط، لا يوجد إرسال بريد فعلي بعد)
          </h3>
          <p className="text-sm font-mono-data" dir="ltr">
            {newCredentials.email} / {newCredentials.tempPassword}
          </p>
        </div>
      )}

      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl">كل المدارس على المنصة</h1>
        <div className="flex items-center gap-2">
          <Link
            href="/platform/schools/new"
            className="flex items-center gap-1.5 text-xs text-ink bg-gold hover:bg-gold-bright rounded-full px-4 py-2 font-semibold"
          >
            <UserPlus size={14} /> مدرسة جديدة
          </Link>
          <form action={runAutoSuspendExpiredSchools}>
            <button className="text-xs text-clay border border-clay/40 rounded-full px-4 py-2">
              تشغيل الإيقاف التلقائي للاشتراكات المنتهية الآن
            </button>
          </form>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-ink-2 border border-black/10 rounded-2xl p-5 text-center">
          <div className="text-2xl font-mono-data">{totals.schools}</div>
          <div className="text-xs text-paper-dim mt-1">مدرسة مسجّلة</div>
        </div>
        <div className="bg-ink-2 border border-black/10 rounded-2xl p-5 text-center">
          <div className="text-2xl font-mono-data text-clay">{totals.openGaps}</div>
          <div className="text-xs text-paper-dim mt-1">فجوة مفتوحة إجمالًا</div>
        </div>
        <div className="bg-ink-2 border border-black/10 rounded-2xl p-5 text-center">
          <div className="text-2xl font-mono-data text-gold-bright">{totals.activeActions}</div>
          <div className="text-xs text-paper-dim mt-1">إجراء قيد التنفيذ إجمالًا</div>
        </div>
      </div>

      <div className="space-y-3">
        {schools.map((s) => {
          const cycle = s.cycles[0];
          const goals = cycle?.plan?.goals ?? [];
          const actions = goals.flatMap((g) => g.actions);
          const completed = actions.filter((a) => a.status === "completed").length;
          return (
            <div key={s.id} className="bg-ink-2 border border-black/10 rounded-2xl p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <h3 className="font-semibold">{s.name}</h3>
                <div className="text-xs text-paper-dim mt-1">
                  {s.officialCode ?? "—"} · {s.region ?? "—"} ·{" "}
                  <span className={s.subscriptionStatus === "suspended" ? "text-clay" : "text-sage"}>
                    اشتراك: {SUBSCRIPTION_LABEL[s.subscriptionStatus] ?? s.subscriptionStatus}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-6 text-center">
                <div>
                  <div className="text-lg font-mono-data">{cycle?.gaps.length ?? 0}</div>
                  <div className="text-xs text-paper-dim">فجوات</div>
                </div>
                <div>
                  <div className="text-lg font-mono-data">{actions.length ? `${completed}/${actions.length}` : "—"}</div>
                  <div className="text-xs text-paper-dim">إجراءات مكتملة</div>
                </div>
                <form action={toggleSchoolSubscription}>
                  <input type="hidden" name="schoolId" value={s.id} />
                  <input
                    type="hidden"
                    name="newStatus"
                    value={s.subscriptionStatus === "suspended" ? "active" : "suspended"}
                  />
                  <button
                    className={
                      s.subscriptionStatus === "suspended"
                        ? "text-xs text-sage border border-sage/40 rounded-full px-3 py-1.5"
                        : "text-xs text-clay border border-clay/40 rounded-full px-3 py-1.5"
                    }
                  >
                    {s.subscriptionStatus === "suspended" ? "تفعيل" : "إيقاف"}
                  </button>
                </form>
                <form action={viewSchoolAsPlatformAdmin}>
                  <input type="hidden" name="schoolId" value={s.id} />
                  <button className="text-xs text-gold-bright border border-gold/40 rounded-full px-3 py-1.5">
                    عرض التفاصيل
                  </button>
                </form>
              </div>
              </div>
              <form action={updateSubscriptionPlan} className="flex items-center gap-2 shrink-0">
                <input type="hidden" name="schoolId" value={s.id} />
                <select name="subscriptionPlan" defaultValue={s.subscriptionPlan} className="bg-black/5 border border-black/10 rounded-lg text-xs px-2 py-1.5">
                  {Object.entries(PLAN_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                <input
                  type="date" name="subscriptionExpiresAt"
                  defaultValue={s.subscriptionExpiresAt ? s.subscriptionExpiresAt.toISOString().slice(0, 10) : ""}
                  className="bg-black/5 border border-black/10 rounded-lg text-xs px-2 py-1.5"
                />
                <button className="text-xs text-sage border border-sage/40 rounded-lg px-2 py-1.5">حفظ</button>
              </form>
            </div>
          );
        })}
      </div>
    </div>
  );
}
