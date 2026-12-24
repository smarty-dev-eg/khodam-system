import { useEffect, useState } from 'react';
import { Timestamp } from 'firebase/firestore';
import { useAuth } from '../lib/auth';
import { useSettings } from '../lib/settings';
import { getNote, listNotesForStudent, saveNote } from '../lib/data';
import { arabicDate, isoDaysAgo, todayISO } from '../lib/dates';
import { useToast } from '../components/Toast';
import type { SpiritualNote } from '../lib/types';

const STATUS_LABEL: Record<SpiritualNote['status'], string> = {
  draft: 'مسودة',
  submitted: 'تحت المراجعة',
  reviewed: 'معتمدة',
};

const STATUS_CHIP: Record<SpiritualNote['status'], string> = {
  draft: 'chip',
  submitted: 'chip warn',
  reviewed: 'chip ok',
};

export default function NoteEntry() {
  const { profile } = useAuth();
  const { settings } = useSettings();
  const toast = useToast();
  const [date, setDate] = useState(todayISO());
  const [items, setItems] = useState<Record<string, boolean>>({});
  const [note, setNote] = useState('');
  const [status, setStatus] = useState<SpiritualNote['status']>('draft');
  const [recent, setRecent] = useState<SpiritualNote[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const daysBack = settings?.notes.entryDaysBack ?? 1;
  const allowed = Array.from({ length: daysBack + 1 }, (_, i) => isoDaysAgo(i));

  useEffect(() => {
    if (!profile?.linkedId) return;
    listNotesForStudent(profile.linkedId).then((n) => setRecent(n.slice(0, 10))).catch(() => undefined);
  }, [profile, status]);

  useEffect(() => {
    if (!profile?.linkedId) return;
    getNote(profile.linkedId, date)
      .then((existing) => {
        setItems(existing?.items ?? {});
        setNote(existing?.note ?? '');
        setStatus(existing?.status ?? 'draft');
      })
      .catch(() => undefined);
  }, [profile, date]);

  if (!settings) {
    return (
      <div className="loading-state-box">
        <div className="state-box-icon">⏳</div>
        <p>جاري تحميل الإعدادات…</p>
      </div>
    );
  }
  if (!profile?.linkedId) {
    return (
      <div className="empty-state-box">
        <div className="state-box-icon">⚠️</div>
        <h4>حسابك مش مربوط بملف دارس</h4>
        <p>كلّم أمين الخدمة عشان يربط حسابك بملفك.</p>
      </div>
    );
  }

  const linkedId = profile.linkedId;
  const locked = status === 'reviewed';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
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
      toast.push('اتقدّمت النوتة للمراجعة.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>النوتة الروحية</h1>
          <p className="sub">
            بتتسجل النهارده وأمس بس — الأيام اللي فاتت بتتقفل، والتعديل عليها بطلب مراجعة.
          </p>
        </div>
        <div className="acts">
          <span className={STATUS_CHIP[status]}>{STATUS_LABEL[status]}</span>
        </div>
      </div>

      <div className="seg">
        {allowed.map((d) => (
          <button
            key={d}
            type="button"
            className={date === d ? 'on' : ''}
            onClick={() => setDate(d)}
          >
            {d === todayISO() ? 'النهارده' : 'أمس'} · {arabicDate(d).split('،')[0]}
          </button>
        ))}
      </div>

      <form className="card" onSubmit={submit}>
        <div className="card-title">
          <span className="icon" aria-hidden="true">
            📖
          </span>
          {arabicDate(date)}
        </div>
        <div className="gold-line" />

        <div className="subjects-grid">
          {settings.notes.items.map((item) => (
            <label
              key={item.key}
              className={`subject-checkbox${items[item.key] ? ' checked' : ''}`}
            >
              <input
                type="checkbox"
                checked={Boolean(items[item.key])}
                disabled={locked}
                onChange={(e) => setItems((prev) => ({ ...prev, [item.key]: e.target.checked }))}
              />
              {item.label}
            </label>
          ))}
        </div>

        <div className="form-group" style={{ marginTop: 16 }}>
          <label htmlFor="note">ملاحظة (اختياري)</label>
          <textarea
            id="note"
            rows={3}
            value={note}
            disabled={locked}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        {locked && <div className="success-msg">النوتة دي اتعتمدت من الخادم — مينفعش تتعدل.</div>}
        {error && <div className="danger-msg">{error}</div>}

        <button className="btn btn-primary btn-block" type="submit" disabled={busy || locked}>
          {busy ? 'جاري الحفظ…' : status === 'submitted' ? 'تحديث النوتة المقدَّمة' : 'تقديم النوتة'}
        </button>
      </form>

      <div className="card">
        <div className="card-title">
          <span className="icon" aria-hidden="true">
            🗂️
          </span>
          آخر النوتات
        </div>
        <div className="gold-line" />
        {recent.length === 0 && <div className="empty">مفيش نوتات مسجلة لسه.</div>}
        {recent.map((n) => (
          <div className="line" key={n.id}>
            <span>{arabicDate(n.date)}</span>
            <span className={STATUS_CHIP[n.status]}>{STATUS_LABEL[n.status]}</span>
          </div>
        ))}
      </div>
    </>
  );
}
