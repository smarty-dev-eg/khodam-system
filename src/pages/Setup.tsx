import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth, can } from '../lib/auth';
import {
  BASE_BATCH,
  BASE_BOOKS,
  BASE_POLICY,
  BASE_SETTINGS,
  BASE_TERMS,
} from '../lib/setupData';
import CopticCross from '../components/CopticCross';
import Ornament from '../components/Ornament';

interface PlanItem {
  path: string;
  label: string;
  data: Record<string, unknown>;
}

function plan(): PlanItem[] {
  return [
    { path: 'settings/system', label: 'الإعدادات (الأوزان والحدود وقواعد التأخير)', data: BASE_SETTINGS as unknown as Record<string, unknown> },
    { path: 'settings/policies', label: 'نص السياسات (نسخة أولية)', data: BASE_POLICY as unknown as Record<string, unknown> },
    ...BASE_BOOKS.map((b) => ({ path: `books/${b.id}`, label: `كتاب ${b.data.title}`, data: b.data })),
    ...BASE_TERMS.map((t) => ({ path: `terms/${t.id}`, label: t.data.name, data: t.data })),
    { path: `batches/${BASE_BATCH.id}`, label: `دفعة: ${BASE_BATCH.data.name}`, data: BASE_BATCH.data },
  ];
}

export default function Setup() {
  const { profile } = useAuth();
  const items = plan();
  const [state, setState] = useState<'idle' | 'running' | 'done'>('idle');
  const [result, setResult] = useState<{ created: number; skipped: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exists, setExists] = useState<boolean | null>(null);

  useEffect(() => {
    getDoc(doc(db, 'settings', 'system'))
      .then((s) => setExists(s.exists()))
      .catch(() => setExists(null));
  }, [state]);

  if (!profile || !can.editSettings(profile.role)) {
    return (
      <div className="card">
        <h1>تهيئة النظام</h1>
        <p className="muted">الشاشة دي للأب الكاهن أو المطور بس.</p>
      </div>
    );
  }

  const run = async () => {
    setState('running');
    setError(null);
    try {
      let created = 0;
      let skipped = 0;
      for (const item of items) {
        const ref = doc(db, item.path);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          skipped += 1;
          continue;
        }
        await setDoc(ref, {
          ...item.data,
          createdAt: serverTimestamp(),
          createdBy: profile.uid,
        });
        created += 1;
      }
      setResult({ created, skipped });
      setState('done');
    } catch (e) {
      setError((e as Error).message);
      setState('idle');
    }
  };

  return (
    <div className="stack">
      <div className="login-head">
        <CopticCross size={34} />
        <div>
          <h1 style={{ marginBottom: 2 }}>تهيئة النظام</h1>
          <span className="muted" style={{ fontSize: '0.84rem' }}>
            خطوة واحدة، وبتتكرر بأمان
          </span>
        </div>
      </div>
      <Ornament />

      {exists && (
        <div className="note ok">
          الإعدادات موجودة بالفعل. التشغيل تاني مش هيضيف ولا يغيّر حاجة — بيروح لللي ناقص بس.
        </div>
      )}

      <div className="card">
        <h3>هيتعمل إيه</h3>
        <p className="muted">
          المستندات دي بتتكتب بأسماء ثابتة، فلو موجودة بتتساب زي ما هي من غير أي تكرار أو تعديل.
        </p>
        <ul className="muted" style={{ paddingInlineStart: 18, margin: 0 }}>
          <li>الإعدادات: حضور وأسئلة ٥٠/٥٠، والمحاضرة ٢٥ + ٢٥، والحرمان بعد ٣ شهور من غير نوتة.</li>
          <li>
            أعمال السنة: خمسة مكوّنات × ٢٠٪ — مسابقة الكتاب المقدس، مسابقة المنهج الدراسي، تحضير
            دروس الخدمة، مسابقة تسميع المزامير، مسابقة اللغة القبطية — وسطر منفصل للبونص/الخصم.
          </li>
          <li>أربع كتب، وعلى كل كتاب مواد المنهج الثمانية.</li>
          <li>ترمين: ٢٠٢٦/١ (يوليو–ديسمبر) و٢٠٢٧/٢ (يناير–يونيو).</li>
          <li>دفعة واحدة اسمها «الدفعة الحالية» مربوطة بترم ٢٠٢٧/٢ والكتاب الأول.</li>
          <li>نص السياسات (نسخة أولية تُستبدل بنص الأب الكاهن).</li>
        </ul>
      </div>

      <div className="card card-flat">
        <h3>المستندات ({items.length})</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>المسار</th>
                <th>إيه ده</th>
              </tr>
            </thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.path}>
                  <td dir="ltr" style={{ fontSize: '0.78rem' }}>{i.path}</td>
                  <td>{i.label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {error && <div className="note danger">{error}</div>}
      {result && (
        <div className="note ok">
          اتكتب {result.created} مستند، و{result.skipped} كان موجود فاتساب. تقدر تفتح شاشة الإعدادات
          والحضور دلوقتي.
        </div>
      )}

      <div className="row">
        <button className="btn-primary" onClick={run} disabled={state === 'running'}>
          {state === 'running' ? 'جاري التهيئة…' : 'تهيئة النظام دلوقتي'}
        </button>
        <Link className="btn btn-ghost" to="/app/settings">
          شاشة الإعدادات
        </Link>
      </div>
    </div>
  );
}
