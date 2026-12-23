import type { AttendanceRecord, LectureAbsence } from './types';
import { timeToMinutes, type LateRule, type Settings } from './settings';

/** دقايق التأخير من بداية اليوم الدراسي (سالب = قبل الميعاد = صفر). */
export function minutesLate(settings: Settings, arrivedAt: string): number {
  const late = timeToMinutes(arrivedAt) - timeToMinutes(settings.sessionStartTime);
  return late > 0 ? late : 0;
}

/** بيختار آخر قاعدة بدايتها أصغر من أو تساوي دقايق التأخير. */
export function resolveLateRule(settings: Settings, minutes: number): LateRule | null {
  const rules = [...settings.lateRules].sort((a, b) => a.fromMinutes - b.fromMinutes);
  let chosen: LateRule | null = null;
  for (const rule of rules) {
    if (minutes >= rule.fromMinutes) chosen = rule;
  }
  return chosen;
}

/** وحدات الغياب لكل محاضرة حسب وقت النزول. */
export function lectureAbsences(settings: Settings, arrivedAt: string): LectureAbsence[] {
  const rule = resolveLateRule(settings, minutesLate(settings, arrivedAt));
  const count = settings.lecturesPerSession;
  const result: LectureAbsence[] = [];
  for (let i = 0; i < count; i++) {
    const units = i === 0 ? (rule?.firstLectureUnits ?? 0) : (rule?.secondLectureUnits ?? 0);
    result.push({ status: units >= 1 ? 'absent' : 'present', absenceUnits: units });
  }
  return result;
}

/**
 * ملاحظة مرحلة: الحساب بيقف عند نسبة الحضور الخام.
 * الأهلية والنجاح والرسوب مش بيتحسبوا ومش بيتعرضوا لحد ما قواعد
 * أوزان الحضور ومكوّنات أعمال السنة تتقرر.
 */
export interface AttendanceSummary {
  sessions: number;
  availableUnits: number;
  absentUnits: number;
  presentUnits: number;
  attendanceRatio: number; // ٠–١
  questionsScore: number;
  questionsMax: number;
  questionsRatio: number; // ٠–١
  percent: number; // بالنسبة المئوية النهائية
  fullAbsences: number;
  consecutiveAbsences: number;
  missingSessions: number;
}

/**
 * نسبة الحضور = وزن الحضور × (المحتسب ÷ المتاح) + وزن الأسئلة × (الدرجة ÷ الأقصى).
 * الأوزان والأقصى من الإعدادات.
 */
export function summarizeAttendance(
  records: AttendanceRecord[],
  settings: Settings,
  sessionsPlanned: number,
): AttendanceSummary {
  const availableUnits = sessionsPlanned * settings.lecturesPerSession;
  let absentUnits = 0;
  let questionsScore = 0;

  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));
  for (const r of sorted) {
    for (const l of r.lectures) absentUnits += l.absenceUnits;
    questionsScore += r.questionsScore || 0;
  }

  const questionsMax = sessionsPlanned * settings.questionsMaxScore;
  const presentUnits = Math.max(availableUnits - absentUnits, 0);
  const attendanceRatio = availableUnits > 0 ? presentUnits / availableUnits : 0;
  const questionsRatio = questionsMax > 0 ? Math.min(questionsScore / questionsMax, 1) : 0;

  const percent =
    (settings.attendanceWeights.attendancePercent / 100) * attendanceRatio * 100 +
    (settings.attendanceWeights.questionsPercent / 100) * questionsRatio * 100;

  const fullAbsences = sorted.filter((r) => r.fullAbsence).length;
  let run = 0;
  let consecutive = 0;
  for (const r of sorted) {
    run = r.fullAbsence ? run + 1 : 0;
    if (run > consecutive) consecutive = run;
  }

  return {
    sessions: sorted.length,
    availableUnits,
    absentUnits,
    presentUnits,
    attendanceRatio,
    questionsScore,
    questionsMax,
    questionsRatio,
    percent: Math.round(percent * 100) / 100,
    fullAbsences,
    consecutiveAbsences: consecutive,
    missingSessions: Math.max(sessionsPlanned - sorted.length, 0),
  };
}
