import { doc, getDoc, runTransaction } from 'firebase/firestore';
import { db } from './firebase';
import type { Settings } from './settings';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomPart(length: number): string {
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

/**
 * كود شخصي فريد: بادئة + رقم مسلسل من عدّاد في Firestore + جزء عشوائي
 * (الجزء العشوائي بيصعّب تخمين كود دارس تاني). الصيغة نفسها من الإعدادات.
 */
export async function generateStudentCode(settings: Settings): Promise<string> {
  const { prefix, sequenceDigits, randomLength } = settings.studentCode;
  const counterRef = doc(db, 'counters', 'students');

  const seq = await runTransaction(db, async (tx) => {
    const snap = await tx.get(counterRef);
    const current = snap.exists() ? Number(snap.data().value ?? 0) : 0;
    const next = current + 1;
    tx.set(counterRef, { value: next }, { merge: true });
    return next;
  });

  const year = new Date().getFullYear().toString().slice(-2);
  const base = `${prefix}-${year}-${String(seq).padStart(sequenceDigits, '0')}`;
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = `${base}-${randomPart(randomLength)}`;
    const taken = await getDoc(doc(db, 'codes', code));
    if (!taken.exists()) {
      await runTransaction(db, async (tx) => {
        const c = await tx.get(doc(db, 'codes', code));
        if (c.exists()) throw new Error('code-taken');
        tx.set(doc(db, 'codes', code), { studentId: null, reservedAt: new Date().toISOString() });
      }).catch(() => {
        throw new Error('code-taken');
      });
      return code;
    }
  }
  throw new Error('تعذّر توليد كود فريد، جرّب تاني.');
}
