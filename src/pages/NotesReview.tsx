import { useEffect, useState } from 'react';
import { useAuth } from '../lib/auth';
import { useSettings } from '../lib/settings';
import { listSubmittedNotes, reviewNote } from '../lib/data';
import { arabicDate } from '../lib/dates';
import type { SpiritualNote } from '../lib/types';

export default function NotesReview() {
  const { profile } = useAuth();
  const { settings } = useSettings();
  const [notes, setNotes] = useState<SpiritualNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const [reviewText, setReviewText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    listSubmittedNotes()
      .then(setNotes)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const decide = async (note: SpiritualNote, decision: 'reviewed' | 'draft') => {
    if (!profile) return;
    setBusy(true);
    setError(null);
    try {
      await reviewNote(note.id, decision, { uid: profile.uid, name: profile.name }, reviewText);
      setNotes((prev) => prev.filter((n) => n.id !== note.id));
      setOpenId(null);
      setReviewText('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack">
      <div className="spread">
        <div>
          <h1>مراجعة النوتة</h1>
          <p className="muted">{notes.length} نوتة مستنية المراجعة</p>
        </div>
        <button className="btn-sm" onClick={load}>
          تحديث
        </button>
      </div>

      {error && <div className="note danger">{error}</div>}
      {loading && <p className="muted">جاري التحميل…</p>}
      {!loading && notes.length === 0 && (
        <div className="card">
          <p className="muted" style={{ marginBottom: 0 }}>مفيش نوتات مستنية المراجعة.</p>
        </div>
      )}

      {notes.map((n) => {
        const items = settings?.notes.items ?? [];
        const done = items.filter((i) => n.items?.[i.key]).length;
        return (
          <div className="card" key={n.id}>
            <div className="spread">
              <div>
                <h3 style={{ marginBottom: 2 }}>
                  {(n as SpiritualNote & { studentName?: string }).studentName ?? n.studentId}
                </h3>
                <div className="muted" style={{ fontSize: '0.8rem' }}>{arabicDate(n.date)}</div>
              </div>
              <span className="badge warn">
                {done} من {items.length}
              </span>
            </div>

            {openId === n.id ? (
              <div style={{ marginTop: 12 }}>
                <div className="grid two" style={{ marginBottom: 12 }}>
                  {items.map((i) => (
                    <div key={i.key} className="muted">
                      {n.items?.[i.key] ? '✓' : '✗'} {i.label}
                    </div>
                  ))}
                </div>
                {n.note && <p className="muted">ملاحظة الدارس: {n.note}</p>}
                <div className="field">
                  <label htmlFor={`rev-${n.id}`}>ملاحظة المراجعة (اختياري)</label>
                  <textarea
                    id={`rev-${n.id}`}
                    rows={2}
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                  />
                </div>
                <div className="row">
                  <button
                    className="btn-primary btn-sm"
                    disabled={busy}
                    onClick={() => decide(n, 'reviewed')}
                  >
                    اعتماد
                  </button>
                  <button className="btn-sm" disabled={busy} onClick={() => decide(n, 'draft')}>
                    إرجاع للدارس
                  </button>
                  <button className="btn-ghost btn-sm" onClick={() => setOpenId(null)}>
                    إلغاء
                  </button>
                </div>
              </div>
            ) : (
              <button
                className="btn-sm"
                style={{ marginTop: 10 }}
                onClick={() => {
                  setOpenId(n.id);
                  setReviewText('');
                }}
              >
                مراجعة
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
