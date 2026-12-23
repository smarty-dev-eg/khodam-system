import { Link } from 'react-router-dom';

/**
 * طلب الالتحاق ومتابعة حالته: مش مبني في المرحلة دي.
 * الصفحة دي موجودة عشان الزرار في الصفحة الرئيسية يفتح على حاجة واضحة،
 * وهنا هيتحط الفورم ورقم/رمز المتابعة بعدين.
 */
export default function ApplyPlaceholder() {
  return (
    <div className="wrap section">
      <Link to="/" className="muted">
        ← رجوع للصفحة الرئيسية
      </Link>
      <div className="card" style={{ marginTop: 14 }}>
        <span className="badge warn">المرحلة الجاية</span>
        <h1 style={{ marginTop: 10 }}>طلب الالتحاق</h1>
        <p className="muted">
          التقديم على خدمة إعداد الخدام هيتفتح هنا: بيانات المتقدم، ثم رقم أو رمز متابعة آمن
          يتابع بيه حالة طلبه من غير حساب.
        </p>
        <p className="muted" style={{ marginBottom: 0 }}>
          الاستقبال بيبقى في صيف أولى ثانوي. لحد ما الصفحة تفتح، كلّم خادم الخدمة.
        </p>
      </div>
    </div>
  );
}
