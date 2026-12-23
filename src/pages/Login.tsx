import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { useAuth } from '../lib/auth';
import { LOGIN_TABS, ROLE_LABELS, type LoginTab, type Role } from '../lib/types';

/** كل تبويب بيقبل أنهي أدوار. المطور بيدخل من تبويب الأب الكاهن زي الخطة. */
const TAB_ROLES: Record<LoginTab, Role[]> = {
  student: ['student'],
  servant: ['servant'],
  amin: ['amin'],
  assistant: ['assistant'],
  priest: ['priest', 'developer'],
};

export default function Login() {
  const { signIn, firebaseUser, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<LoginTab>('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!loading && firebaseUser) return <Navigate to="/app" replace />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await signIn(email, password);
      // بعد الدخول: نتأكد إن الدور بيطابق التبويب اللي اختاره
      const user = auth.currentUser;
      if (!user) throw new Error('الدخول لم يكتمل.');
      const snap = await getDoc(doc(db, 'users', user.uid));
      const data = snap.data();
      const role = snap.exists() && data ? (data.role as Role | undefined) : undefined;
      if (!role) {
        await logout();
        throw new Error('الحساب ده مش متسجل في مجموعة users. كلّم أمين الخدمة.');
      }
      if (!TAB_ROLES[tab].includes(role)) {
        await logout();
        throw new Error(
          `الحساب ده دوره «${ROLE_LABELS[role]}». اختار تبويب «${
            role === 'developer' ? 'الأب الكاهن' : ROLE_LABELS[role]
          }» من فوق.`,
        );
      }
      if (role === 'student') {
        const linkedId = data?.linkedId as string | undefined;
        if (!linkedId) throw new Error('حساب الدارس مش مربوط بملف دارس.');
        const studentSnap = await getDoc(doc(db, 'students', linkedId));
        const storedCode = studentSnap.exists() ? (studentSnap.data().code as string) : '';
        if (!code.trim() || code.trim().toUpperCase() !== storedCode.toUpperCase()) {
          await logout();
          throw new Error('الكود الشخصي مش مطابق. راجع الكود اللي معاك.');
        }
      }
      navigate('/app', { replace: true });
    } catch (e) {
      const msg = (e as { code?: string }).code;
      if (msg === 'auth/invalid-credential' || msg === 'auth/wrong-password') {
        setError('البريد أو كلمة السر غلط.');
      } else if (msg === 'auth/user-not-found') {
        setError('مفيش حساب بالبريد ده.');
      } else if (msg === 'auth/too-many-requests') {
        setError('محاولات كتير. جرّب بعد شوية.');
      } else {
        setError((e as Error).message);
      }
    } finally {
      setBusy(false);
    }
  };

  const isStudent = tab === 'student';

  return (
    <div className="wrap section">
      <div className="spread" style={{ marginBottom: 18 }}>
        <Link to="/" className="muted">
          ← رجوع للصفحة الرئيسية
        </Link>
        <span className="badge">دخول</span>
      </div>

      <div className="card">
        <h1>تسجيل الدخول</h1>
        <p className="muted">اختار فئتك، وبعدها بياناتك.</p>

        <div className="tabs" style={{ padding: 0, marginBottom: 16 }}>
          {LOGIN_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`tab${tab === t.id ? ' active' : ''}`}
              onClick={() => {
                setTab(t.id);
                setError(null);
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <p className="muted" style={{ fontSize: '0.82rem' }}>
          {LOGIN_TABS.find((t) => t.id === tab)?.hint}
        </p>

        <form onSubmit={submit}>
          <div className="field">
            <label htmlFor="email">البريد الإلكتروني</label>
            <input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {isStudent && (
            <div className="field">
              <label htmlFor="code">الكود الشخصي</label>
              <input
                id="code"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="KH-27-0001-ABC"
                autoComplete="off"
                required
              />
              <div className="hint">الكود اللي أمين الخدمة سلمهولك وقت التسجيل.</div>
            </div>
          )}

          <div className="field">
            <label htmlFor="password">كلمة السر</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {isStudent && (
              <div className="hint">كلمة السر اللي اتسلمتلك مع الكود.</div>
            )}
          </div>

          {error && <div className="note danger" style={{ marginBottom: 12 }}>{error}</div>}

          <button className="btn-primary btn-block" type="submit" disabled={busy}>
            {busy ? 'جاري الدخول…' : 'دخول'}
          </button>
        </form>
      </div>

      <p className="muted center" style={{ marginTop: 14 }}>
        الحسابات بتتعمل من أمين الخدمة أو الأب الكاهن. لو نسيت كلمة السر، كلّمهم.
      </p>
    </div>
  );
}
