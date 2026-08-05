/**
 * بيانات تشغيلية تجريبية — بيئة التطوير فقط، لا يُشغَّل في الإنتاج.
 * يستدعي طبقة الخدمات الحقيقية نفسها التي تستخدمها الواجهة (createSchoolService،
 * inviteMemberService، محرك الاستيراد) بدل الكتابة المباشرة لقاعدة البيانات —
 * هذا يختبر المسار الحقيقي (Onboarding + Import Engine) أثناء التطوير نفسه.
 *
 * أجزاء موثَّقة صراحة كاستثناءات مؤقتة (لا خدمة مخصصة لها بعد، وهذا مقصود
 * ومعلن لا مُخفى): مالك المنصة الأول (مشكلة "البيضة والدجاجة" المعتادة في
 * أي نظام)، الفرق، تحليل الواقع، خطة التحسين/الأهداف/الإجراءات — تُكتب هنا
 * مباشرة عبر Prisma إلى حين بناء خدماتها المستقلة (TeamService،
 * RealityAnalysisService، ImprovementPlanService) في مرحلة قادمة.
 *
 * التشغيل: npx tsx prisma/demo-bootstrap.ts (بعد npx prisma db seed)
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { createSchoolService, type Actor } from "../src/lib/services/school-service";
import { inviteMemberService, acceptInvitationService } from "../src/lib/services/invitation-service";
import { createImportBatchService, approveAllImportEntriesService } from "../src/lib/services/import-service";
import { FRAMEWORK, PLAN_ROWS } from "./real-data/al-diriyah";

const prisma = new PrismaClient();

async function main() {
  console.log("→ [استثناء بذر مُعلَن] إنشاء مالك المنصة الأول مباشرة (لا خدمة مخصصة بعد)...");
  const systemActor: Actor = { userId: null, isPlatformAdmin: true };

  const school = await createSchoolService(
    {
      officialCode: "S-10540",
      name: "متوسطة الدرعية",
      genderCategory: "boys",
      stageLevels: "متوسط",
      educationAdministration: "الإدارة العامة للتعليم بمنطقة الرياض",
      educationOffice: "مكتب التعليم بالدرعية",
      principalName: "خالد محمد بن طالب",
      principalEmail: "principal@aldarya-middle.edu.sa"
    },
    systemActor
  );
  // كلمة مرور معروفة للتجربة بدل العشوائية المؤقتة، فقط لحساب البذر التجريبي
  await prisma.user.update({
    where: { id: school.principalUserId },
    data: { passwordHash: await bcrypt.hash("Athar@12345", 10) }
  });
  console.log(`  تسجيل الدخول: principal@aldarya-middle.edu.sa / Athar@12345`);

  const platformOwnerRole = await prisma.role.findFirstOrThrow({ where: { name: "مالك المنصة", scope: "platform" } });
  const platformOwnerPasswordHash = await bcrypt.hash("Athar@12345", 10);
  const platformOwner = await prisma.user.create({
    data: { fullName: "مالك المنصة", email: "platform-owner@athar.internal", passwordHash: platformOwnerPasswordHash, status: "active" }
  });
  await prisma.schoolMembership.create({
    data: { userId: platformOwner.id, schoolId: school.schoolId, roleId: platformOwnerRole.id }
  });
  console.log(`  تسجيل الدخول: platform-owner@athar.internal / Athar@12345`);

  const platformActor: Actor = { userId: platformOwner.id, isPlatformAdmin: true };

  console.log("→ إنشاء مدرسة تجريبية ثانية عبر الخدمة الحقيقية (لتجربة تبديل المدرسة)...");
  const demoSchool = await createSchoolService(
    {
      officialCode: "DEMO-0001",
      name: "مدرسة تجريبية (لعرض تبديل المدرسة)",
      genderCategory: "mixed",
      stageLevels: "ابتدائي",
      principalName: "حساب تجريبي",
      principalEmail: "demo-admin@athar.internal"
    },
    platformActor
  );

  const schoolAdminRole = await prisma.role.findFirstOrThrow({ where: { name: "إداري المدرسة", scope: "school" } });
  const inviteResult = await inviteMemberService(
    { schoolId: demoSchool.schoolId, email: "principal@aldarya-middle.edu.sa", roleId: schoolAdminRole.id },
    platformActor
  );
  // قبول فوري للدعوة نيابة عن المدير نفسه (بيئة تجريبية آلية، لا انتظار بشري)
  await acceptInvitationService(inviteResult.invitationId, {
    userId: school.principalUserId,
    isPlatformAdmin: false,
    email: "principal@aldarya-middle.edu.sa"
  });

  console.log("→ إنشاء مستخدم 'مدقق/مطّلع' عبر خدمة الدعوة الحقيقية...");
  const viewerRole = await prisma.role.findFirstOrThrow({ where: { name: "مدقق / مطّلع", scope: "school" } });
  const viewerInvite = await inviteMemberService(
    { schoolId: school.schoolId, email: "viewer@aldarya-middle.edu.sa", roleId: viewerRole.id },
    platformActor
  );
  if (viewerInvite.createdUser) {
    await prisma.user.update({
      where: { email: "viewer@aldarya-middle.edu.sa" },
      data: { passwordHash: await bcrypt.hash("Athar@12345", 10) }
    });
  }
  console.log(`  تسجيل الدخول: viewer@aldarya-middle.edu.sa / Athar@12345`);

  console.log("→ استيراد نتائج التقويم الذاتي والخارجي عبر محرك الاستيراد الحقيقي (44 مؤشرًا × مصدرين)...");
  const scoreActor: Actor = { userId: school.principalUserId, isPlatformAdmin: false };

  for (const sourceCode of ["self", "external"] as const) {
    const batch = await createImportBatchService({ schoolId: school.schoolId, sourceCode, file: null }, scoreActor);

    // لا ملف PDF فعلي مرفق في بيئة البذر، فنُعبّئ القيم المعروفة مباشرة في
    // منطقة الانتظار (يُحاكي ما يفعله المستخدم يدويًا بعد قراءة الملف)،
    // ثم نمرّرها لنفس خدمة الاعتماد الحقيقية — لا كتابة مباشرة للنتائج النهائية
    for (const d of FRAMEWORK) {
      for (const s of d.standards) {
        for (const ind of s.indicators) {
          const value = sourceCode === "self" ? ind.selfScore : ind.score;
          if (value === undefined) continue;
          const indicator = await prisma.indicator.findFirstOrThrow({ where: { stableReferenceCode: ind.code } });
          await prisma.importBatchEntry.updateMany({
            where: { importBatchId: batch.id, indicatorId: indicator.id },
            data: { reportedScore: value, reportedNotes: sourceCode === "external" ? ind.note : "من تقرير التقويم الذاتي الرسمي 2025م" }
          });
        }
      }
    }

    const approvedCount = await approveAllImportEntriesService(batch.id, school.schoolId, scoreActor);
    console.log(`  اعتُمد ${approvedCount} مؤشرًا لمصدر "${sourceCode}" (الفجوات تُشتَق تلقائيًا داخل الخدمة)`);
  }

  console.log("→ [استثناء بذر مُعلَن] إنشاء الفرق مباشرة (لا TeamService بعد)...");
  const teamNames = ["معلمو المواد", "لجنة التحصيل الدراسي", "لجنة التميز"];
  const teamIdByName = new Map<string, string>();
  for (const name of teamNames) {
    const team = await prisma.team.create({ data: { schoolId: school.schoolId, name, type: "لجنة تحسين", status: "active" } });
    teamIdByName.set(name, team.id);
  }

  console.log("→ [استثناء بذر مُعلَن] إنشاء تحليل الواقع مباشرة (لا RealityAnalysisService بعد)...");
  const realityAnalysis = await prisma.realityAnalysis.create({
    data: {
      schoolId: school.schoolId,
      cycleId: school.cycleId,
      strengths: "المعلمون حاصلون على الرخصة المهنية.\nوجود معلمين حاصلين على رتبة متقدم.",
      weaknesses: "ضعف المتعلمين في نتائج نافس.\nوجود عدد ثلاثة معلمين الأولى بالرعاية (نقل).",
      opportunities: "الاستفادة من منصة المعهد الوطني للتطوير المهني للمعلمين.",
      threats: "ضعف الإنترنت داخل المبنى المدرسي.\nوجود عدد من الطلاب لديهم مشكلات اقتصادية واجتماعية.",
      weaknessMitigationPlan: "وضع خطط علاجية وإثرائية للطلاب في التخصصات المستهدفة.\nتبادل الخبرات بين المعلمين.",
      externalSupportProviderName: "د. بندر بن عبدالله المطلق — مقدم خدمات دعم التميز المدرسي"
    }
  });
  const PRIORITIES: { domainLabel: string; priority: "high" | "medium" | "low" | "none"; justification: string | null }[] = [
    { domainLabel: "الإدارة المدرسية", priority: "high", justification: "تحتاج المدرسة إلى وكيل" },
    { domainLabel: "التوجيه الطلابي", priority: "none", justification: null },
    { domainLabel: "الأنشطة المدرسية", priority: "none", justification: null },
    { domainLabel: "نواتج التعلم", priority: "high", justification: "رفع نتائج الطلاب في اختبار نافس" },
    { domainLabel: "التدريس", priority: "high", justification: "تطبيق استراتيجيات تعليمية؛ تطبيق أساليب التقويم؛ تفعيل النمو المهني للمعلمين" },
    { domainLabel: "البيئة المدرسية", priority: "none", justification: null }
  ];
  for (const p of PRIORITIES) {
    await prisma.improvementPriority.create({
      data: { realityAnalysisId: realityAnalysis.id, schoolId: school.schoolId, domainLabel: p.domainLabel, priority: p.priority, justification: p.justification }
    });
  }

  console.log("→ [استثناء بذر مُعلَن] إنشاء خطة التحسين والأهداف والإجراءات مباشرة (لا ImprovementPlanService بعد)...");
  const externalSource = await prisma.assessmentSource.findUniqueOrThrow({ where: { code: "external" } });
  const plan = await prisma.improvementPlan.create({
    data: {
      cycleId: school.cycleId,
      schoolId: school.schoolId,
      realityAnalysisId: realityAnalysis.id,
      name: "خطة تحسين مجالات الممارسات الإشرافية 1447هـ",
      status: "in_execution",
      approvedBy: school.principalUserId,
      approvedAt: new Date(),
      externalSupportProviderName: "د. بندر بن عبدالله المطلق — مقدم خدمات دعم التميز المدرسي"
    }
  });

  for (const row of PLAN_ROWS) {
    const indicator = await prisma.indicator.findFirstOrThrow({ where: { stableReferenceCode: row.indicatorCode } });
    const gap = await prisma.gap.findFirst({
      where: { schoolId: school.schoolId, indicatorId: indicator.id, sourceId: externalSource.id }
    });

    const goal = await prisma.goal.create({
      data: {
        planId: plan.id, schoolId: school.schoolId, sourceGapId: gap?.id ?? null,
        title: row.description, status: "in_progress", priority: "high"
      }
    });
    await prisma.goalIndicator.create({ data: { goalId: goal.id, indicatorId: indicator.id } });
    if (gap) await prisma.gap.update({ where: { id: gap.id }, data: { status: "in_progress" } });

    await prisma.action.create({
      data: {
        goalId: goal.id, schoolId: school.schoolId,
        title: row.description.slice(0, 120), description: row.method,
        teamId: teamIdByName.get(row.team) ?? null,
        status: "in_progress", plannedEnd: new Date("2025-06-01")
      }
    });
  }

  await prisma.cycle.update({ where: { id: school.cycleId }, data: { status: "execution_in_progress" } });

  console.log("✓ تم بذر البيانات التشغيلية التجريبية بنجاح عبر طبقة الخدمات الحقيقية.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
