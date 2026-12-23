#!/usr/bin/env node
/**
 * زرع الإعدادات الافتراضية في Firestore.
 *
 *   node scripts/seed.mjs --key ./serviceAccount.json
 *   FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node scripts/seed.mjs      # محلي
 *   node scripts/seed.mjs --key ./key.json --admin you@mail.com 'Passw0rd!' developer
 *
 * الملف ده بيكتب بيانات بس. مفيش أي رقم من الأرقام دي في كود التطبيق —
 * التطبيق بيقرأها من settings/system.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { initializeApp, cert, applicationDefault } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);

function arg(name, fallback = undefined) {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
}

const projectId = arg('project', process.env.GCLOUD_PROJECT || 'khodam-system-2027');
const keyPath = arg('key');
const useEmulator = Boolean(process.env.FIRESTORE_EMULATOR_HOST);

const appOptions = { projectId };
if (keyPath) {
  appOptions.credential = cert(JSON.parse(readFileSync(resolve(keyPath), 'utf8')));
} else if (!useEmulator) {
  appOptions.credential = applicationDefault();
}

const app = initializeApp(appOptions);
const db = getFirestore(app);
const auth = getAuth(app);
if (useEmulator) {
  console.log(`→ محاكي: ${process.env.FIRESTORE_EMULATOR_HOST}`);
}

const settings = JSON.parse(readFileSync(resolve(here, 'default-settings.json'), 'utf8'));

const books = [1, 2, 3, 4].map((n) => ({
  id: `book-${n}`,
  data: {
    number: n,
    title: `الكتاب ${['الأول', 'الثاني', 'الثالث', 'الرابع'][n - 1]}`,
    materials: [],
    termParity: n % 2 === 1 ? 'first' : 'second',
  },
}));

const terms = [
  {
    id: '2026-T1',
    data: { name: 'الترم الأول ٢٠٢٦', startDate: '2026-07-01', endDate: '2026-12-31', saturdays: [] },
  },
  {
    id: '2027-T2',
    data: { name: 'الترم الثاني ٢٠٢٧', startDate: '2027-01-01', endDate: '2027-06-30', saturdays: [] },
  },
];

const batches = [
  {
    id: 'batch-current',
    data: { name: 'الدفعة الحالية', intakeTermId: '2027-T2', startBookId: 'book-1', servantIds: [] },
  },
];

const policies = {
  version: 1,
  approvedBy: '',
  approvedAt: null,
  body:
    'نظام الدراسة: سنتان، أربعة ترام، كتاب واحد في كل ترم. ' +
    'الحضور أسبوعيًا يوم السبت بمحاضرتين. النوتة الروحية يومية. ' +
    'هذه نسخة أولية من نص السياسات — تُستبدل بالنص المعتمد من الأب الكاهن.',
};

async function main() {
  await db.doc('settings/system').set(settings, { merge: true });
  await db.doc('settings/policies').set(policies, { merge: true });
  for (const b of books) await db.doc(`books/${b.id}`).set(b.data, { merge: true });
  for (const t of terms) await db.doc(`terms/${t.id}`).set(t.data, { merge: true });
  for (const b of batches) await db.doc(`batches/${b.id}`).set(b.data, { merge: true });

  const adminEmail = arg('admin');
  const adminPassword = args[args.indexOf('--admin') + 2];
  const adminRole = args[args.indexOf('--admin') + 3] || 'developer';
  if (adminEmail && adminPassword) {
    let user;
    try {
      user = await auth.getUserByEmail(adminEmail);
    } catch {
      user = await auth.createUser({ email: adminEmail, password: adminPassword });
      console.log(`+ حساب دخول: ${adminEmail}`);
    }
    await db.doc(`users/${user.uid}`).set(
      { email: adminEmail, name: adminEmail.split('@')[0], role: adminRole, status: 'active' },
      { merge: true },
    );
    console.log(`+ users/${user.uid} بدور ${adminRole}`);
    await db.doc('meta/bootstrap').set({ uid: user.uid, createdAt: new Date().toISOString() }, { merge: true });
    console.log('+ meta/bootstrap — شاشة أول تشغيل اتقفلت');
  }

  console.log('✔ الإعدادات والكتب والترمات والدفعة الافتراضية اتزرعوا.');
  console.log('  settings/system · settings/policies · books×4 · terms×2 · batches×1');
  process.exit(0);
}

main().catch((e) => {
  console.error('✖ فشل الزرع:', e.message);
  process.exit(1);
});
