/** فئات الحسابات الستة زي جدول الصلاحيات في الخطة. */
export type Role = 'student' | 'servant' | 'amin' | 'assistant' | 'priest' | 'developer';

export const ROLE_LABELS: Record<Role, string> = {
  student: 'دارس',
  servant: 'خادم',
  amin: 'أمين خدمة',
  assistant: 'أمين مساعد',
  priest: 'أب كاهن',
  developer: 'مسؤول النظام',
};

/** تبويبات صفحة الدخول: تبويب الأب الكاهن بيقبل أعلى صلاحية كمان. */
export type LoginTab = 'student' | 'servant' | 'amin' | 'assistant' | 'priest';

export const LOGIN_TABS: { id: LoginTab; label: string; hint: string }[] = [
  { id: 'student', label: 'الدارس', hint: 'بكودك الشخصي وبريدك المسجل' },
  { id: 'servant', label: 'الخادم', hint: 'بالبريد وكلمة السر' },
  { id: 'amin', label: 'أمين الخدمة', hint: 'بالبريد وكلمة السر' },
  { id: 'assistant', label: 'أمين مساعد', hint: 'بالبريد وكلمة السر' },
  { id: 'priest', label: 'الأب الكاهن', hint: 'كل الصلاحيات والاعتماد النهائي والإعدادات' },
];

export interface AppUser {
  uid: string;
  email: string;
  name: string;
  role: Role;
  status: 'active' | 'suspended';
  linkedId?: string; // studentId أو servantId
  batchId?: string;
}

export type StudentStatus = 'active' | 'listener' | 'withdrawn' | 'graduated';

export interface Student {
  id: string;
  code: string;
  name: string;
  email: string;
  phone?: string;
  /** الرقم التسلسلي في سجلات الخدمة (اختياري) */
  serialNumber?: string;
  /** الدياكونية (اختياري) */
  deaconry?: string;
  batchId: string;
  status: StudentStatus;
  joinedTermId?: string;
  /** الخدام المسؤولين عن الدارس ده (uid) — القواعد بتعتمد عليهم في القراءة */
  servantIds?: string[];
  createdAt?: unknown;
  createdBy?: string;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface Batch {
  id: string;
  name: string;
  intakeTermId?: string;
  startBookId?: string;
  servantIds?: string[];
  studentCount?: number;
}

export interface Term {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  saturdays?: string[];
}

export interface Session {
  id: string;
  offeringId: string;
  date: string; // YYYY-MM-DD
  status: 'scheduled' | 'held' | 'cancelled';
  lectures?: { no: number; title?: string; servantId?: string }[];
}

export interface LectureAbsence {
  status: 'present' | 'absent';
  absenceUnits: number;
  /** درجة أسئلة المحاضرة دي (من questionsMaxScore في الإعدادات) */
  questionsScore?: number;
}

export interface AttendanceRecord {
  id: string;
  enrollmentId?: string;
  studentId: string;
  sessionId: string;
  date: string;
  arrivedAt?: string; // HH:mm
  minutesLate: number;
  lectures: LectureAbsence[];
  /** مجموع أسئلة المحاضرتين — محفوظ للتقارير السريعة */
  questionsScore: number;
  fullAbsence: boolean;
  recordedBy: string;
  recordedAt?: unknown;
}

export type NoteStatus = 'draft' | 'submitted' | 'reviewed';

export interface SpiritualNote {
  id: string; // studentId_date
  studentId: string;
  date: string; // YYYY-MM-DD
  items: Record<string, boolean>;
  note?: string;
  /** بداية اليوم كـ Timestamp — قواعد الأمان بتقارن بيه عشان تقفل الأيام القديمة. */
  dayTs?: unknown;
  status: NoteStatus;
  reviewedBy?: string;
  reviewedAt?: unknown;
  reviewNote?: string;
  updatedAt?: unknown;
}
