import { collection, doc, getDocs, orderBy, query, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import { DEFAULT_ROLES, type RoleRecord } from './defaultRoles';

export { DEFAULT_ROLES };
export type { RoleRecord };

/**
 * جدول الأدوار: الأدوار والصلاحيات بقت بيانات في مجموعة roles،
 * فالأب الكاهن بيغيّرها من الشاشة من غير أي تعديل في الكود.
 *
 * ملاحظة مهمة: نموذج الأدوار الستة اللي القواعد بتحكم بيه لسه هو
 * المسؤول عن الصلاحيات الفعلية. الجدول ده بيجهّز الطبقة الجديدة
 * وبيُستعمل في استمارة الخادم، لحد ما يتحول التحقق ليه.
 */
const slug = (name: string) => `role-${name.trim().replace(/\s+/g, '-')}`;

export async function listRoles(): Promise<RoleRecord[]> {
  const snap = await getDocs(query(collection(db, 'roles'), orderBy('name')));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RoleRecord, 'id'>) }));
}

/** تحميل الأدوار الافتراضية مرة واحدة — بيتكرر بأمان. */
export async function seedRoles(actorUid: string): Promise<number> {
  const existing = await listRoles();
  const have = new Set(existing.map((r) => r.name));
  let created = 0;
  for (const role of DEFAULT_ROLES) {
    if (have.has(role.name)) continue;
    await setDoc(doc(db, 'roles', slug(role.name)), {
      ...role,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      updatedBy: actorUid,
    });
    created += 1;
  }
  return created;
}

export async function saveRole(role: Omit<RoleRecord, 'updatedAt' | 'updatedBy'>, actorUid: string): Promise<string> {
  const ref = doc(db, 'roles', role.id || slug(role.name));
  await setDoc(
    ref,
    { ...role, id: ref.id, updatedAt: serverTimestamp(), updatedBy: actorUid },
    { merge: true },
  );
  return ref.id;
}

export async function setRoleActive(id: string, active: boolean, actorUid: string): Promise<void> {
  await updateDoc(doc(db, 'roles', id), { active, updatedAt: serverTimestamp(), updatedBy: actorUid });
}
