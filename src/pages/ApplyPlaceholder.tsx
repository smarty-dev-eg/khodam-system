import { Link } from 'react-router-dom';
import PublicShell from '../components/PublicShell';

/**
 * طلب الالتحاق ومتابعة حالته: مش مبني في المرحلة دي.
 * الصفحة دي موجودة عشان الزرار في الصفحة الرئيسية يفتح على حاجة واضحة،
 * وهنا هيتحط الفورم ورقم/رمز المتابعة بعدين.
 */
export default function ApplyPlaceholder() {
  return (
    <PublicShell
      nav={
        <Link className="btn btn-outline btn-sm" to="/">
          ← الرئيسية
        </Link>
      }
    >
      <div className="card" style={{ maxWidth: 720, margin: '30px auto' }}>
        <span className="chip warn">المرحلة الجاية</span>
        <h1 style={{ marginTop: 12 }}>طلب الالتحاق</h1>
        <div className="gold-line" />
        <p className="card-note">
          التقديم على خدمة إعداد الخدام هيتفتح هنا: بيانات المتقدم، ثم رقم أو رمز متابعة آمن يتابع
          بيه حالة طلبه من غير حساب.
        </p>
        <p className="footnote">
          الاستقبال بيبقى في صيف أولى ثانوي. لحد ما الصفحة تفتح، كلّم خادم الخدمة.
        </p>
        <div className="btn-row" style={{ marginTop: 16 }}>
          <Link className="btn btn-outline" to="/">
            رجوع للصفحة الرئيسية
          </Link>
        </div>
      </div>
    </PublicShell>
  );
}
