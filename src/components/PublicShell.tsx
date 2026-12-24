import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import CopticCross from './CopticCross';

export const SERVICE_NAME = 'كنيسة السيدة العذراء ومار يوحنا الحبيب، فيصل';

/**
 * الشريط العلوي للصفحات العامة (التعريفية والدخول): نفس شريط V4.0 الكحلي،
 * بلا سايدبار ولا أدوات حساب، والمحتوى في حاوية متمركزة.
 */
export default function PublicShell({
  children,
  nav,
}: {
  children: ReactNode;
  nav?: ReactNode;
}) {
  return (
    <>
      <header className="appbar">
        <Link className="brand" to="/">
          <span className="cross">
            <CopticCross size={30} />
          </span>
          <span>
            <span className="brand-name">نظام إعداد خدام</span>
            <span className="brand-sub">{SERVICE_NAME}</span>
          </span>
        </Link>
        <nav>{nav}</nav>
      </header>
      <main className="public-page">
        <div className="container container-inner">{children}</div>
      </main>
    </>
  );
}
