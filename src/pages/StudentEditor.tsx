import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import {
  createStudent,
  getStudent,
  listAllAttendance,
  listBatches,
  listServants,
  updateStudent,
} from '../lib/data';
import { useSettings } from '../lib/settings';
import { summarizeAttendance } from '../lib/attendance';
import type { AttendanceRecord, Batch, Student } from '../lib/types';

export default function StudentEditor() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { settings, error: settingsError } = useSettings();

  const [batches, setBatches] = useState<Batch[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [deaconry, setDeaconry] = useState('');
  const [batchId, setBatchId] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<Student['status']>('active');
  const [code, setCode] = useState('');
  const [servants, setServants] = useState<{ uid: string; name: string; email: string }[]>([]);
  const [servantIds, setServantIds] = useState<string[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  useEffect(() => {
    listServants().then(setServants).catch(() => undefined);
    if (id) {
      listAllAttendance()
        .then((rows) => setAttendance(rows.filter((r) => r.studentId === id) as unknown as AttendanceRecord[]))
        .catch(() => undefined);
    }
  }, [id]);

  useEffect(() => {
    listBatches().then((b) => {
      setBatches(b);
      if (isNew && b.length > 0) setBatchId((prev) => prev || b[0].id);
    }).catch(() => undefined);
    if (!isNew && id) {
      getStudent(id)
        .then((s) => {
          if (!s) return setError('الدارس مش موجود.');
          setName(s.name);
          setEmail(s.email);
          setPhone(s.phone ?? '');
          setSerialNumber(s.serialNumber ?? '');
          setDeaconry(s.deaconry ?? '');
          setBatchId(s.batchId);
          setStatus(s.status);
          setCode(s.code);
          setServantIds(s.servantIds ?? []);
        })
        .catch((e: Error) => setError(e.message));
    }
  }, [id, isNew]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setError(null);
    setSaved(null);
    setBusy(true);
    try {
      if (isNew) {
        if (!settings) throw new Error(settingsError ?? 'الإعدادات لسه بتتحمل.');
        if (password.length < 6) throw new Error('كلمة السر لازم ٦ حروف على الأقل.');
        if (!batchId) throw new Error('اختار الدفعة.');
        const created = await createStudent(
          { name, email, phone, serialNumber, deaconry, batchId, password, servantIds },
          settings,
          { uid: profile.uid, name: profile.name },
        );
        setCode(created.code);
        setSaved(`اتضاف ${created.name} بكود ${created.code}. اكتب الكود ده وسلّمه للدارس.`);
        navigate(`/app/students/${created.id}`, { replace: true });
      } else if (id) {
        await updateStudent(
          id,
          {
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim(),
            serialNumber: serialNumber.trim(),
            deaconry: deaconry.trim(),
            batchId,
            status,
            servantIds,
          },
          profile.uid,
        );
        setSaved('اتحفظت التعديلات.');
      }
    } catch (err) {
      const msg = (err as Error).message;
      if (msg.includes('email-already-in-use')) {
        setError('البريد ده معمول بيه حساب قبل كده.');
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack">
      <Link to="/app/students" className="muted">
        ← الدارسين
      </Link>
      <h1>{isNew ? 'دارس جديد' : 'تعديل بيانات دارس'}</h1>

      {!isNew && code && (
        <div className="note">
          الكود الشخصي: <b>{code}</b> — ثابت ومش بيتغير بعد الإنشاء.
        </div>
      )}

      {!isNew && settings && attendance.length > 0 && (
        <div className="card card-flat">
          <h3>نسبة الحضور</h3>
          <p className="muted" style={{ marginBottom: 6 }}>
            محسوبة على السبتات المسجّلة ({attendance.length} سبت) — مش أهلية ولا نتيجة.
          </p>
          <div className="row">
            <span className="badge">
              {summarizeAttendance(attendance, settings, attendance.length).percent}%
            </span>
            <span className="muted">
              غياب {summarizeAttendance(attendance, settings, attendance.length).absentUnits} وحدة ·{' '}
              {summarizeAttendance(attendance, settings, attendance.length).fullAbsences} سبت كامل
            </span>
          </div>
        </div>
      )}

      <form className="card" onSubmit={submit}>
        <div className="field">
          <label htmlFor="name">الاسم</label>
          <input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="email">البريد الإلكتروني</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="phone">التليفون</label>
          <input
            id="phone"
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
        <div className="grid two">
          <div className="field">
            <label htmlFor="serial">الرقم التسلسلي (اختياري)</label>
            <input
              id="serial"
              value={serialNumber}
              onChange={(e) => setSerialNumber(e.target.value)}
              placeholder="من سجلات الخدمة"
            />
          </div>
          <div className="field">
            <label htmlFor="deaconry">الدياكونية (اختياري)</label>
            <input
              id="deaconry"
              value={deaconry}
              onChange={(e) => setDeaconry(e.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="batch">الدفعة</label>
          <select id="batch" value={batchId} onChange={(e) => setBatchId(e.target.value)} required>
            <option value="">اختار الدفعة</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          {batches.length === 0 && (
            <div className="hint">
              مفيش دفعات لسه. افتح «تهيئة النظام» عشان تنزل الدفعة الأولى والترمات.
            </div>
          )}
        </div>

        <div className="field">
          <label>الخدام المسؤولين عن الدارس</label>
          {servants.length === 0 ? (
            <div className="hint">
              مفيش حسابات خدام لسه. الخادم غير المسؤول هنا مش هيقدر يفتح حضور الدارس أو نوتته.
            </div>
          ) : (
            <div className="servant-picker">
              {servants.map((sv) => (
                <label key={sv.uid} className="servant-option">
                  <input
                    type="checkbox"
                    checked={servantIds.includes(sv.uid)}
                    onChange={(e) =>
                      setServantIds((prev) =>
                        e.target.checked ? [...prev, sv.uid] : prev.filter((x) => x !== sv.uid),
                      )
                    }
                  />
                  <span>{sv.name || sv.email}</span>
                </label>
              ))}
            </div>
          )}
          <div className="hint">
            القواعد بتسمح للخادم يقرا حضور ونوتة الدارسين المسندين له بس.
          </div>
        </div>

        {isNew ? (
          <div className="field">
            <label htmlFor="password">كلمة سر مبدئية للدارس</label>
            <input
              id="password"
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />
            <div className="hint">سلّمها للدارس مع الكود، ويقدر يغيّرها بعدين.</div>
          </div>
        ) : (
          <div className="field">
            <label htmlFor="status">الحالة</label>
            <select
              id="status"
              value={status}
              onChange={(e) => setStatus(e.target.value as Student['status'])}
            >
              <option value="active">منتظم</option>
              <option value="listener">مستمع</option>
              <option value="withdrawn">منسحب</option>
              <option value="graduated">خريج</option>
            </select>
          </div>
        )}

        {error && <div className="note danger" style={{ marginBottom: 12 }}>{error}</div>}
        {saved && <div className="note ok" style={{ marginBottom: 12 }}>{saved}</div>}

        <button className="btn-primary btn-block" type="submit" disabled={busy}>
          {busy ? 'جاري الحفظ…' : isNew ? 'إضافة الدارس' : 'حفظ التعديلات'}
        </button>
      </form>
    </div>
  );
}
