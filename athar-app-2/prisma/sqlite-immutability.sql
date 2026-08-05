-- تشغيل مرة واحدة بعد أول migrate: sqlite3 prisma/dev.db < prisma/sqlite-immutability.sql
-- يمنع UPDATE و DELETE على audit_logs فعليًا على مستوى قاعدة البيانات،
-- وليس فقط بعدم وجود زر حذف في الواجهة — حتى وصول مباشر لقاعدة البيانات
-- لن يستطيع تعديل أو حذف سجل تدقيق موجود.

CREATE TRIGGER IF NOT EXISTS prevent_audit_log_update
BEFORE UPDATE ON audit_logs
BEGIN
  SELECT RAISE(ABORT, 'audit_logs غير قابل للتعديل: سجل التدقيق ثابت بعد إنشائه');
END;

CREATE TRIGGER IF NOT EXISTS prevent_audit_log_delete
BEFORE DELETE ON audit_logs
BEGIN
  SELECT RAISE(ABORT, 'audit_logs غير قابل للحذف: سجل التدقيق ثابت بعد إنشائه');
END;
