import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, can } from '../lib/auth';
import { ROLE_LABELS, type Student } from '../lib/types';
import { getStudent, listNotesForStudent } from '../lib/data';
import { useSettings } from '../lib/settings';
import { arabicDate, isoDaysAgo, todayISO } from '../lib/dates';

const STATUS_LABEL: Record<Student['status'], string> = {
  active: 'منتظم',
  listener: 'مستمع',
  withdrawn: 'منسحب',
  graduated: 'خريج',
};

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

  const isStudent = profile.role === 'student';

  return (
    <>
      <div className="dashboard-header">
        <div>
          <h2>
            <span aria-hidden="true">👋</span> أهلاً {profile.name || ''}
          </h2>
          <p style={{ opacity: 0.85, marginTop: 4 }}>
            {ROLE_LABELS[profile.role]} · {arabicDate(todayISO())}
          </p>
        </div>
        <div className="info">
          {isStudent && student && (
            <span>
              الكود <b style={{ color: 'var(--gold-light)' }}>{student.code}</b>
            </span>
          )}
          {isStudent && student && (
            <span>
              الحالة <b style={{ color: 'var(--gold-light)' }}>{STATUS_LABEL[student.status]}</b>
            </span>
          )}
          {!isStudent && settings && (
            <span>
              بداية اليوم <b style={{ color: 'var(--gold-light)' }}>{settings.sessionStartTime}</b>
            </span>
          )}
        </div>
      </div>

      {isStudent && (
        <>
          <div className="stats">
            <div className="stat">
              <div className="n">{noteDays === null ? '…' : noteDays}</div>
              <div className="l">يوم نوتة في آخر ٣٠ يوم</div>
            </div>
            <div className="stat">
              <div className="n phrase">{student?.code ?? '…'}</div>
              <div className="l">الكود الشخصي — ثابت</div>
            </div>
            <div className="stat">
              <div className="n phrase">{student ? STATUS_LABEL[student.status] : '…'}</div>
              <div className="l">حالة الملف</div>
            </div>
            <div className="stat">
              <div className="n phrase">{settings ? `${settings.notes.minBiblePrayerDays} يوم` : '…'}</div>
              <div className="l">الحد الأدنى للنوتة في الشهر</div>
            </div>
          </div>

          <div className="grid2">
            <div className="card">
              <div className="card-title">
                <span className="icon" aria-hidden="true">
                  📖
                </span>
                ملفي
              </div>
              <div className="gold-line" />
              {student ? (
                <div className="kv">
                  <span className="k">الاسم</span>
                  <span className="v">{student.name}</span>
                  <span className="k">البريد</span>
                  <span className="v">{student.email}</span>
                  <span className="k">التليفون</span>
                  <span className="v">{student.phone || '—'}</span>
                  <span className="k">الرقم التسلسلي</span>
                  <span className="v">{student.serialNumber || '—'}</span>
                  <span className="k">الدياكونية</span>
                  <span className="v">{student.deaconry || '—'}</span>
                </div>
              ) : (
                <p className="sub-note">جاري تحميل بيانات الملف…</p>
              )}
            </div>

            <div className="card">
              <div className="card-title">
                <span className="icon" aria-hidden="true">
                  ✅
                </span>
                النوتة الروحية
              </div>
              <div className="gold-line" />
              <p className="card-note">
                {noteDays === null ? 'جاري الحساب…' : `${noteDays} يوم متسجل في آخر ٣٠ يوم.`}
              </p>
              {settings && (
                <div className="lines">
                  <div className="line">
                    <span>الإنجيل والصلاة</span>
                    <b>{settings.notes.minBiblePrayerPercent}% على الأقل</b>
                  </div>
                  <div className="line">
                    <span>أيام الشهر</span>
                    <b>{settings.notes.minBiblePrayerDays} يوم بحد أدنى</b>
                  </div>
                  <div className="line">
                    <span>من غير نوتة</span>
                    <b>{settings.notes.maxMissingNoteMonths} شهور ← حرمان</b>
                  </div>
                </div>
              )}
              <div className="btn-row" style={{ marginTop: 16 }}>
                <Link className="btn btn-primary" to="/app/note">
                  سجّل نوتة النهارده
                </Link>
              </div>
            </div>
          </div>
        </>
      )}

      {!isStudent && (
        <div className="card">
          <div className="card-head">
            <div>
              <div className="card-title">
                <span className="icon" aria-hidden="true">
                  ⚡
                </span>
                المهام السريعة
              </div>
              <p className="card-note">اللي يخص دورك بس — كل إجراء بيفتح شاشته.</p>
            </div>
          </div>
          <div className="gold-line" />
          <div className="rows">
            {can.recordAttendance(profile.role) && (
              <div className="row">
                <div className="dot" aria-hidden="true">
                  ✅
                </div>
                <div>
                  <div className="t">حضور السبت</div>
                  <div className="d">افتح سبت، سجّل النزول، والنظام يحسب وحدات الغياب والنسبة.</div>
                </div>
                <div className="a">
                  <Link className="btn btn-primary btn-sm" to="/app/attendance">
                    فتح التسجيل
                  </Link>
                </div>
              </div>
            )}
            {can.manageStudents(profile.role) && (
              <div className="row">
                <div className="dot" aria-hidden="true">
                  👥
                </div>
                <div>
                  <div className="t">الدارسين</div>
                  <div className="d">قائمة الدارسين، البحث، الإضافة، والتعديل — والكود بيتولد تلقائيًا.</div>
                </div>
                <div className="a">
                  <Link className="btn btn-outline btn-sm" to="/app/students">
                    إدارة الدارسين
                  </Link>
                </div>
              </div>
            )}
            {can.reviewNotes(profile.role) && (
              <div className="row">
                <div className="dot" aria-hidden="true">
                  🔍
                </div>
                <div>
                  <div className="t">مراجعة النوتة</div>
                  <div className="d">النوتة اللي الدارسين قدّموها، بالاعتماد أو الإرجاع.</div>
                </div>
                <div className="a">
                  <Link className="btn btn-outline btn-sm" to="/app/review">
                    مراجعة النوتة
                  </Link>
                </div>
              </div>
            )}
            {can.editSettings(profile.role) && (
              <div className="row">
                <div className="dot" aria-hidden="true">
                  🧱
                </div>
                <div>
                  <div className="t">تهيئة النظام</div>
                  <div className="d">الإعدادات والكتب والترمات والدفعة — كله في خطوة واحدة.</div>
                </div>
                <div className="a">
                  <Link className={`btn ${settings ? 'btn-outline' : 'btn-primary'} btn-sm`} to="/app/setup">
                    {settings ? 'مراجعة التهيئة' : 'افتح التهيئة'}
                  </Link>
                </div>
              </div>
            )}
            {can.editSettings(profile.role) && (
              <div className="row">
                <div className="dot" aria-hidden="true">
                  ⚙️
                </div>
                <div>
                  <div className="t">الإعدادات</div>
                  <div className="d">الأوزان والحدود وقواعد التأخير — كلها بتتعدل من الشاشة.</div>
                </div>
                <div className="a">
                  <Link className="btn btn-outline btn-sm" to="/app/settings">
                    تعديل الإعدادات
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
