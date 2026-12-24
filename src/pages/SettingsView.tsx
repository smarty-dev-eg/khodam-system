import { useEffect, useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../lib/auth';
import { useSettings, type Settings } from '../lib/settings';
import { Link } from 'react-router-dom';

function Num({
  label,
  value,
  onChange,
  step = '1',
  hint,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step?: string;
  hint?: string;
}) {
  return (
    <div className="field">
      <label>{label}</label>
      <input
        type="number"
        step={step}
        min={0}
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {hint && <div className="hint">{hint}</div>}
    </div>
  );
}

export default function SettingsView() {
  const { profile } = useAuth();
  const { settings, error } = useSettings();
  const [draft, setDraft] = useState<Settings | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (settings) setDraft(structuredClone(settings));
  }, [settings]);

  if (!draft) {
    return (
      <div className="card">
        <h1>الإعدادات لسه مش متظبطة</h1>
        <p className="muted">
          النظام محتاج تهيئة أولى: الإعدادات والكتب والترمات والدفعة. ده بيحصل من شاشة واحدة،
          من غير أي سكربت.
        </p>
        <Link className="btn btn-primary" to="/app/setup">
          افتح تهيئة النظام
        </Link>
        {error && <p className="muted" style={{ marginTop: 10, fontSize: '0.8rem' }}>{error}</p>}
      </div>
    );
  }

  const patch = (fn: (d: Settings) => void) => {
    const next = structuredClone(draft);
    fn(next);
    setDraft(next);
  };

  const save = async () => {
    if (!profile) return;
    setBusy(true);
    setMessage(null);
    setSaveError(null);
    try {
      await setDoc(
        doc(db, 'settings', 'system'),
        { ...draft, updatedAt: serverTimestamp(), updatedBy: profile.uid },
        { merge: true },
      );
      setMessage('اتحفظت الإعدادات. أي حساب هيفتح الشاشة من جديد هيقرأ الأرقام الجديدة.');
    } catch (e) {
      setSaveError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack">
      <div>
        <h1>إعدادات النظام</h1>
        <p className="muted">
          كل رقم هنا بيتقرأ منه في شاشات الحضور والنوتة وأعمال السنة. مفيش رقم ثابت في الكود.
          للتغيير لترم واحد بس، اعمل مستند <code>settings/term_&lt;termId&gt;</code> بالقيم المختلفة.
        </p>
        <div className="note warn">
          المرحلة الحالية بتسجل الحضور والدرجات خام، وبتعرض نسبة الحضور بس. حدود الامتحان
          ومكوّنات أعمال السنة محفوظة هنا كإعدادات، لكن مفيش أهلية ولا نجاح/رسوب بيتحسب
          لحد ما القواعد النهائية تتقرر.
        </div>
      </div>

      <div className="card">
        <h2>الحضور</h2>
        <div className="grid two">
          <Num
            label="وزن الحضور %"
            value={draft.attendanceWeights.attendancePercent}
            onChange={(v) => patch((d) => (d.attendanceWeights.attendancePercent = v))}
          />
          <Num
            label="وزن الأسئلة %"
            value={draft.attendanceWeights.questionsPercent}
            onChange={(v) => patch((d) => (d.attendanceWeights.questionsPercent = v))}
          />
          <Num
            label="حضور المحاضرة الواحدة %"
            value={draft.lectureWeights?.attendancePercent ?? 0}
            onChange={(v) => patch((d) => (d.lectureWeights.attendancePercent = v))}
            hint="٥٠/٥٠ على المحاضرتين: كل محاضرة ٢٥ حضور + ٢٥ أسئلة"
          />
          <Num
            label="أسئلة المحاضرة الواحدة %"
            value={draft.lectureWeights?.questionsPercent ?? 0}
            onChange={(v) => patch((d) => (d.lectureWeights.questionsPercent = v))}
          />
          <Num
            label="درجة أسئلة المحاضرة الواحدة"
            value={draft.questionsMaxScore}
            onChange={(v) => patch((d) => (d.questionsMaxScore = v))}
          />
          <Num
            label="بداية اليوم الدراسي (دقيقة من منتصف الليل)"
            value={draft.sessionStartTime
              .split(':')
              .reduce((acc, part, i) => acc + Number(part) * (i === 0 ? 60 : 1), 0)}
            onChange={(v) =>
              patch(
                (d) =>
                  (d.sessionStartTime = `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(
                    v % 60,
                  ).padStart(2, '0')}`),
              )
            }
            hint={`الحالي ${draft.sessionStartTime}`}
          />
        </div>

        <h3 style={{ marginTop: 10 }}>قواعد التأخير (وحدات غياب)</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>من دقيقة</th>
                <th>المحاضرة الأولى</th>
                <th>المحاضرة التانية</th>
              </tr>
            </thead>
            <tbody>
              {draft.lateRules.map((r, i) => (
                <tr key={i}>
                  <td>
                    <input
                      type="number"
                      value={r.fromMinutes}
                      style={{ width: 90 }}
                      onChange={(e) =>
                        patch((d) => (d.lateRules[i].fromMinutes = Number(e.target.value)))
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      step="0.25"
                      value={r.firstLectureUnits}
                      style={{ width: 90 }}
                      onChange={(e) =>
                        patch((d) => (d.lateRules[i].firstLectureUnits = Number(e.target.value)))
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      step="0.25"
                      value={r.secondLectureUnits}
                      style={{ width: 90 }}
                      onChange={(e) =>
                        patch((d) => (d.lateRules[i].secondLectureUnits = Number(e.target.value)))
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted" style={{ fontSize: '0.8rem', marginTop: 8 }}>
          الدقايق محسوبة من بداية اليوم الدراسي. ٠ = حاضر، ٠٫٢٥ = ربع محاضرة، ١ = غياب كامل.
        </p>

        <div className="grid two" style={{ marginTop: 10 }}>
          <Num
            label="حد الغياب المتقطع"
            value={draft.absenceLimits.scattered}
            onChange={(v) => patch((d) => (d.absenceLimits.scattered = v))}
          />
          <Num
            label="حد الغياب المتواصل"
            value={draft.absenceLimits.consecutive}
            onChange={(v) => patch((d) => (d.absenceLimits.consecutive = v))}
          />
          <Num
            label="أقل نسبة حضور لدخول الامتحان %"
            value={draft.thresholds.attendancePercent}
            onChange={(v) => patch((d) => (d.thresholds.attendancePercent = v))}
          />
          <Num
            label="أقل نسبة أعمال سنة %"
            value={draft.thresholds.workPercent}
            onChange={(v) => patch((d) => (d.thresholds.workPercent = v))}
          />
        </div>
      </div>

      <div className="card">
        <h2>النوتة الروحية</h2>
        <div className="grid two">
          <Num
            label="أقل نسبة إنجيل وصلاة %"
            value={draft.notes.minBiblePrayerPercent}
            onChange={(v) => patch((d) => (d.notes.minBiblePrayerPercent = v))}
          />
          <Num
            label="أقل عدد أيام في الشهر"
            value={draft.notes.minBiblePrayerDays}
            onChange={(v) => patch((d) => (d.notes.minBiblePrayerDays = v))}
          />
          <Num
            label="عدد مرات الاعتراف في الترم"
            value={draft.notes.minConfessionPerTerm}
            onChange={(v) => patch((d) => (d.notes.minConfessionPerTerm = v))}
          />
          <Num
            label="عدد مرات التناول في الشهر"
            value={draft.notes.minCommunionPerMonth}
            onChange={(v) => patch((d) => (d.notes.minCommunionPerMonth = v))}
          />
          <Num
            label="عدد شهور من غير نوتة قبل الحرمان"
            value={draft.notes.maxMissingNoteMonths ?? 3}
            onChange={(v) => patch((d) => (d.notes.maxMissingNoteMonths = v))}
            hint="النوتة شهرية: الحرمان بعد ٣ شهور متتابعة من غير تسليم"
          />
          <Num
            label="أيام الرجوع للتسجيل"
            value={draft.notes.entryDaysBack}
            onChange={(v) => patch((d) => (d.notes.entryDaysBack = v))}
            hint="١ = النهارده وأمس"
          />
        </div>
      </div>

      <div className="card">
        <h2>أعمال السنة</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>المكوّن</th>
                <th>الوزن %</th>
                <th>الدرجة العظمى</th>
              </tr>
            </thead>
            <tbody>
              {draft.work.components.map((c, i) => (
                <tr key={c.key}>
                  <td>{c.label}</td>
                  <td>
                    <input
                      type="number"
                      value={c.weightPercent}
                      style={{ width: 90 }}
                      onChange={(e) =>
                        patch((d) => (d.work.components[i].weightPercent = Number(e.target.value)))
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      value={c.maxScore}
                      style={{ width: 90 }}
                      onChange={(e) =>
                        patch((d) => (d.work.components[i].maxScore = Number(e.target.value)))
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted" style={{ fontSize: '0.8rem', marginTop: 8 }}>
          إجمالي الأوزان الحالي:{' '}
          {draft.work.components.reduce((s, c) => s + c.weightPercent, 0)}%
        </p>

        <div className="note" style={{ marginTop: 12 }}>
          <b>{draft.work.adjustment?.label ?? 'البونص / خصم أعمال السنة'}</b> — سطر منفصل مش مكوّن:
          بيتضاف أو بيتخصم بعد مجموع المكوّنات الخمسة.
        </div>
        <div className="grid two" style={{ marginTop: 10 }}>
          <Num
            label="بونص افتراضي %"
            value={draft.work.adjustment?.defaultBonusPercent ?? 0}
            onChange={(v) => patch((d) => (d.work.adjustment.defaultBonusPercent = v))}
          />
          <Num
            label="خصم افتراضي %"
            value={draft.work.adjustment?.defaultDeductionPercent ?? 0}
            onChange={(v) => patch((d) => (d.work.adjustment.defaultDeductionPercent = v))}
          />
        </div>
      </div>

      {saveError && <div className="note danger">{saveError}</div>}
      {message && <div className="note ok">{message}</div>}

      <div className="row">
        <button className="btn-primary" onClick={save} disabled={busy}>
          {busy ? 'جاري الحفظ…' : 'حفظ الإعدادات'}
        </button>
        <button className="btn-ghost" onClick={() => setDraft(structuredClone(draft))} disabled={busy}>
          تجاهل التغييرات
        </button>
      </div>
    </div>
  );
}
