import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, can } from '../lib/auth';
import { ROLE_LABELS, type Student } from '../lib/types';
import { getStudent, listNotesForStudent } from '../lib/data';
import { useSettings } from '../lib/settings';
import { arabicDate, isoDaysAgo, todayISO } from '../lib/dates';

export default function Home() {
  const { profile } = useAuth();
  const { settings } = useSettings();
  const [student, setStudent] = useState<Student | null>(null);
  const [noteDays, setNoteDays] = useState<number | null>(null);

  useEffect(() => {
    if (profile?.role !== 'student' || !profile.linkedId) return;
    getStudent(profile.linkedId).then(setStudent).catch(() => undefined);
    listNotesForStudent(profile.linkedId)
      .then((notes) => {
        const since = isoDaysAgo(30);
        setNoteDays(notes.filter((n) => n.date >= since && n.status !== 'draft').length);
      })
      .catch(() => undefined);
  }, [profile]);

  if (!profile) return null;

  return (
    <div className="stack">
      <div>
        <h1>أهلاً {profile.name || ''}</h1>
        <p className="muted">
          {ROLE_LABELS[profile.role]} · {arabicDate(todayISO())}
        </p>
      </div>

      {profile.role === 'student' && (
        <>
          <div className="card">
            <div className="spread">
              <h2 style={{ marginBottom: 0 }}>ملفي</h2>
              {student && <span className="badge">{student.code}</span>}
            </div>
            {student ? (
              <>
                <p className="muted" style={{ marginTop: 8, marginBottom: 0 }}>
                  {student.name} · {student.email}
                  {student.phone ? ` · ${student.phone}` : ''}
                </p>
                {(student.serialNumber || student.deaconry) && (
                  <p className="muted" style={{ margin: '4px 0 0' }}>
                    {student.serialNumber ? `الرقم التسلسلي: ${student.serialNumber}` : ''}
                    {student.serialNumber && student.deaconry ? ' · ' : ''}
                    {student.deaconry ? `الدياكونية: ${student.deaconry}` : ''}
                  </p>
                )}
              </>
            ) : (
              <p className="muted">جاري تحميل بيانات الملف…</p>
            )}
          </div>

          <div className="grid two">
            <div className="card">
              <h3>النوتة الروحية</h3>
              <p className="muted">
                {noteDays === null
                  ? 'جاري الحساب…'
                  : `${noteDays} يوم متسجل في آخر ٣٠ يوم.`}
              </p>
              <Link className="btn btn-primary btn-sm" to="/app/note">
                سجّل نوتة النهارده
              </Link>
            </div>
            <div className="card">
              <h3>قواعد النوتة</h3>
              {settings ? (
                <ul className="muted" style={{ paddingInlineStart: 18, margin: 0 }}>
                  <li>الإنجيل والصلاة {settings.notes.minBiblePrayerPercent}% على الأقل.</li>
                  <li>بحد أدنى {settings.notes.minBiblePrayerDays} يوم في الشهر.</li>
                  <li>{settings.notes.maxMissingNoteMonths} شهور من غير نوتة ← حرمان من الامتحان.</li>
                </ul>
              ) : (
                <p className="muted">الإعدادات لسه بتتحمل.</p>
              )}
            </div>
          </div>
        </>
      )}

      {profile.role !== 'student' && (
        <div className="grid two">
          {can.recordAttendance(profile.role) && (
            <div className="card">
              <h3>حضور السبت</h3>
              <p className="muted">افتح سبت، سجّل النزول، والنظام يحسب وحدات الغياب والنسبة.</p>
              <Link className="btn btn-primary btn-sm" to="/app/attendance">
                فتح تسجيل الحضور
              </Link>
            </div>
          )}
          {can.manageStudents(profile.role) && (
            <div className="card">
              <h3>الدارسين</h3>
              <p className="muted">قائمة الدارسين، البحث، الإضافة، والتعديل — والكود بيتولد تلقائيًا.</p>
              <Link className="btn btn-sm" to="/app/students">
                إدارة الدارسين
              </Link>
            </div>
          )}
          {can.reviewNotes(profile.role) && (
            <div className="card">
              <h3>مراجعة النوتة</h3>
              <p className="muted">النوتة اللي الدارسين قدّموها، بالاعتماد أو الإرجاع.</p>
              <Link className="btn btn-sm" to="/app/review">
                مراجعة النوتة
              </Link>
            </div>
          )}
          {can.editSettings(profile.role) && !settings && (
            <div className="card">
              <h3>تهيئة النظام</h3>
              <p className="muted">الإعدادات والكتب والترمات والدفعة — كله في خطوة واحدة.</p>
              <Link className="btn btn-primary btn-sm" to="/app/setup">
                افتح التهيئة
              </Link>
            </div>
          )}
          {can.editSettings(profile.role) && (
            <div className="card">
              <h3>الإعدادات</h3>
              <p className="muted">الأوزان والحدود وقواعد التأخير — كلها بتتعدل من الشاشة.</p>
              <Link className="btn btn-sm" to="/app/settings">
                تعديل الإعدادات
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
