import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc } from 'firebase/firestore';

const rules = readFileSync('rules/firestore.rules', 'utf8');
const env = await initializeTestEnvironment({
  projectId: 'demo-khodam',
  firestore: { rules, host: '127.0.0.1', port: 8085 },
});

const att = (studentId) => ({
  studentId, sessionId: 'sess1', date: '2027-01-02',
  lectures: [{ status: 'present', absenceUnits: 0 }, { status: 'present', absenceUnits: 0 }],
  questionsScore: 5, fullAbsence: false, recordedBy: 'x', recordedAt: new Date(),
});

await env.withSecurityRulesDisabled(async (ctx) => {
  const db = ctx.firestore();
  await setDoc(doc(db, 'users', 'servantA'), { role: 'servant', name: 'خادم أ', status: 'active' });
  await setDoc(doc(db, 'users', 'servantB'), { role: 'servant', name: 'خادم ب', status: 'active' });
  await setDoc(doc(db, 'users', 'amin1'), { role: 'amin', name: 'أمين', status: 'active' });
  await setDoc(doc(db, 'users', 'stu1'), { role: 'student', name: 'دارس', status: 'active', linkedId: 's1' });
  await setDoc(doc(db, 'students', 's1'), { name: 'دارس أ', code: 'KH-1', batchId: 'b1', servantIds: ['servantA'], status: 'active' });
  await setDoc(doc(db, 'students', 's2'), { name: 'دارس ب', code: 'KH-2', batchId: 'b2', servantIds: ['servantB'], status: 'active' });
  await setDoc(doc(db, 'batches', 'b1'), { name: 'دفعة ١', servantIds: [] });
  await setDoc(doc(db, 'batches', 'b2'), { name: 'دفعة ٢', servantIds: [] });
  await setDoc(doc(db, 'attendance', 'a1'), att('s1'));
  await setDoc(doc(db, 'attendance', 'a2'), att('s2'));
  await setDoc(doc(db, 'spiritualNotes', 'n1'), { studentId: 's1', date: '2027-01-02', status: 'submitted', items: {}, dayTs: new Date() });
  await setDoc(doc(db, 'spiritualNotes', 'n2'), { studentId: 's2', date: '2027-01-02', status: 'submitted', items: {}, dayTs: new Date() });
});

const A = env.authenticatedContext('servantA').firestore();
const B = env.authenticatedContext('servantB').firestore();
const AMIN = env.authenticatedContext('amin1').firestore();
const STU = env.authenticatedContext('stu1').firestore();

const results = [];
async function check(name, fn, expect) {
  try {
    if (expect === 'allow') await assertSucceeds(fn());
    else await assertFails(fn());
    results.push(`PASS  ${name}`);
  } catch (e) {
    results.push(`FAIL  ${name} — ${String(e.message).replace(/\n/g, ' ').slice(0, 300)}`);
  }
}

await check('خادم أ يقرا مستند users بتاعه', () => getDoc(doc(A, 'users', 'servantA')), 'allow');
await check('خادم أ يقرا حضور دارسه المسند', () => getDoc(doc(A, 'attendance', 'a1')), 'allow');
await check('خادم أ ممنوع من حضور دارس مش مسند له', () => getDoc(doc(A, 'attendance', 'a2')), 'deny');
await check('خادم أ يقرا نوتة دارسه', () => getDoc(doc(A, 'spiritualNotes', 'n1')), 'allow');
await check('خادم أ ممنوع من نوتة دارس مش مسند', () => getDoc(doc(A, 'spiritualNotes', 'n2')), 'deny');
await check('خادم ب يقرا حضور دارسه', () => getDoc(doc(B, 'attendance', 'a2')), 'allow');
await check('خادم ب ممنوع من حضور غيره', () => getDoc(doc(B, 'attendance', 'a1')), 'deny');
await check('أمين الخدمة يقرا حضور أي دارس', () => getDoc(doc(AMIN, 'attendance', 'a2')), 'allow');
await check('أمين الخدمة يقرا نوتة أي دارس', () => getDoc(doc(AMIN, 'spiritualNotes', 'n2')), 'allow');
await check('خادم أ ممنوع يسجل حضور لدارس مش مسند', () => setDoc(doc(A, 'attendance', 'new2'), att('s2')), 'deny');
await check('خادم أ يقدر يسجل حضور لدارسه', () => setDoc(doc(A, 'attendance', 'new1'), att('s1')), 'allow');
await check('الدارس يقرا نوتته هو', () => getDoc(doc(STU, 'spiritualNotes', 'n1')), 'allow');
await check('الدارس ممنوع من نوتة غيره', () => getDoc(doc(STU, 'spiritualNotes', 'n2')), 'deny');

console.log(results.join('\n'));
const failed = results.filter((r) => r.startsWith('FAIL')).length;
console.log(`\n${results.length - failed}/${results.length} نجحت`);
await env.cleanup();
process.exit(failed === 0 ? 0 : 1);
