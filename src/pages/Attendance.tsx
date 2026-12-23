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
import { lectureAbsences, minutesLate } from '../lib/attendance';
import { arabicDate, nowTime, todayISO, weekdayIndex } from '../lib/dates';
import type { Batch, Session, Student } from '../lib/types';

interface Offering {
  id: string;
  label: string;
  batchId: string;
}

interface RowState {
  arrivedAt: string;
  questions: string;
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

  // الدفعات (ولو فيه offerings في قاعدة البيانات بنستخدمها هي)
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
          fromDb.length > 0
            ? fromDb
            : batches.map((b: Batch) => ({ id: b.id, batchId: b.id, label: b.name }));
        setOfferings(list);
        if (list.length > 0) setOfferingId((prev) => prev || list[0].id);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // دارسين الدفعة
  useEffect(() => {
    if (!offeringId) return;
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
          for (const s of inBatch) {
            next[s.id] = prev[s.id] ?? {
              arrivedAt: settings?.sessionStartTime ?? '18:00',
              questions: '',
              absent: false,
            };
          }
          return next;
        });
      })
      .catch((e: Error) => setError(e.message));
  }, [offeringId, offerings, settings]);

  // لو السبت ده اتسجل قبل كده، نحمّل المسجل
  useEffect(() => {
    if (!offeringId || !date) return;
    (async () => {
      try {
        const snap = await getDocs(
          query(collection(db, 'sessions'), orderBy('date', 'desc')),
        );
        const found = snap.docs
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
            next[sid] = {
              arrivedAt: (rec.arrivedAt as string) ?? '',
              questions: String(rec.questionsScore ?? ''),
              absent: Boolean(rec.fullAbsence),
            };
          }
          return next;
        });
      } catch {
        // مش مشكلة: السبت ده جديد
      }
    })();
  }, [offeringId, date]);

  const isStudyDay = settings ? weekdayIndex(date) === settings.studyDay : true;

  const computed = useMemo(() => {
    if (!settings) return {} as Record<string, { units: number; label: string }>;
    const out: Record<string, { units: number; label: string }> = {};
    for (const s of students) {
      const row = rows[s.id];
      if (!row) continue;
      if (row.absent) {
        out[s.id] = { units: settings.lecturesPerSession, label: 'غياب كامل' };
        continue;
      }
      const lectures = lectureAbsences(settings, row.arrivedAt || settings.sessionStartTime);
      const units = lectures.reduce((sum, l) => sum + l.absenceUnits, 0);
      const label =
        units === 0 ? 'حاضر' : units >= settings.lecturesPerSession ? 'غياب كامل' : `${units} وحدة غياب`;
      out[s.id] = { units, label };
    }
    return out;
  }, [rows, students, settings]);

  const totals = useMemo(() => {
    const values = Object.values(computed);
    return {
      present: values.filter((v) => v.units === 0).length,
      partial: values.filter((v) => v.units > 0 && v.units < (settings?.lecturesPerSession ?? 2)).length,
      absent: values.filter((v) => v.units >= (settings?.lecturesPerSession ?? 2)).length,
    };
  }, [computed, settings]);

  const save = async () => {
    if (!settings || !profile) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const created = await ensureSession(date, offeringId, settings.lecturesPerSession);
      setSession(created);
      const drafts: AttendanceDraft[] = students.map((s) => {
        const row = rows[s.id] ?? { arrivedAt: settings.sessionStartTime, questions: '', absent: false };
        const arrivedAt = row.absent ? '' : row.arrivedAt || settings.sessionStartTime;
        const lectures = row.absent
          ? Array.from({ length: settings.lecturesPerSession }, () => ({
              status: 'absent',
              absenceUnits: 1,
            }))
          : lectureAbsences(settings, arrivedAt).map((l) => ({
              status: l.status,
              absenceUnits: l.absenceUnits,
            }));
        const questionsScore = Math.min(
          Number(row.questions || 0),
          settings.questionsMaxScore,
        );
        return {
          studentId: s.id,
          sessionId: created.id,
          date,
          arrivedAt,
          minutesLate: row.absent ? 0 : minutesLate(settings, arrivedAt),
          lectures,
          questionsScore: Number.isFinite(questionsScore) ? questionsScore : 0,
          fullAbsence: lectures.every((l) => l.absenceUnits >= 1),
        };
      });
      await saveAttendance(drafts, profile.uid);
      await markSessionHeld(created.id);
      setMessage(`اتسجل حضور ${drafts.length} دارس لسبت ${arabicDate(date)}.`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!settings) {
    return <p className="muted">{settingsError ?? 'جاري تحميل الإعدادات…'}</p>;
  }

  return (
    <div className="stack">
      <div>
        <h1>حضور السبت</h1>
        <p className="muted">
          بداية اليوم الدراسي {settings.sessionStartTime} · محاضرتين · النسبة{' '}
          {settings.attendanceWeights.attendancePercent}% حضور +{' '}
          {settings.attendanceWeights.questionsPercent}% أسئلة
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
          <p className="muted" style={{ marginBottom: 0 }}>
            مفيش دارسين منتظمين في الدفعة دي.
          </p>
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
            const row = rows[s.id] ?? { arrivedAt: settings.sessionStartTime, questions: '', absent: false };
            const calc = computed[s.id];
            return (
              <div className="student-row" key={s.id}>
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
                  <input
                    type="number"
                    inputMode="decimal"
                    aria-label={`درجة الأسئلة ${s.name}`}
                    placeholder={`أسئلة /${settings.questionsMaxScore}`}
                    min={0}
                    max={settings.questionsMaxScore}
                    value={row.questions}
                    onChange={(e) =>
                      setRows((prev) => ({ ...prev, [s.id]: { ...prev[s.id], questions: e.target.value } }))
                    }
                  />
                  <button
                    type="button"
                    className={`btn-sm ${row.absent ? 'btn-danger' : ''}`}
                    onClick={() =>
                      setRows((prev) => ({
                        ...prev,
                        [s.id]: { ...prev[s.id], absent: !prev[s.id].absent },
                      }))
                    }
                  >
                    {row.absent ? 'غايب' : 'حاضر'}
                  </button>
                  <span className="units">{calc?.label ?? '—'}</span>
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
