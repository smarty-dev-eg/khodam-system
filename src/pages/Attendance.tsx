import { useEffect, useMemo, useState } from 'react';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../lib/auth';
import { useSettings } from '../lib/settings';
import {
  ensureSession,
  listAttendanceForSession,
  listBatches,
  listStudents,
  markSessionHeld,
  saveAttendance,
  type AttendanceDraft,
} from '../lib/data';
import { lectureAbsences, lecturePercent, minutesLate } from '../lib/attendance';
import { arabicDate, nowTime, todayISO, weekdayIndex } from '../lib/dates';
import { Link } from 'react-router-dom';
import type { Batch, Session, Student } from '../lib/types';

interface Offering {
  id: string;
  label: string;
  batchId: string;
}

interface RowState {
  arrivedAt: string;
  /** درجة أسئلة كل محاضرة، بالترتيب */
  questions: string[];
  absent: boolean;
}

export default function Attendance() {
  const { profile } = useAuth();
  const { settings, error: settingsError } = useSettings();

  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [offeringId, setOfferingId] = useState('');
  const [date, setDate] = useState(todayISO());
  const [students, setStudents] = useState<Student[]>([]);
  const [rows, setRows] = useState<Record<string, RowState>>({});
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const lectureCount = settings?.lecturesPerSession ?? 2;
  const emptyRow = (arrivedAt: string): RowState => ({
    arrivedAt,
    questions: Array.from({ length: lectureCount }, () => ''),
    absent: false,
  });

  useEffect(() => {
    (async () => {
      try {
        const [batches, offeringSnap] = await Promise.all([
          listBatches(),
          getDocs(query(collection(db, 'offerings'), orderBy('termId', 'desc'))),
        ]);
        const fromDb: Offering[] = offeringSnap.docs.map((d) => {
          const data = d.data() as { batchId?: string; bookId?: string; termId?: string };
          return {
            id: d.id,
            batchId: data.batchId ?? '',
            label: `${data.termId ?? ''} · ${data.bookId ?? ''}`.trim() || d.id,
          };
        });
        const list =
          fromDb.length > 0 ? fromDb : batches.map((b: Batch) => ({ id: b.id, batchId: b.id, label: b.name }));
        setOfferings(list);
        if (list.length > 0) setOfferingId((prev) => prev || list[0].id);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!offeringId || !settings) return;
    const offering = offerings.find((o) => o.id === offeringId);
    if (!offering) return;
    listStudents()
      .then((all) => {
        const inBatch = all.filter(
          (s) => s.batchId === offering.batchId && (s.status === 'active' || s.status === 'listener'),
        );
        setStudents(inBatch);
        setRows((prev) => {
          const next: Record<string, RowState> = {};
          for (const s of inBatch) next[s.id] = prev[s.id] ?? emptyRow(settings.sessionStartTime);
          return next;
        });
      })
      .catch((e: Error) => setError(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offeringId, offerings, settings]);

  useEffect(() => {
    if (!offeringId || !date) return;
    (async () => {
      try {
        const snap = await getDocs(query(collection(db, 'sessions'), orderBy('date', 'desc')));
        const found =
          snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<Session, 'id'>) }))
            .find((s) => s.offeringId === offeringId && s.date === date) ?? null;
        setSession(found);
        if (!found) return;
        const existing = await listAttendanceForSession(found.id);
        if (existing.length === 0) return;
        setRows((prev) => {
          const next = { ...prev };
          for (const rec of existing) {
            const sid = rec.studentId as string;
            const lectures = (rec.lectures as { questionsScore?: number }[] | undefined) ?? [];
            next[sid] = {
              arrivedAt: (rec.arrivedAt as string) ?? '',
              questions: Array.from({ length: lectureCount }, (_, i) =>
                lectures[i]?.questionsScore != null ? String(lectures[i].questionsScore) : '',
              ),
              absent: Boolean(rec.fullAbsence),
            };
          }
          return next;
        });
      } catch {
        // السبت ده جديد
      }
    })();
  }, [offeringId, date, lectureCount]);

  const isStudyDay = settings ? weekdayIndex(date) === settings.studyDay : true;

  const computed = useMemo(() => {
    if (!settings) return {} as Record<string, { units: number; label: string; score: number }>;
    const out: Record<string, { units: number; label: string; score: number }> = {};
    for (const s of students) {
      const row = rows[s.id];
      if (!row) continue;
      if (row.absent) {
        out[s.id] = { units: settings.lecturesPerSession, label: 'غياب كامل', score: 0 };
        continue;
      }
      const lectures = lectureAbsences(settings, row.arrivedAt || settings.sessionStartTime);
      const units = lectures.reduce((sum, l) => sum + l.absenceUnits, 0);
      const score =
        lectures.reduce(
          (sum, l, i) => sum + lecturePercent(settings, l.absenceUnits, Number(row.questions[i] || 0)),
          0,
        ) / Math.max(lectures.length, 1);
      const label =
        units === 0 ? 'حاضر' : units >= settings.lecturesPerSession ? 'غياب كامل' : `${units} وحدة غياب`;
      out[s.id] = { units, label, score: Math.round(score * 10) / 10 };
    }
    return out;
  }, [rows, students, settings]);

  const totals = useMemo(() => {
    const values = Object.values(computed);
    return {
      present: values.filter((v) => v.units === 0).length,
      partial: values.filter((v) => v.units > 0 && v.units < lectureCount).length,
      absent: values.filter((v) => v.units >= lectureCount).length,
    };
  }, [computed, lectureCount]);

  const save = async () => {
    if (!settings || !profile) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const created = await ensureSession(date, offeringId, settings.lecturesPerSession);
      setSession(created);
      const drafts: AttendanceDraft[] = students.map((s) => {
        const row = rows[s.id] ?? emptyRow(settings.sessionStartTime);
        const arrivedAt = row.absent ? '' : row.arrivedAt || settings.sessionStartTime;
        const absences = row.absent
          ? Array.from({ length: settings.lecturesPerSession }, () => ({
              status: 'absent',
              absenceUnits: 1,
            }))
          : lectureAbsences(settings, arrivedAt);
        const lectures = absences.map((l, i) => {
          const raw = Number(row.questions[i] || 0);
          const q = Math.min(Number.isFinite(raw) ? raw : 0, settings.questionsMaxScore);
          return { status: l.status, absenceUnits: l.absenceUnits, questionsScore: q };
        });
        return {
          studentId: s.id,
          sessionId: created.id,
          date,
          arrivedAt,
          minutesLate: row.absent ? 0 : minutesLate(settings, arrivedAt),
          lectures,
          questionsScore: lectures.reduce((sum, l) => sum + l.questionsScore, 0),
          fullAbsence: lectures.every((l) => l.absenceUnits >= 1),
        };
      });
      await saveAttendance(drafts, profile.uid);
      await markSessionHeld(created.id);
      setMessage(`اتسجل حضور ${drafts.length} دارس لسبت ${arabicDate(date)} — أسئلة لكل محاضرة.`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!settings) {
    return (
      <div className="card">
        <h1>الإعدادات لسه مش متظبطة</h1>
        <p className="muted">
          شاشة الحضور بتحسب من إعدادات الترم، فمحتاجة تهيئة أولى الأول.
        </p>
        <Link className="btn btn-primary" to="/app/setup">
          افتح تهيئة النظام
        </Link>
        {settingsError && <p className="muted" style={{ marginTop: 10, fontSize: '0.8rem' }}>{settingsError}</p>}
      </div>
    );
  }

  return (
    <div className="stack">
      <div>
        <h1>حضور السبت</h1>
        <p className="muted">
          بداية اليوم {settings.sessionStartTime} · {lectureCount} محاضرات · كل محاضرة{' '}
          {settings.lectureWeights.attendancePercent} حضور + {settings.lectureWeights.questionsPercent}{' '}
          أسئلة · أسئلة المحاضرة من {settings.questionsMaxScore}
        </p>
      </div>

      <div className="card card-flat">
        <div className="grid two">
          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="offering">الدفعة</label>
            <select id="offering" value={offeringId} onChange={(e) => setOfferingId(e.target.value)}>
              {offerings.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="date">تاريخ السبت</label>
            <input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>
        {!isStudyDay && (
          <div className="note warn" style={{ marginTop: 12 }}>
            التاريخ ده مش يوم الدراسة في الإعدادات ({arabicDate(date)}).
          </div>
        )}
        {session?.status === 'held' && (
          <div className="note ok" style={{ marginTop: 12 }}>
            السبت ده متسجل قبل كده — أي حفظ هيعدّل السجلات الموجودة.
          </div>
        )}
      </div>

      {loading && <p className="muted">جاري التحميل…</p>}
      {!loading && students.length === 0 && (
        <div className="card">
          <p className="muted" style={{ marginBottom: 0 }}>مفيش دارسين منتظمين في الدفعة دي.</p>
        </div>
      )}

      {students.length > 0 && (
        <div className="card">
          <div className="spread" style={{ marginBottom: 8 }}>
            <h3 style={{ marginBottom: 0 }}>{students.length} دارس</h3>
            <span className="muted" style={{ fontSize: '0.8rem' }}>
              حاضر {totals.present} · متأخر {totals.partial} · غايب {totals.absent}
            </span>
          </div>

          {students.map((s) => {
            const row = rows[s.id] ?? emptyRow(settings.sessionStartTime);
            const calc = computed[s.id];
            return (
              <div className="student-row att-row" key={s.id}>
                <div>
                  <div>{s.name}</div>
                  <div className="muted" style={{ fontSize: '0.74rem' }}>{s.code}</div>
                </div>
                <div className="controls">
                  <input
                    type="time"
                    aria-label={`وقت نزول ${s.name}`}
                    value={row.absent ? '' : row.arrivedAt}
                    disabled={row.absent}
                    onChange={(e) =>
                      setRows((prev) => ({
                        ...prev,
                        [s.id]: { ...prev[s.id], arrivedAt: e.target.value, absent: false },
                      }))
                    }
                  />
                  <div className="lecture-scores">
                    {Array.from({ length: lectureCount }, (_, i) => (
                      <label key={i} className="lecture-score">
                        <span>أسئلة {i + 1}</span>
                        <input
                          type="number"
                          inputMode="decimal"
                          dir="ltr"
                          min={0}
                          max={settings.questionsMaxScore}
                          disabled={row.absent}
                          placeholder={`من ${settings.questionsMaxScore}`}
                          value={row.questions[i] ?? ''}
                          onChange={(e) =>
                            setRows((prev) => {
                              const questions = [...prev[s.id].questions];
                              questions[i] = e.target.value;
                              return { ...prev, [s.id]: { ...prev[s.id], questions } };
                            })
                          }
                        />
                      </label>
                    ))}
                  </div>
                  <button
                    type="button"
                    className={`btn-sm ${row.absent ? 'btn-danger' : ''}`}
                    onClick={() =>
                      setRows((prev) => ({ ...prev, [s.id]: { ...prev[s.id], absent: !prev[s.id].absent } }))
                    }
                  >
                    {row.absent ? 'غايب' : 'حاضر'}
                  </button>
                  <span className="units">
                    {calc ? `${calc.label} · ${calc.score}/100` : '—'}
                  </span>
                </div>
              </div>
            );
          })}

          {error && <div className="note danger" style={{ marginTop: 12 }}>{error}</div>}
          {message && <div className="note ok" style={{ marginTop: 12 }}>{message}</div>}

          <div className="row" style={{ marginTop: 14 }}>
            <button className="btn-primary" onClick={save} disabled={busy}>
              {busy ? 'جاري الحفظ…' : 'حفظ حضور السبت'}
            </button>
            <button
              className="btn-ghost btn-sm"
              type="button"
              onClick={() => {
                const now = nowTime();
                setRows((prev) => {
                  const next = { ...prev };
                  for (const s of students) next[s.id] = { ...next[s.id], arrivedAt: now, absent: false };
                  return next;
                });
              }}
            >
              الجميع نزل {nowTime()}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
