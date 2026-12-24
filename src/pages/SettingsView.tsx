import { useEffect, useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../lib/auth';
import { useSettings, type Settings } from '../lib/settings';
import { useToast } from '../components/Toast';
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
    <div className="form-group">
      <label>{label}</label>
      <input
        type="number"
        step={step}
        min={0}
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {hint && <div className="footnote">{hint}</div>}
    </div>
  );
}

export default function SettingsView() {
  const { profile } = useAuth();
  const { settings, error } = useSettings();
  const toast = useToast();
  const [draft, setDraft] = useState<Settings | null>(null);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (settings) setDraft(structuredClone(settings));
  }, [settings]);

  if (!draft) {
    return (
      <>
        <div className="page-head">
          <div>
            <h1>إعدادات النظام</h1>
            <p className="sub">النظام محتاج تهيئة أولى</p>
          </div>
        </div>
        <div className="empty-state-box">
          <div className="state-box-icon">⚙️</div>
          <h4>الإعدادات لسه مش متظبطة</h4>
          <p>
            النظام محتاج تهيئة أولى: الإعدادات والكتب والترمات والدفعة. ده بيحصل من شاشة واحدة، من
            غير أي سكربت.
          </p>
          <Link className="btn btn-primary" to="/app/setup">
            افتح تهيئة النظام
          </Link>
          {error && <div className="error-state-detail">{error}</div>}
        </div>
      </>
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
    setSaveError(null);
    try {
      await setDoc(
        doc(db, 'settings', 'system'),
        { ...draft, updatedAt: serverTimestamp(), updatedBy: profile.uid },
        { merge: true },
      );
      toast.push('اتحفظت الإعدادات.');
    } catch (e) {
      setSaveError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>إعدادات النظام</h1>
          <p className="sub">
            كل رقم هنا بيتقرأ منه في شاشات الحضور والنوتة وأعمال السنة. مفيش رقم ثابت في الكود.
          </p>
        </div>
        <div className="acts">
          <button className="btn btn-primary" onClick={save} disabled={busy}>
            {busy ? 'جاري الحفظ…' : 'حفظ الإعدادات'}
          </button>
          <button
            className="btn btn-outline"
            onClick={() => setDraft(structuredClone(draft))}
            disabled={busy}
          >
            تجاهل التغييرات
          </button>
        </div>
      </div>

      <div className="warning-msg">
        المرحلة الحالية بتسجل الحضور والدرجات خام، وبتعرض نسبة الحضور بس. حدود الامتحان ومكوّنات
        أعمال السنة محفوظة هنا كإعدادات، لكن مفيش أهلية ولا نجاح/رسوب بيتحسب لحد ما القواعد النهائية
        تتقرر.
      </div>

      <div className="card">
        <div className="card-title">
          <span className="icon" aria-hidden="true">
            ✅
          </span>
          الحضور
        </div>
        <div className="gold-line" />
        <div className="form-grid">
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

        <div className="block-head">
          <h3>قواعد التأخير (وحدات غياب)</h3>
        </div>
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
                  <td data-label="من دقيقة">
                    <input
                      className="quick-eval-input"
                      type="number"
                      value={r.fromMinutes}
                      onChange={(e) =>
                        patch((d) => (d.lateRules[i].fromMinutes = Number(e.target.value)))
                      }
                    />
                  </td>
                  <td data-label="المحاضرة الأولى">
                    <input
                      className="quick-eval-input"
                      type="number"
                      step="0.25"
                      value={r.firstLectureUnits}
                      onChange={(e) =>
                        patch((d) => (d.lateRules[i].firstLectureUnits = Number(e.target.value)))
                      }
                    />
                  </td>
                  <td data-label="المحاضرة التانية">
                    <input
                      className="quick-eval-input"
                      type="number"
                      step="0.25"
                      value={r.secondLectureUnits}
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
        <p className="footnote">
          الدقايق محسوبة من بداية اليوم الدراسي. ٠ = حاضر، ٠٫٢٥ = ربع محاضرة، ١ = غياب كامل.
        </p>

        <div className="form-grid" style={{ marginTop: 12 }}>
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
        <div className="card-title">
          <span className="icon" aria-hidden="true">
            📖
          </span>
          النوتة الروحية
        </div>
        <div className="gold-line" />
        <div className="form-grid">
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
        <div className="card-title">
          <span className="icon" aria-hidden="true">
            📊
          </span>
          أعمال السنة
        </div>
        <div className="gold-line" />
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
                  <td data-label="المكوّن">
                    <span className="staff-name">{c.label}</span>
                  </td>
                  <td data-label="الوزن %">
                    <input
                      className="quick-eval-input"
                      type="number"
                      value={c.weightPercent}
                      onChange={(e) =>
                        patch((d) => (d.work.components[i].weightPercent = Number(e.target.value)))
                      }
                    />
                  </td>
                  <td data-label="الدرجة العظمى">
                    <input
                      className="quick-eval-input"
                      type="number"
                      value={c.maxScore}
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
        <p className="footnote">
          إجمالي الأوزان الحالي: {draft.work.components.reduce((s, c) => s + c.weightPercent, 0)}%
        </p>

        <div className="note-card" style={{ marginTop: 12 }}>
          <div className="note-body">
            <b>{draft.work.adjustment?.label ?? 'البونص / خصم أعمال السنة'}</b> — سطر منفصل مش مكوّن:
            بيتضاف أو بيتخصم بعد مجموع المكوّنات الخمسة.
          </div>
        </div>
        <div className="form-grid" style={{ marginTop: 12 }}>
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

      {saveError && <div className="danger-msg">{saveError}</div>}

      <div className="btn-row" style={{ marginBottom: 24 }}>
        <button className="btn btn-primary" onClick={save} disabled={busy}>
          {busy ? 'جاري الحفظ…' : 'حفظ الإعدادات'}
        </button>
        <button
          className="btn btn-outline"
          onClick={() => setDraft(structuredClone(draft))}
          disabled={busy}
        >
          تجاهل التغييرات
        </button>
      </div>
    </>
  );
}
