-- =====================================================================
-- يُشغَّل هذا الملف يدويًا مرة واحدة بعد `npx prisma migrate dev` الأول
-- (Prisma لا يدير RLS مباشرة، لذا هذا SQL تكميلي — راجع ATHAR_DATABASE_DESIGN.md)
-- التشغيل: psql "$DATABASE_URL" -f prisma/rls-policies.sql
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION current_school_id() RETURNS UUID AS $$
  SELECT NULLIF(current_setting('app.current_school_id', true), '')::uuid;
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION is_platform_admin() RETURNS BOOLEAN AS $$
  SELECT COALESCE(NULLIF(current_setting('app.is_platform_admin', true), '')::boolean, false);
$$ LANGUAGE sql STABLE;

-- سجل التدقيق غير قابل للتعديل أو الحذف فعليًا (على مستوى قاعدة البيانات، لا الواجهة فقط)
CREATE OR REPLACE FUNCTION prevent_audit_log_mutation() RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs غير قابل للتعديل أو الحذف: العملية % غير مسموحة', TG_OP;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS audit_logs_no_update ON audit_logs;
CREATE TRIGGER audit_logs_no_update BEFORE UPDATE ON audit_logs
  FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_mutation();

DROP TRIGGER IF EXISTS audit_logs_no_delete ON audit_logs;
CREATE TRIGGER audit_logs_no_delete BEFORE DELETE ON audit_logs
  FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_mutation();

DO $$
DECLARE
  t TEXT;
  tenant_tables TEXT[] := ARRAY[
    'school_memberships','cycles','self_evaluation_results',
    'external_evaluation_reports','external_evaluation_results','observations','gaps',
    'improvement_plans','goals','kpis','teams','actions','tasks','meetings','decisions',
    'evidences','progress_updates','risks','comprehensive_reports',
    'reality_analyses','improvement_priorities',
    'operational_plans','key_issues','operational_goals','operational_kpis','initiatives',
    'school_invitations','import_batches','import_batch_entries'
  ];
  nullable_tenant_tables TEXT[] := ARRAY['audit_logs','approval_records'];
BEGIN
  FOREACH t IN ARRAY tenant_tables LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format(
      'CREATE POLICY tenant_isolation ON %I USING (school_id = current_school_id() OR is_platform_admin())', t
    );
  END LOOP;

  FOREACH t IN ARRAY nullable_tenant_tables LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format(
      'CREATE POLICY tenant_isolation ON %I USING (school_id IS NULL OR school_id = current_school_id() OR is_platform_admin())', t
    );
  END LOOP;
END $$;
