/**
 * بيانات مرجعية فقط (Reference Data) — لا بيانات تشغيلية هنا إطلاقًا.
 * لا مدرسة، لا مستخدمين تشغيليين، لا دورة، لا نتائج تقويم. هذا الملف
 * آمن للتشغيل في بيئة الإنتاج. البيانات التشغيلية التجريبية (مدرسة
 * متوسطة الدرعية الحقيقية وكل ما يتبعها) تُبذر عبر prisma/demo-bootstrap.ts
 * الذي يستدعي طبقة الخدمات الحقيقية (src/lib/services/*)، لا INSERT مباشرًا.
 */
import { PrismaClient } from "@prisma/client";
import { FRAMEWORK } from "./real-data/al-diriyah";

const prisma = new PrismaClient();

const DEFAULT_ROLES: { name: string; scope: "platform" | "school"; description: string }[] = [
  { name: "مالك المنصة", scope: "platform", description: "صلاحية كاملة على المنصة وكل المدارس" },
  { name: "إداري المنصة", scope: "platform", description: "إدارة تشغيلية للمنصة" },
  { name: "مالك المدرسة", scope: "school", description: "صلاحية كاملة داخل نطاق مدرسته" },
  { name: "إداري المدرسة", scope: "school", description: "إدارة تشغيلية لبيانات المدرسة" },
  { name: "قائد لجنة", scope: "school", description: "قيادة فريق عمل داخل المدرسة" },
  { name: "عضو لجنة", scope: "school", description: "عضوية في فريق عمل" },
  { name: "موظف", scope: "school", description: "مستخدم عام داخل المدرسة" },
  { name: "مدقق / مطّلع", scope: "school", description: "اطّلاع فقط دون تعديل" }
];

async function main() {
  console.log("→ بذر الأدوار الافتراضية...");
  const roles = new Map<string, string>();
  for (const r of DEFAULT_ROLES) {
    const role = await prisma.role.upsert({
      where: { name_scope: { name: r.name, scope: r.scope } },
      update: {},
      create: { name: r.name, scope: r.scope as any, description: r.description, isSystemDefault: true }
    });
    roles.set(r.name, role.id);
  }

  console.log("→ بذر الصلاحيات الفعلية وربطها بالأدوار (RBAC)...");
  const PERMISSIONS_SEED = [
    { name: "plan.approve", module: "planning" },
    { name: "evidence.review", module: "governance" },
    { name: "goal.manage", module: "planning" },
    { name: "report.generate", module: "governance" },
    { name: "team.manage", module: "teams" },
    { name: "school.manage_settings", module: "settings" },
    { name: "member.invite", module: "settings" },
    { name: "platform.manage_subscriptions", module: "platform" },
    { name: "platform.manage_settings", module: "platform" },
    { name: "platform.view_audit_log", module: "platform" }
  ];
  const permissionIds = new Map<string, string>();
  for (const p of PERMISSIONS_SEED) {
    const perm = await prisma.permission.upsert({
      where: { name: p.name },
      update: {},
      create: { name: p.name, module: p.module }
    });
    permissionIds.set(p.name, perm.id);
  }

  // مصفوفة صلاحيات كل دور — هذا هو "مصدر الحقيقة" لصلاحيات RBAC، ويمكن
  // تعديله لاحقًا من قاعدة البيانات مباشرة دون تعديل الكود
  const ROLE_PERMISSIONS: Record<string, string[]> = {
    "مالك المدرسة": ["plan.approve", "evidence.review", "goal.manage", "report.generate", "team.manage", "school.manage_settings", "member.invite"],
    "إداري المدرسة": ["plan.approve", "evidence.review", "goal.manage", "report.generate", "team.manage", "school.manage_settings", "member.invite"],
    "قائد لجنة": ["evidence.review", "goal.manage", "team.manage"],
    "عضو لجنة": [],
    "موظف": [],
    "مدقق / مطّلع": [],
    "مالك المنصة": ["platform.manage_subscriptions", "platform.manage_settings", "platform.view_audit_log"],
    "إداري المنصة": ["platform.manage_subscriptions", "platform.manage_settings", "platform.view_audit_log"]
  };
  for (const [roleName, permNames] of Object.entries(ROLE_PERMISSIONS)) {
    const roleId = roles.get(roleName);
    if (!roleId) continue;
    for (const permName of permNames) {
      const permissionId = permissionIds.get(permName)!;
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId, permissionId } },
        update: {},
        create: { roleId, permissionId }
      });
    }
  }

  console.log("→ إنشاء الإطار المرجعي 1446هـ (هيئة تقويم التعليم والتدريب)...");
  const framework = await prisma.frameworkVersion.create({
    data: {
      versionLabel: "1446هـ",
      issuingAuthority: "هيئة تقويم التعليم والتدريب",
      status: "published",
      description: "إطار مجالات ومعايير التقويم والاعتماد المدرسي"
    }
  });

  const indicatorIdByCode = new Map<string, string>();

  let domainOrder = 0;
  for (const d of FRAMEWORK) {
    domainOrder++;
    const domain = await prisma.domain.create({
      data: { frameworkVersionId: framework.id, name: d.name, code: d.code, displayOrder: domainOrder }
    });
    let standardOrder = 0;
    for (const s of d.standards) {
      standardOrder++;
      const standard = await prisma.standard.create({
        data: { domainId: domain.id, name: s.name, code: s.code, displayOrder: standardOrder }
      });
      for (const ind of s.indicators) {
        const created = await prisma.indicator.create({
          data: {
            standardId: standard.id,
            name: ind.name,
            stableReferenceCode: ind.code,
            description: ind.name
          }
        });
        indicatorIdByCode.set(ind.code, created.id);
      }
    }
  }

  console.log("→ بذر مصادر التقييم المرجعية وقاعدة عتبة الفجوة (Business Rule)...");
  const ASSESSMENT_SOURCES = [
    { code: "self", name: "التقويم الذاتي" },
    { code: "external", name: "التقويم الخارجي" },
    { code: "nafas", name: "اختبارات نافس" } // مُعرَّف مسبقًا للاستخدام المستقبلي، لا بيانات مرتبطة به بعد
  ];
  const assessmentSourceIds = new Map<string, string>();
  for (const s of ASSESSMENT_SOURCES) {
    const src = await prisma.assessmentSource.create({ data: { code: s.code, name: s.name } });
    assessmentSourceIds.set(s.code, src.id);
  }

  // القاعدة العامة الافتراضية فقط — يمكن لاحقًا إضافة قواعد أكثر تحديدًا (حسب
  // المرحلة/الجنس/المجال) من لوحة الإعدادات دون أي تعديل على الكود
  await prisma.gapThresholdRule.create({
    data: { label: "العتبة العامة الافتراضية (مطابقة لحد \"التقدم\" في مستويات أداء الهيئة)", thresholdPercentage: 75 }
  });

  console.log("✓ تم بذر البيانات المرجعية بنجاح (لا بيانات تشغيلية).");
  console.log("  لبذر بيانات تجريبية تشغيلية (مدرسة، مستخدمين، نتائج تقويم)، شغّل:");
  console.log("  npx tsx prisma/demo-bootstrap.ts");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
