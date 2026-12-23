import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { listAllAttendance, listBatches, listStudents } from '../lib/data';
import type { Batch, Student } from '../lib/types';
import { useSettings } from '../lib/settings';
import { summarizeAttendance } from '../lib/attendance';
import type { AttendanceRecord } from '../lib/types';

const STATUS_LABEL: Record<Student['status'], string> = {
  active: 'منتظم',
  listener: 'مستمع',
  withdrawn: 'منسحب',
  graduated: 'خريج',
};

export default function Students() {
  const [students, setStudents] = useState<Student[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [q, setQ] = useState('');
  const [batchFilter, setBatchFilter] = useState('');
  const [attendance, setAttendance] = useState<Record<string, AttendanceRecord[]>>({});
  const { settings } = useSettings();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([listStudents(), listBatches(), listAllAttendance()])
      .then(([s, b, records]) => {
        setStudents(s);
        setBatches(b);
        const grouped: Record<string, AttendanceRecord[]> = {};
        for (const rec of records) {
          const row = rec as unknown as AttendanceRecord;
          if (!row.studentId) continue;
          (grouped[row.studentId] ??= []).push(row);
        }
        setAttendance(grouped);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const batchName = (id: string) => batches.find((b) => b.id === id)?.name ?? id;

  /** نسبة الحضور على السبتات المسجّلة بس — مفيش أهلية ولا نجاح/رسوب هنا. */
  const percentFor = (studentId: string) => {
    const records = attendance[studentId] ?? [];
    if (!settings || records.length === 0) return '—';
    const summary = summarizeAttendance(records, settings, records.length);
    return `${summary.percent}% · ${records.length} سبت`;
  };

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return students.filter((s) => {
      const matchBatch = !batchFilter || s.batchId === batchFilter;
      if (!matchBatch) return false;
      if (!term) return true;
      return (
        s.name.toLowerCase().includes(term) ||
        s.code.toLowerCase().includes(term) ||
        s.email.toLowerCase().includes(term) ||
        (s.phone ?? '').includes(term)
      );
    });
  }, [students, q, batchFilter]);

  return (
    <div className="stack">
      <div className="spread">
        <div>
          <h1>الدارسين</h1>
          <p className="muted">{students.length} دارس مسجل في النظام</p>
        </div>
        <Link className="btn btn-primary btn-sm" to="/app/students/new">
          + دارس جديد
        </Link>
      </div>

      <div className="card card-flat">
        <div className="field" style={{ marginBottom: 8 }}>
          <input
            type="search"
            placeholder="بحث بالاسم أو الكود أو البريد أو التليفون"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <select value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)}>
          <option value="">كل الدفعات</option>
          {batches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="note danger">{error}</div>}
      {loading && <p className="muted">جاري التحميل…</p>}

      {!loading && filtered.length === 0 && (
        <div className="card">
          <p className="muted" style={{ marginBottom: 0 }}>
            {students.length === 0
              ? 'مفيش دارسين مسجلين لسه. ابدأ بإضافة دارس أو استخدم سكربت الاستيراد.'
              : 'مفيش نتائج مطابقة للبحث.'}
          </p>
        </div>
      )}

      {filtered.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>الاسم</th>
                <th>الكود</th>
                <th>الدفعة</th>
                <th>الحضور</th>
                <th>الحالة</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id}>
                  <td>
                    <div>{s.name}</div>
                    <div className="muted" style={{ fontSize: '0.76rem' }}>{s.email}</div>
                  </td>
                  <td>{s.code}</td>
                  <td>{batchName(s.batchId)}</td>
                  <td>{percentFor(s.id)}</td>
                  <td>
                    <span className={`badge${s.status === 'active' ? '' : ' neutral'}`}>
                      {STATUS_LABEL[s.status]}
                    </span>
                  </td>
                  <td>
                    <Link className="btn btn-sm" to={`/app/students/${s.id}`}>
                      تعديل
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
