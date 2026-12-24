import { Link } from 'react-router-dom';
import { useSettings } from '../lib/settings';
import { ROLE_LABELS } from '../lib/types';
import CopticCross from '../components/CopticCross';
import Ornament from '../components/Ornament';

const SERVICE = 'كنيسة السيدة العذراء ومار يوحنا الحبيب، فيصل';

const ROLE_HINTS: Record<string, string> = {
  student: 'ملفه الدراسي وحضوره ودرجاته ونوته الروحية',
  servant: 'حضور دفعته ودرجات أعمال السنة ومراجعة النوتة',
  amin: 'إدارة الدارسين والخدام والاعتماد المبدئي',
  assistant: 'متابعة الحضور والدرجات زي أمين الخدمة',
  priest: 'كل الصلاحيات والاعتماد النهائي والإعدادات',
  developer: 'حساب الصيانة وإعدادات النظام',
};

const SATURDAY = [
  ['٦:٠٠ – ٦:٣٠', 'رفع بخور عشية', 'لا يُحسب غياب'],
  ['٦:٣٠ – ٧:٠٠', 'فقرة افتتاحية وفقرات تعليمية', 'ترانيم وإبصالية، آية وحكاية، سؤال دفاعي، تسميع مزامير'],
  ['٧:٠٠ – ٧:٤٥', 'المحاضرة الأولى', ''],
  ['٧:٤٥ – ٨:٠٠', 'استراحة', ''],
  ['٨:٠٠ – ٨:٤٥', 'المحاضرة الثانية', ''],
  ['٨:٤٥ – ٩:٠٠', 'الختام', 'أسئلة ومسابقات ومتابعة النوتة والصلاة'],
];

const NEWS = [
  { label: 'إعلانات رسمية', text: 'كل إعلان رسمي بيظهر هنا أول ما ينزل.' },
  { label: 'فتح باب التقديم', text: 'موعد استقبال الدفعة الجديدة بيتعلن قبل الصيف.' },
  { label: 'مواعيد الامتحانات المركزية', text: 'جدول امتحانات الترم بينزل قبلها.' },
  { label: 'أيام روحية ومؤتمرات', text: 'مواعيد الأيام الروحية والمؤتمرات.' },
  { label: 'أخبار الدفعات والخريجين', text: 'تخرج دفعة جديدة ونتائجها.' },
];

const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const monthName = (m: number) => MONTHS[(m - 1 + 12) % 12];

const minutesLabel = (m: number) =>
  m % 60 === 0 ? `${Math.floor(m / 60)}:00` : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;

export default function Landing() {
  const { settings } = useSettings();

  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div className="hero-mark">
            <CopticCross size={44} className="on-teal" title="صليب قبطي" />
          </div>
          <div className="eyebrow">{SERVICE}</div>
          <h1>نظام خدمة إعداد الخدام</h1>
          <Ornament className="hero-ornament" />
          <p>
            اثنتان وأربعة كتب، سبت واحد في الأسبوع، وملف واحد لكل دارس: حضوره، أعمال سنته،
            ونوته الروحية — كل فئة بتشوف اللي يخصها بس.
          </p>
          <div className="row" style={{ marginTop: 18 }}>
            <Link className="btn btn-primary" to="/login">
              تسجيل الدخول
            </Link>
            <Link className="btn btn-ghost" to="/apply">
              متابعة طلب الالتحاق
            </Link>
          </div>
        </div>
      </section>

      <div className="wrap">
        <section className="section">
          <h2>الرؤية والرسالة والهدف</h2>
          <div className="grid two">
            <div className="card">
              <h3>رؤية الاجتماع</h3>
              <p className="muted" style={{ marginBottom: 0 }}>
                إعداد جيل خادم يخدم في ريعان شبابه، ويتعلّم قبل ما يعلّم.
              </p>
            </div>
            <div className="card">
              <h3>رسالة التأسيس</h3>
              <p className="muted" style={{ marginBottom: 0 }}>
                التعليم بالمعايشة والتلمذة والتكوين.
              </p>
            </div>
          </div>
          <div className="card" style={{ marginTop: 12 }}>
            <h3>رؤية الخادم الخريج</h3>
            <p className="muted" style={{ marginBottom: 0 }}>
              أرثوذكسي صحيح العقيدة والفكر، متأصل كنسيًا، عميق روحيًا، مفكر ومبدع، واعي لعصره،
              سوي نفسيًا، ناجح اجتماعيًا، منتمٍ لكنيسته ووطنه.
            </p>
          </div>
        </section>

        <section className="section">
          <h2>القبول والتقديم</h2>
          <div className="grid two">
            <div className="card">
              <h3>الفئة المستهدفة</h3>
              <p className="muted" style={{ marginBottom: 0 }}>
                النشء المبكر — ويفضل خلال مرحلة ثانوي، عشان يخدم في ريعان شبابه.
              </p>
            </div>
            <div className="card">
              <h3>استقبال الدفعات الجديدة</h3>
              <p className="muted" style={{ marginBottom: 0 }}>
                في صيف أولى ثانوي.
              </p>
            </div>
          </div>
          <div className="card" style={{ marginTop: 12 }}>
            <div className="spread">
              <div>
                <h3 style={{ marginBottom: 4 }}>التقديم ومتابعة الطلب</h3>
                <p className="muted" style={{ marginBottom: 0 }}>
                  التقديم أونلاين ومتابعة حالة الطلب برقم أو رمز متابعة آمن — بيتفتح في مرحلة
                  جاية.
                </p>
              </div>
              <Link className="btn btn-sm" to="/apply">
                متابعة الطلب
              </Link>
            </div>
          </div>
        </section>

        <section className="section">
          <h2>يوم السبت</h2>
          <p className="muted">السبت من ٦:٠٠ لـ ٩:٠٠ مساءً — محاضرتين وبرنامج كامل.</p>
          <div className="table-wrap table-cards">
            <table>
              <thead>
                <tr>
                  <th>الوقت</th>
                  <th>الفقرة</th>
                  <th>التفاصيل</th>
                </tr>
              </thead>
              <tbody>
                {SATURDAY.map(([time, title, detail]) => (
                  <tr key={time}>
                    <td data-label="الوقت">{time}</td>
                    <td data-label="الفقرة">{title}</td>
                    <td className="muted" data-label="التفاصيل">{detail || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="section">
          <h2>نظام الدراسة</h2>
          <div className="grid two">
            <div className="card">
              <h3>سنتان · ٤ ترمات · ٤ كتب</h3>
              <p className="muted" style={{ marginBottom: 0 }}>
                كتاب واحد في كل ترم. النجاح في الأربعة معناه التخرج، والرسوب في أي ترم بيتحفظ
                في السجل ويُعاد مع الدفعة اللي بتدرس الكتاب في وقتها.
              </p>
            </div>
            <div className="card">
              <h3>مواعيد الترمات</h3>
              {settings ? (
                <p className="muted" style={{ marginBottom: 0 }}>
                  الترم الأول من {monthName(settings.terms.firstTerm.fromMonth)} إلى{' '}
                  {monthName(settings.terms.firstTerm.toMonth)}، والترم الثاني من{' '}
                  {monthName(settings.terms.secondTerm.fromMonth)} إلى{' '}
                  {monthName(settings.terms.secondTerm.toMonth)}.
                </p>
              ) : (
                <p className="muted" style={{ marginBottom: 0 }}>
                  مواعيد الترمات بتتحدد في إعدادات النظام.
                </p>
              )}
            </div>
          </div>
        </section>

        {settings && (
          <section className="section">
            <h2>الحضور والغياب</h2>
            <p className="muted">التأخير بيتحسب وحدات غياب على حسب وقت النزول:</p>
            <div className="table-wrap table-cards">
              <table>
                <thead>
                  <tr>
                    <th>وقت النزول</th>
                    <th>المحاضرة الأولى</th>
                    <th>المحاضرة التانية</th>
                  </tr>
                </thead>
                <tbody>
                  {settings.lateRules.map((r, i) => (
                    <tr key={r.fromMinutes}>
                      <td data-label="وقت النزول">
                        {i === 0
                          ? `قبل ${minutesLabel(r.fromMinutes + 30)}`
                          : `من ${minutesLabel(r.fromMinutes)}`}
                      </td>
                      <td data-label="المحاضرة الأولى">
                        {r.firstLectureUnits === 0 ? 'حاضر' : `${r.firstLectureUnits} وحدة غياب`}
                      </td>
                      <td data-label="المحاضرة التانية">
                        {r.secondLectureUnits === 0 ? 'حاضر' : `${r.secondLectureUnits} وحدة غياب`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="grid two" style={{ marginTop: 12 }}>
              <div className="card">
                <h3>نسبة الحضور</h3>
                <p className="muted" style={{ marginBottom: 0 }}>
                  {settings.attendanceWeights.attendancePercent}% حضور +{' '}
                  {settings.attendanceWeights.questionsPercent}% درجة الأسئلة.
                </p>
              </div>
              <div className="card">
                <h3>حدود الغياب</h3>
                <p className="muted" style={{ marginBottom: 0 }}>
                  {settings.absenceLimits.scattered} غياب متقطع أو{' '}
                  {settings.absenceLimits.consecutive} متواصل ← خروج من الترم لمجموعة المستمعين.
                  ودخول الامتحان محتاج حضور أكبر من {settings.thresholds.attendancePercent}%.
                </p>
              </div>
            </div>
          </section>
        )}

        {settings && (
          <section className="section">
            <h2>النوتة وأعمال السنة</h2>
            <div className="grid two">
              <div className="card">
                <h3>النوتة الروحية</h3>
                <ul className="muted" style={{ paddingInlineStart: 18, margin: 0 }}>
                  <li>الإنجيل والصلاة {settings.notes.minBiblePrayerPercent}% على الأقل، وبحد أدنى {settings.notes.minBiblePrayerDays} يوم في الشهر.</li>
                  <li>الاعتراف {settings.notes.minConfessionPerTerm} مرات في الترم.</li>
                  <li>التناول {settings.notes.minCommunionPerMonth} مرات على الأقل كل شهر.</li>
                  <li>{settings.notes.maxMissingNoteMonths} شهور من غير نوتة ← حرمان من امتحان الترم.</li>
                </ul>
              </div>
              <div className="card">
                <h3>أعمال السنة</h3>
                <ul className="muted" style={{ paddingInlineStart: 18, margin: 0 }}>
                  {settings.work.components.map((c) => (
                    <li key={c.key}>
                      {c.label} — {c.weightPercent}%
                    </li>
                  ))}
                  <li>
                    {settings.work.adjustment?.label ?? 'البونص / خصم أعمال السنة'} — سطر منفصل،
                    بيتضاف أو بيتخصم بعد مجموع المكوّنات.
                  </li>
                  <li>دخول الامتحان محتاج إجمالي أكبر من {settings.thresholds.workPercent}%.</li>
                </ul>
              </div>
            </div>
          </section>
        )}

        <section className="section">
          <h2>أخبارنا</h2>
          <div className="grid two">
            {NEWS.map((n) => (
              <div className="card card-flat" key={n.label}>
                <div className="spread">
                  <h3 style={{ marginBottom: 4 }}>{n.label}</h3>
                  <span className="badge neutral">قريبًا</span>
                </div>
                <p className="muted" style={{ marginBottom: 0 }}>{n.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="section">
          <h2>مين بيدخل النظام</h2>
          <div className="grid two">
            {Object.entries(ROLE_LABELS).map(([role, label]) => (
              <div className="card card-flat" key={role}>
                <h3 style={{ marginBottom: 4 }}>{label}</h3>
                <p className="muted" style={{ marginBottom: 0 }}>{ROLE_HINTS[role]}</p>
              </div>
            ))}
          </div>
          <div className="row" style={{ marginTop: 18 }}>
            <Link className="btn btn-primary" to="/login">
              دخول بحسابك
            </Link>
          </div>
        </section>

        <footer className="site">
          <Ornament className="center" />
          <div className="footer-mark">
            <CopticCross size={22} />
            <span>{SERVICE}</span>
          </div>
          <p style={{ margin: '6px 0 0' }}>
            نظام خدمة إعداد الخدام — البيانات الدراسية محفوظة في Firebase، والصلاحيات بتتفحص على
            السيرفر.
          </p>
        </footer>
      </div>
    </>
  );
}
