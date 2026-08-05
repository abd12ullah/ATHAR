import { createSchool } from "@/app/(dashboard)/dashboard/actions";

export default function NewSchoolPage() {
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-3xl">إنشاء مدرسة جديدة</h1>
        <p className="text-sm text-paper-dim mt-2">
          يُنشئ هذا النموذج تلقائيًا: المدرسة، حساب قائدها، الدورة الحالية،
          والاشتراك التجريبي — دفعة واحدة.
        </p>
      </div>

      <form action={createSchool} className="bg-ink-2 border border-black/10 rounded-2xl p-6 space-y-5">
        <fieldset className="space-y-4">
          <legend className="text-sm font-semibold mb-1">هوية المدرسة</legend>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-paper-dim mb-1.5">الرقم الوزاري *</label>
              <input name="officialCode" required dir="ltr" className="w-full bg-black/5 border border-black/10 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-paper-dim mb-1.5">اسم المدرسة *</label>
              <input name="name" required className="w-full bg-black/5 border border-black/10 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-paper-dim mb-1.5">نوع المدرسة *</label>
              <select name="genderCategory" required className="w-full bg-black/5 border border-black/10 rounded-lg px-3 py-2 text-sm">
                <option value="boys">بنين</option>
                <option value="girls">بنات</option>
                <option value="mixed">مشتركة</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-paper-dim mb-1.5">المرحلة *</label>
              <input name="stageLevels" required placeholder="ابتدائي / متوسط / ثانوي" className="w-full bg-black/5 border border-black/10 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-paper-dim mb-1.5">تاريخ التأسيس</label>
              <input type="date" name="foundingDate" className="w-full bg-black/5 border border-black/10 rounded-lg px-3 py-2 text-sm" />
            </div>
          </div>
        </fieldset>

        <fieldset className="space-y-4 pt-4 border-t border-black/10">
          <legend className="text-sm font-semibold mb-1">الموقع الإداري</legend>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-paper-dim mb-1.5">الإدارة التعليمية</label>
              <input name="educationAdministration" className="w-full bg-black/5 border border-black/10 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-paper-dim mb-1.5">مكتب التعليم</label>
              <input name="educationOffice" className="w-full bg-black/5 border border-black/10 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-paper-dim mb-1.5">المدينة</label>
              <input name="city" className="w-full bg-black/5 border border-black/10 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-paper-dim mb-1.5">العنوان</label>
              <input name="address" className="w-full bg-black/5 border border-black/10 rounded-lg px-3 py-2 text-sm" />
            </div>
          </div>
        </fieldset>

        <fieldset className="space-y-4 pt-4 border-t border-black/10">
          <legend className="text-sm font-semibold mb-1">قائد المدرسة (سيُنشأ له حساب دخول تلقائيًا)</legend>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-paper-dim mb-1.5">الاسم *</label>
              <input name="principalName" required className="w-full bg-black/5 border border-black/10 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-paper-dim mb-1.5">البريد الإلكتروني *</label>
              <input type="email" name="principalEmail" required dir="ltr" className="w-full bg-black/5 border border-black/10 rounded-lg px-3 py-2 text-sm text-left" />
            </div>
            <div>
              <label className="block text-xs text-paper-dim mb-1.5">رقم الجوال</label>
              <input name="principalPhone" dir="ltr" className="w-full bg-black/5 border border-black/10 rounded-lg px-3 py-2 text-sm text-left" />
            </div>
          </div>
        </fieldset>

        <button type="submit" className="bg-gold hover:bg-gold-bright text-ink text-sm font-semibold rounded-full px-6 py-2.5">
          إنشاء المدرسة
        </button>
      </form>
    </div>
  );
}
