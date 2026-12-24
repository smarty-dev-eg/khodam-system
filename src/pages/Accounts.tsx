import { useEffect, useMemo, useState } from 'react';
import { useAuth, can } from '../lib/auth';
import { ROLE_LABELS, type Role, type Student } from '../lib/types';
import {
  ROLE_ORDER,
  createAccount,
  listAccounts,
  sendPasswordReset,
  setAccountRole,
  setAccountStatus,
  type AccountRow,
} from '../lib/accounts';
import { listStudents } from '../lib/data';
import { useToast } from '../components/Toast';
import Modal from '../components/Modal';
import Icon from '../components/Icon';

const STATUS_LABEL: Record<AccountRow['status'], string> = {
  active: 'نشط',
  suspended: 'موقوف',
};

/** الأدوار اللي كل فئة تقدر تنشئها — القواعد في firestore.rules بتقول نفس الكلام. */
const CREATABLE: Record<string, Role[]> = {
  developer: ['student', 'servant', 'amin', 'assistant', 'priest'],
  priest: ['student', 'servant', 'amin', 'assistant', 'priest'],
  amin: ['student', 'servant'],
};

export default function Accounts() {
  const { profile } = useAuth();
  const toast = useToast();
  const [rows, setRows] = useState<AccountRow[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [q, setQ] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('servant');
  const [linkedId, setLinkedId] = useState('');

  const load = () => {
    setLoading(true);
    listAccounts()
      .then(setRows)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    listStudents().then(setStudents).catch(() => undefined);
  }, []);

  const allowed = profile ? can.manageAccounts(profile.role) : false;
  const creatable = profile ? CREATABLE[profile.role] ?? [] : [];

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (roleFilter && r.role !== roleFilter) return false;
      if (!term) return true;
      return (
        r.name.toLowerCase().includes(term) ||
        r.email.toLowerCase().includes(term) ||
        ROLE_LABELS[r.role].includes(term)
      );
    });
  }, [rows, q, roleFilter]);

  if (!profile) return null;
  if (!allowed) {
    return (
      <div className="empty-state-box">
        <div className="state-box-icon">
          <Icon name="lock" size={30} />
        </div>
        <h4>إدارة الحسابات</h4>
        <p>الشاشة دي لأمين الخدمة أو الأب الكاهن بس.</p>
      </div>
    );
  }

  const resetForm = () => {
    setName('');
    setEmail('');
    setPassword('');
    setRole(creatable[0] ?? 'servant');
    setLinkedId('');
    setError(null);
  };

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      if (!name.trim()) throw new Error('اكتب الاسم.');
      if (!email.trim()) throw new Error('اكتب البريد.');
      if (password.length < 8) throw new Error('كلمة السر لازم ٨ حروف على الأقل.');
      if (role === 'student' && !linkedId) throw new Error('اختار ملف الدارس اللي الحساب هيتربط بيه.');
      const student = students.find((s) => s.id === linkedId);
      await createAccount(
        {
          name,
          email,
          password,
          role,
          linkedId: role === 'student' ? linkedId : undefined,
          batchId: role === 'student' ? student?.batchId : undefined,
        },
        profile.uid,
      );
      setOpen(false);
      resetForm();
      load();
      toast.push(`اتعمل حساب ${name} بدور ${ROLE_LABELS[role]}.`);
    } catch (e) {
      const msg = (e as Error).message;
      if (msg.includes('email-already-in-use')) {
        setError('البريد ده معمول بيه حساب قبل كده.');
      } else if (msg.includes('permission-denied')) {
        setError('قواعد الأمان رفضت الإنشاء — راجع صلاحية دورك.');
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const changeRole = async (row: AccountRow, next: Role) => {
    setBusy(true);
    setError(null);
    try {
      await setAccountRole(row.uid, next, profile.uid);
      setRows((prev) => prev.map((r) => (r.uid === row.uid ? { ...r, role: next } : r)));
      toast.push(`دور ${row.name || row.email} بقى ${ROLE_LABELS[next]}.`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const toggleStatus = async (row: AccountRow) => {
    setBusy(true);
    setError(null);
    const next = row.status === 'active' ? 'suspended' : 'active';
    try {
      await setAccountStatus(row.uid, next, profile.uid);
      setRows((prev) => prev.map((r) => (r.uid === row.uid ? { ...r, status: next } : r)));
      toast.push(next === 'active' ? `اتنشّط حساب ${row.name || row.email}.` : `اتوقف حساب ${row.name || row.email}.`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const resetPassword = async (row: AccountRow) => {
    setBusy(true);
    setError(null);
    try {
      await sendPasswordReset(row.email);
      toast.push(`اتبعت رابط إعادة التعيين على ${row.email}.`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>إدارة الحسابات</h1>
          <p className="sub">{rows.length} حساب في النظام — الإنشاء والدور والحالة من هنا</p>
        </div>
        <div className="acts">
          <button
            className="btn btn-primary"
            onClick={() => {
              resetForm();
              setOpen(true);
            }}
            disabled={creatable.length === 0}
          >
            <Icon name="plus" size={18} /> حساب جديد
          </button>
        </div>
      </div>

      {error && <div className="danger-msg">{error}</div>}

      <div className="toolbar">
        <label className="search">
          <span aria-hidden="true">
            <Icon name="search" size={16} />
          </span>
          <input
            type="search"
            placeholder="بحث بالاسم أو البريد"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="بحث في الحسابات"
          />
        </label>
        <div className="toolbar-filters">
          <select
            className="filter-select"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="الدور"
          >
            <option value="">كل الأدوار</option>
            {ROLE_ORDER.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
          <button className="btn btn-outline btn-sm" onClick={load} disabled={loading}>
            <Icon name="refresh" size={16} /> تحديث
          </button>
        </div>
      </div>

      {loading && (
        <div className="loading-state-box">
          <div className="state-box-icon">
            <Icon name="clock" size={28} />
          </div>
          <p>جاري التحميل…</p>
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <div className="empty-state-box">
          <div className="state-box-icon">
            <Icon name="users" size={30} />
          </div>
          <h4>مفيش حسابات مطابقة</h4>
          <p>{rows.length === 0 ? 'ابدأ بإنشاء أول حساب.' : 'جرّب كلمة تانية أو غيّر الدور.'}</p>
        </div>
      )}

      {filtered.length > 0 && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>الاسم</th>
                  <th>البريد</th>
                  <th>الدور</th>
                  <th>الحالة</th>
                  <th style={{ width: '1%', whiteSpace: 'nowrap' }}> </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => {
                  const isMe = row.uid === profile.uid;
                  return (
                    <tr key={row.uid}>
                      <td data-label="الاسم">
                        <div className="staff-name">
                          {row.name || '—'}
                          {isMe && <span className="badge-me" style={{ marginInlineStart: 8 }}>أنت</span>}
                        </div>
                        {row.linkedId && <div className="staff-sub">مرتبط بملف دارس</div>}
                      </td>
                      <td data-label="البريد" dir="ltr" style={{ textAlign: 'start' }}>
                        {row.email}
                      </td>
                      <td data-label="الدور">
                        <select
                          className="filter-select"
                          value={row.role}
                          disabled={busy || isMe || row.role === 'developer'}
                          onChange={(e) => changeRole(row, e.target.value as Role)}
                          aria-label={`دور ${row.name || row.email}`}
                        >
                          {ROLE_ORDER.filter((r) => r !== 'developer' || row.role === 'developer').map(
                            (r) => (
                              <option key={r} value={r}>
                                {ROLE_LABELS[r]}
                              </option>
                            ),
                          )}
                        </select>
                      </td>
                      <td data-label="الحالة">
                        <span className={`chip ${row.status === 'active' ? 'ok' : 'bad'}`}>
                          {STATUS_LABEL[row.status]}
                        </span>
                      </td>
                      <td data-label="إجراءات">
                        <div className="table-actions row-acts">
                          <button
                            className="btn-icon gold"
                            title="إرسال رابط إعادة تعيين كلمة السر"
                            aria-label={`إعادة تعيين كلمة سر ${row.name || row.email}`}
                            disabled={busy}
                            onClick={() => resetPassword(row)}
                          >
                            <Icon name="lock" size={18} />
                          </button>
                          <button
                            className={`btn-icon ${row.status === 'active' ? 'danger' : 'ok'}`}
                            title={row.status === 'active' ? 'إيقاف الحساب' : 'تنشيط الحساب'}
                            aria-label={
                              row.status === 'active'
                                ? `إيقاف حساب ${row.name || row.email}`
                                : `تنشيط حساب ${row.name || row.email}`
                            }
                            disabled={busy || isMe}
                            onClick={() => toggleStatus(row)}
                          >
                            <Icon name="power" size={18} />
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
        open={open}
        title="حساب جديد"
        icon="user"
        onClose={() => setOpen(false)}
        footer={
          <>
            <button className="btn btn-primary" onClick={submit} disabled={busy}>
              {busy ? 'جاري الإنشاء…' : 'إنشاء الحساب'}
            </button>
            <button className="btn btn-ghost" onClick={() => setOpen(false)}>
              إلغاء
            </button>
          </>
        }
      >
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="acc-name">الاسم</label>
            <input id="acc-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="form-group">
            <label htmlFor="acc-email">البريد الإلكتروني</label>
            <input
              id="acc-email"
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label htmlFor="acc-pass">كلمة سر مبدئية</label>
            <input
              id="acc-pass"
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <div className="footnote">٨ حروف على الأقل. سلّمها لصاحب الحساب، ويقدر يغيّرها برابط إعادة التعيين.</div>
          </div>
          <div className="form-group">
            <label htmlFor="acc-role">الدور</label>
            <select
              id="acc-role"
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
            >
              {creatable.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {role === 'student' && (
          <div className="form-group">
            <label htmlFor="acc-student">ملف الدارس المرتبط</label>
            <select
              id="acc-student"
              value={linkedId}
              onChange={(e) => setLinkedId(e.target.value)}
            >
              <option value="">اختار الدارس</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} — {s.code}
                </option>
              ))}
            </select>
            {students.length === 0 && (
              <div className="footnote">مفيش ملفات دارسين لسه. اعمل الدارس الأول من شاشة الدارسين.</div>
            )}
          </div>
        )}

        {error && <div className="danger-msg">{error}</div>}
      </Modal>
    </>
  );
}
