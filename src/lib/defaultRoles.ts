import {
  PERMISSION_ACTIONS,
  PERMISSION_RESOURCES,
  emptyMatrix,
  type PermissionMatrix,
} from './types';

/**
 * بيانات الأدوار الافتراضية — ملف بيانات بس، من غير أي استيراد من Firebase،
 * عشان يُقرا في أي مكان (الزرع، الشاشات، وبديل الشاشات).
 */
export interface RoleRecord {
  id: string;
  name: string;
  description: string;
  permissions: PermissionMatrix;
  defaultDataScope: 'assigned' | 'classes' | 'all';
  isSystem: boolean;
  active: boolean;
  updatedAt?: unknown;
  updatedBy?: string;
}

function build(rows: readonly string[], actions: readonly string[]): PermissionMatrix {
  const m = emptyMatrix();
  for (const r of rows) for (const a of actions) if (m[r]) m[r][a] = true;
  return m;
}

const ALL_ROWS = PERMISSION_RESOURCES;
const ALL_ACTIONS = PERMISSION_ACTIONS;

/** المصفوفات الافتراضية للأدوار اللي في الاستمارة. */
export const DEFAULT_ROLES: Omit<RoleRecord, 'id'>[] = [
  {
    name: 'الأب الكاهن',
    description: 'السلطة النهائية في القرارات الأكاديمية والإدارية والروحية',
    permissions: build(ALL_ROWS, ALL_ACTIONS),
    defaultDataScope: 'all',
    isSystem: true,
    active: true,
  },
  {
    name: 'أمين خدمة إعداد الخدام',
    description: 'إدارة الخدمة كاملة وفق التكليف المعتمد',
    permissions: build(ALL_ROWS, ALL_ACTIONS.filter((a) => a !== 'إدارة صلاحيات' && a !== 'إدارة إعدادات')),
    defaultDataScope: 'all',
    isSystem: true,
    active: true,
  },
  {
    name: 'أمين مساعد إعداد الخدام',
    description: 'تكليف مستقل بصلاحيات محددة عن أمين الخدمة',
    permissions: build(ALL_ROWS, ['عرض', 'إنشاء', 'تعديل', 'اعتماد', 'تصدير']),
    defaultDataScope: 'all',
    isSystem: true,
    active: true,
  },
  {
    name: 'مسؤول خدمة',
    description: 'مسؤول تشغيلي عن خدمة محددة وتوزيع مهامها',
    permissions: build(ALL_ROWS, ['عرض', 'إنشاء', 'تعديل', 'تصدير']),
    defaultDataScope: 'classes',
    isSystem: true,
    active: true,
  },
  {
    name: 'مسؤول أسرة/فصل',
    description: 'يسجل غياب فصله + يرى الدرجات + يسجل النوتة الروحية',
    permissions: build(
      ['الطلاب والملفات الأكاديمية', 'الحضور والغياب', 'الدرجات والامتحانات', 'النوتة الروحية'],
      ['عرض', 'إنشاء', 'تعديل'],
    ),
    defaultDataScope: 'classes',
    isSystem: true,
    active: true,
  },
  {
    name: 'مسؤول الحضور والافتقاد',
    description: 'متابعة الحضور والافتقاد',
    permissions: build(['الطلاب والملفات الأكاديمية', 'الحضور والغياب'], ['عرض', 'إنشاء', 'تعديل']),
    defaultDataScope: 'classes',
    isSystem: true,
    active: true,
  },
  {
    name: 'مسؤول النوتة الروحية',
    description: 'متابعة النوتة الروحية واعتمادها',
    permissions: build(['الطلاب والملفات الأكاديمية', 'النوتة الروحية'], ['عرض', 'تعديل', 'اعتماد']),
    defaultDataScope: 'classes',
    isSystem: true,
    active: true,
  },
  {
    name: 'مسؤول المسابقات والمنهج',
    description: 'المسابقات والمنهج الدراسي',
    permissions: build(['الدرجات والامتحانات', 'الكتب والمناهج والدفعات'], ['عرض', 'إنشاء', 'تعديل']),
    defaultDataScope: 'all',
    isSystem: true,
    active: true,
  },
  {
    name: 'مسؤول الكنترول والامتحانات',
    description: 'الكنترول والامتحانات',
    permissions: build(['الدرجات والامتحانات', 'التقارير'], ['عرض', 'إنشاء', 'تعديل', 'اعتماد', 'تصدير']),
    defaultDataScope: 'all',
    isSystem: true,
    active: true,
  },
  {
    name: 'مسؤول مادة',
    description: 'يرى ويعدل درجات مادته فقط',
    permissions: build(['الدرجات والامتحانات'], ['عرض', 'تعديل']),
    defaultDataScope: 'classes',
    isSystem: true,
    active: true,
  },
  {
    name: 'خادم إداري كنترولي',
    description: 'يختار الفصول المسؤولة + يضيف دارسين',
    permissions: build(['الطلاب والملفات الأكاديمية', 'الحضور والغياب'], ['عرض', 'إنشاء', 'تعديل', 'تصدير']),
    defaultDataScope: 'classes',
    isSystem: true,
    active: true,
  },
  {
    name: 'مراقب',
    description: 'عرض فقط ضمن نطاق البيانات المحدد',
    permissions: build(ALL_ROWS, ['عرض']),
    defaultDataScope: 'classes',
    isSystem: true,
    active: true,
  },
  {
    name: 'طالب',
    description: 'ملفه وبياناته الأكاديمية فقط',
    permissions: build(['الطلاب والملفات الأكاديمية'], ['عرض']),
    defaultDataScope: 'assigned',
    isSystem: true,
    active: true,
  },
];

