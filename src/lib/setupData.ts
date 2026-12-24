import defaults from '../../scripts/default-settings.json';
import type { Settings } from './settings';

/**
 * البيانات الأساسية اللي شاشة «تهيئة النظام» بتكتبها.
 * الإعدادات نفسها بتتقرا من نفس الملف اللي سكربت الزرع بيستخدمه،
 * عشان يبقى فيه مصدر واحد للقيم الافتراضية.
 */
export const BASE_SETTINGS = defaults as unknown as Settings;

/** مواد كتاب المنهج زي ما سامي عدّدها. محفوظة على الكتب الأربعة كقايمة المنهج. */
export const BOOK_SUBJECTS = [
  'لاهوت طقسي',
  'لاهوت عقيدي',
  'تاريخ كنيسة',
  'تنمية بشرية',
  'علم نفس',
  'كتاب مقدس',
  'لاهوت رعوي',
  'لاهوت مقارن',
];

export const BASE_BOOKS = [1, 2, 3, 4].map((n) => ({
  id: `book-${n}`,
  data: {
    number: n,
    title: `الكتاب ${['الأول', 'الثاني', 'الثالث', 'الرابع'][n - 1]}`,
    materials: BOOK_SUBJECTS,
    termParity: n % 2 === 1 ? 'first' : 'second',
  },
}));

export const BASE_TERMS = [
  {
    id: '2026-T1',
    data: {
      name: 'الترم الأول ٢٠٢٦',
      startDate: '2026-07-01',
      endDate: '2026-12-31',
      saturdays: [],
    },
  },
  {
    id: '2027-T2',
    data: {
      name: 'الترم الثاني ٢٠٢٧',
      startDate: '2027-01-01',
      endDate: '2027-06-30',
      saturdays: [],
    },
  },
];

export const BASE_BATCH = {
  id: 'batch-current',
  data: {
    name: 'الدفعة الحالية',
    intakeTermId: '2027-T2',
    startBookId: 'book-1',
    servantIds: [],
  },
};

export const BASE_POLICY = {
  version: 1,
  approvedBy: '',
  approvedAt: null,
  body:
    'نظام الدراسة: سنتان، أربعة ترام، كتاب واحد في كل ترم. ' +
    'الحضور أسبوعيًا يوم السبت بمحاضرتين. النوتة الروحية يومية. ' +
    'هذه نسخة أولية من نص السياسات — تُستبدل بالنص المعتمد من الأب الكاهن.',
};
