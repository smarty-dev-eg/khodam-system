import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth, can } from '../lib/auth';
import { ROLE_LABELS } from '../lib/types';
import CopticCross from './CopticCross';

export default function Layout() {
  const { profile, logout } = useAuth();
  const navigate = useNavigate();

  if (!profile) {
    return (
      <div className="wrap section">
        <div className="card">
          <h2>الحساب مش متسجل في النظام</h2>
          <p className="muted">
            حساب الدخول موجود، لكن مفيش مستند في مجموعة <code>users</code> بالدور بتاعه.
            كلّم أمين الخدمة أو الأب الكاهن.
          </p>
          <button className="btn-ghost" onClick={() => logout().then(() => navigate('/login'))}>
            خروج
          </button>
        </div>
      </div>
    );
  }

  const links: { to: string; label: string; show: boolean }[] = [
    { to: '/app', label: 'الرئيسية', show: true },
    { to: '/app/students', label: 'الدارسين', show: can.manageStudents(profile.role) },
    { to: '/app/attendance', label: 'حضور السبت', show: can.recordAttendance(profile.role) },
    { to: '/app/note', label: 'النوتة الروحية', show: profile.role === 'student' },
    { to: '/app/review', label: 'مراجعة النوتة', show: can.reviewNotes(profile.role) },
    { to: '/app/setup', label: 'تهيئة', show: can.editSettings(profile.role) },
    { to: '/app/settings', label: 'الإعدادات', show: can.editSettings(profile.role) },
  ];

  return (
    <>
      <header className="topbar">
        <div className="inner">
          <div className="brand-mark">
            <CopticCross size={26} />
            <div>
            <div className="brand">
              نظام <span>إعداد خدام</span>
            </div>
            <div className="muted" style={{ fontSize: '0.76rem' }}>
              {profile.name || profile.email} · {ROLE_LABELS[profile.role]}
            </div>
            </div>
          </div>
          <button className="btn-sm btn-ghost" onClick={() => logout().then(() => navigate('/login'))}>
            خروج
          </button>
        </div>
        <nav className="tabs">
          {links
            .filter((l) => l.show)
            .map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.to === '/app'}
                className={({ isActive }) => `tab${isActive ? ' active' : ''}`}
              >
                {l.label}
              </NavLink>
            ))}
        </nav>
      </header>
      <main className="wrap section">
        <Outlet />
      </main>
    </>
  );
}
