import { useEffect, useState } from 'react';
import { Timestamp } from 'firebase/firestore';
import { useAuth } from '../lib/auth';
import { useSettings } from '../lib/settings';
import { getNote, listNotesForStudent, saveNote } from '../lib/data';
import { arabicDate, isoDaysAgo, todayISO } from '../lib/dates';
import type { SpiritualNote } from '../lib/types';

export default function NoteEntry() {
  const { profile } = useAuth();
  const { settings } = useSettings();
  const [date, setDate] = useState(todayISO());
  const [items, setItems] = useState<Record<string, boolean>>({});
  const [note, setNote] = useState('');
  const [status, setStatus] = useState<SpiritualNote['status']>('draft');
  const [recent, setRecent] = useState<SpiritualNote[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const daysBack = settings?.notes.entryDaysBack ?? 1;
  const allowed = Array.from({ length: daysBack + 1 }, (_, i) => isoDaysAgo(i));

  useEffect(() => {
    if (!profile?.linkedId) return;
    listNotesForStudent(profile.linkedId).then((n) => setRecent(n.slice(0, 10))).catch(() => undefined);
  }, [profile, message]);

  useEffect(() => {
    if (!profile?.linkedId) return;
    setMessage(null);
    getNote(profile.linkedId, date)
      .then((existing) => {
        setItems(existing?.items ?? {});
        setNote(existing?.note ?? '');
        setStatus(existing?.status ?? 'draft');
      })
      .catch(() => undefined);
  }, [profile, date]);

  if (!settings) return <p className="muted">جاري تحميل الإعدادات…</p>;
  if (!profile?.linkedId) return <p className="muted">حسابك مش مربوط بملف دارس.</p>;

  const linkedId = profile.linkedId;
  const locked = status === 'reviewed';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await saveNote(
        {
          id: `${linkedId}_${date}`,
          studentId: linkedId,
          date,
          items,
          note,
          dayTs: Timestamp.fromDate(new Date(`${date}T00:00:00`)),
          status: 'submitted',
        },
        profile.name,
      );
      setStatus('submitted');
      setMessage('اتقدّمت النوتة للمراجعة.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack">
      <div>
        <h1>النوتة الروحية</h1>
        <p className="muted">
          بتتسجل النهارده وأمس بس — الأيام اللي فاتت بتتقفل، والتعديل عليها بطلب مراجعة.
        </p>
      </div>

      <div className="card card-flat">
        <div className="field" style={{ marginBottom: 0 }}>
          <label>اليوم</label>
          <div className="row">
            {allowed.map((d) => (
              <button
                key={d}
                type="button"
                className={`tab${date === d ? ' active' : ''}`}
                onClick={() => setDate(d)}
              >
                {d === todayISO() ? 'النهارده' : 'أمس'} · {arabicDate(d).split('،')[0]}
              </button>
            ))}
          </div>
        </div>
      </div>

      <form className="card" onSubmit={submit}>
        <h3>{arabicDate(date)}</h3>
        <div className="grid two">
          {settings.notes.items.map((item) => (
            <label
              key={item.key}
              style={{
                display: 'flex',
                gap: 10,
                alignItems: 'center',
                border: '1px solid var(--line)',
                borderRadius: 12,
                padding: '10px 12px',
                fontWeight: 500,
                marginBottom: 0,
              }}
            >
              <input
                type="checkbox"
                style={{ width: 20, height: 20, minHeight: 20, accentColor: '#0f766e' }}
                checked={Boolean(items[item.key])}
                disabled={locked}
                onChange={(e) => setItems((prev) => ({ ...prev, [item.key]: e.target.checked }))}
              />
              {item.label}
            </label>
          ))}
        </div>

        <div className="field" style={{ marginTop: 14 }}>
          <label htmlFor="note">ملاحظة (اختياري)</label>
          <textarea
            id="note"
            rows={3}
            value={note}
            disabled={locked}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        {locked && (
          <div className="note ok" style={{ marginBottom: 12 }}>
            النوتة دي اتعتمدت من الخادم — مينفعش تتعدل.
          </div>
        )}
        {error && <div className="note danger" style={{ marginBottom: 12 }}>{error}</div>}
        {message && <div className="note ok" style={{ marginBottom: 12 }}>{message}</div>}

        <button className="btn-primary btn-block" type="submit" disabled={busy || locked}>
          {busy ? 'جاري الحفظ…' : status === 'submitted' ? 'تحديث النوتة المقدَّمة' : 'تقديم النوتة'}
        </button>
      </form>

      <div className="card">
        <h3>آخر النوتات</h3>
        {recent.length === 0 && <p className="muted" style={{ marginBottom: 0 }}>مفيش نوتات مسجلة لسه.</p>}
        {recent.map((n) => (
          <div className="student-row" key={n.id}>
            <div>{arabicDate(n.date)}</div>
            <span
              className={`badge${
                n.status === 'reviewed' ? '' : n.status === 'submitted' ? ' warn' : ' neutral'
              }`}
            >
              {n.status === 'reviewed' ? 'معتمدة' : n.status === 'submitted' ? 'تحت المراجعة' : 'مسودة'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
