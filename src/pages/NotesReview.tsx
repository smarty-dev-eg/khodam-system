import { useEffect, useState } from 'react';
import { useAuth } from '../lib/auth';
import { useSettings } from '../lib/settings';
import { listSubmittedNotes, reviewNote } from '../lib/data';
import { arabicDate } from '../lib/dates';
import { useToast } from '../components/Toast';
import Modal from '../components/Modal';
import type { SpiritualNote } from '../lib/types';
import Icon from '../components/Icon';

export default function NotesReview() {
  const { profile } = useAuth();
  const { settings } = useSettings();
  const toast = useToast();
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
      toast.push(decision === 'reviewed' ? 'اتعتمدت النوتة.' : 'رجعت النوتة للدارس.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const current = notes.find((n) => n.id === openId) ?? null;
  const items = settings?.notes.items ?? [];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>مراجعة النوتة</h1>
          <p className="sub">{notes.length} نوتة مستنية المراجعة</p>
        </div>
        <div className="acts">
          <button className="btn btn-outline" onClick={load}>
            تحديث
          </button>
        </div>
      </div>

      {error && <div className="danger-msg">{error}</div>}
      {loading && (
        <div className="loading-state-box">
          <div className="state-box-icon"><Icon name="clock" size={30} /></div>
          <p>جاري التحميل…</p>
        </div>
      )}

      {!loading && notes.length === 0 && (
        <div className="empty-state-box">
          <div className="state-box-icon"><Icon name="inbox" size={30} /></div>
          <h4>مفيش نوتات مستنية المراجعة</h4>
          <p>أول ما دارس يقدّم نوتته هتظهر هنا.</p>
        </div>
      )}

      {notes.length > 0 && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>الدارس</th>
                  <th>اليوم</th>
                  <th>البنود</th>
                  <th>الحالة</th>
                  <th style={{ width: '1%' }}> </th>
                </tr>
              </thead>
              <tbody>
                {notes.map((n) => {
                  const done = items.filter((i) => n.items?.[i.key]).length;
                  return (
                    <tr key={n.id}>
                      <td data-label="الدارس">
                        <div className="staff-name">
                          {(n as SpiritualNote & { studentName?: string }).studentName ?? n.studentId}
                        </div>
                      </td>
                      <td data-label="اليوم">{arabicDate(n.date)}</td>
                      <td data-label="البنود">
                        {done} من {items.length}
                      </td>
                      <td data-label="الحالة">
                        <span className="chip warn">تحت المراجعة</span>
                      </td>
                      <td data-label="إجراءات">
                        <div className="table-actions">
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              setOpenId(n.id);
                              setReviewText('');
                            }}
                          >
                            مراجعة
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(current)}
        title="مراجعة نوتة"
        icon="search"
        onClose={() => setOpenId(null)}
        footer={
          current && (
            <>
              <button className="btn btn-primary" disabled={busy} onClick={() => decide(current, 'reviewed')}>
                اعتماد
              </button>
              <button className="btn btn-outline" disabled={busy} onClick={() => decide(current, 'draft')}>
                إرجاع للدارس
              </button>
              <button className="btn btn-ghost" onClick={() => setOpenId(null)}>
                إلغاء
              </button>
            </>
          )
        }
      >
        {current && (
          <>
            <p className="sub-note">
              {(current as SpiritualNote & { studentName?: string }).studentName ?? current.studentId} ·{' '}
              {arabicDate(current.date)}
            </p>
            <div className="gold-line" />
            <div className="grid-2">
              {items.map((i) => (
                <div key={i.key} className={`chip ${current.items?.[i.key] ? 'ok' : 'bad'}`}>
                  <span aria-hidden="true">{current.items?.[i.key] ? '✓' : '✗'}</span>
                  {i.label}
                </div>
              ))}
            </div>
            {current.note && (
              <div className="note-card" style={{ marginTop: 16 }}>
                <div className="note-header">
                  <span>ملاحظة الدارس</span>
                </div>
                <div className="note-body">{current.note}</div>
              </div>
            )}
            <div className="form-group" style={{ marginTop: 16 }}>
              <label htmlFor="rev-note">ملاحظة المراجعة (اختياري)</label>
              <textarea
                id="rev-note"
                rows={2}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
              />
            </div>
          </>
        )}
      </Modal>
    </>
  );
}
