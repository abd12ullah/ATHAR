import { prisma } from "@/lib/prisma";
import { updatePlatformSettings, createGapThresholdRule, toggleGapThresholdRule } from "@/app/(dashboard)/dashboard/actions";

export default async function PlatformSettingsPage() {
  const settings = await prisma.platformSettings.findFirst();
  const gapRules = await prisma.gapThresholdRule.findMany({ orderBy: { createdAt: "asc" }, include: { domain: true } });

  return (
    <div className="max-w-xl space-y-8">
      <h1 className="font-display text-3xl">إعدادات المنصة</h1>

      <form action={updatePlatformSettings} className="bg-ink-2 border border-black/10 rounded-2xl p-6 space-y-4">
        <div>
          <label className="block text-xs text-paper-dim mb-1.5">اسم المنصة</label>
          <input
            name="platformName"
            defaultValue={settings?.platformName ?? "ATHAR"}
            required
            className="w-full bg-black/5 border border-black/10 rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="isActive" defaultChecked={settings?.isActive ?? true} />
          المنصة نشطة (إيقاف هذا الخيار يوقف الوصول لكل المدارس مستقبلاً)
        </label>
        <button type="submit" className="bg-gold hover:bg-gold-bright text-ink text-sm font-semibold rounded-full px-6 py-2.5">
          حفظ التغييرات
        </button>
      </form>

      <div className="bg-ink-2 border border-black/10 rounded-2xl p-6">
        <h2 className="font-display text-xl mb-1">قواعد عتبة الفجوة (Business Rules)</h2>
        <p className="text-xs text-paper-dim mb-4">
          تحدد هذه القواعد — لا الكود — النسبة التي تحت اعتبار المؤشر "فجوة".
          الأكثر تحديدًا (مرحلة/جنس) يفوز على القاعدة العامة. لا تحذف القاعدة
          العامة الافتراضية إلا بعد التأكد من وجود بديل يغطي كل الحالات.
        </p>

        <div className="space-y-2 mb-5">
          {gapRules.map((r) => (
            <div key={r.id} className="flex items-center justify-between bg-black/5 rounded-lg px-4 py-2.5">
              <div className="text-sm">
                <span className="font-mono-data text-gold-bright">{Number(r.thresholdPercentage)}%</span>{" "}
                {r.label}
                {(r.stageLevel || r.genderCategory || r.domain) && (
                  <span className="text-xs text-paper-dim">
                    {" "}({[r.stageLevel, r.genderCategory, r.domain?.name].filter(Boolean).join(" · ")})
                  </span>
                )}
              </div>
              <form action={toggleGapThresholdRule} className="flex items-center gap-2">
                <input type="hidden" name="ruleId" value={r.id} />
                <input type="hidden" name="newActive" value={(!r.isActive).toString()} />
                <button className={`text-xs border rounded-full px-3 py-1 ${r.isActive ? "text-sage border-sage/40" : "text-paper-dim border-black/10"}`}>
                  {r.isActive ? "مفعَّلة" : "معطَّلة"}
                </button>
              </form>
            </div>
          ))}
        </div>

        <form action={createGapThresholdRule} className="grid grid-cols-2 gap-3">
          <input name="label" required placeholder="اسم القاعدة (مثلاً: عتبة المرحلة الثانوية)" className="col-span-2 bg-black/5 border border-black/10 rounded-lg px-3 py-2 text-sm" />
          <input type="number" step="0.01" name="thresholdPercentage" required placeholder="النسبة %" className="bg-black/5 border border-black/10 rounded-lg px-3 py-2 text-sm" />
          <select name="stageLevel" className="bg-black/5 border border-black/10 rounded-lg px-3 py-2 text-sm">
            <option value="">كل المراحل</option>
            <option value="ابتدائي">ابتدائي</option>
            <option value="متوسط">متوسط</option>
            <option value="ثانوي">ثانوي</option>
          </select>
          <button type="submit" className="col-span-2 bg-gold hover:bg-gold-bright text-ink text-sm font-semibold rounded-full px-5 py-2 w-fit">
            إضافة قاعدة
          </button>
        </form>
      </div>

      <div className="bg-ink-2 border border-black/10 rounded-2xl p-6">
        <h2 className="font-display text-xl mb-3">الأدوار والصلاحيات</h2>
        <p className="text-sm text-paper-dim">
          صلاحيات كل دور مخزَّنة في جداول <span className="font-mono-data">roles</span> /{" "}
          <span className="font-mono-data">permissions</span> / <span className="font-mono-data">role_permissions</span>{" "}
          — تُعدَّل مباشرة من قاعدة البيانات (أو عبر Prisma Studio: <span className="font-mono-data">npm run db:studio</span>)
          دون حاجة لتعديل الكود أو إعادة النشر. واجهة تحرير مرئية لهذا الجدول مؤجَّلة لمرحلة قادمة.
        </p>
      </div>
    </div>
  );
}
